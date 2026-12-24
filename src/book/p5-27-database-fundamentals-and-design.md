# Chapter 27: Database Fundamentals and Design

Every app you have built or will build is, underneath, a way to read and change data. NOX stores devices, GPS points and alerts. BloodBridge stores donors, blood requests and donations. Pillpoint stores pharmacies and their stock. Even ScamShield AI keeps a history of scanned messages. The screens, the API and the AI models come and go, but the data stays. A badly designed database is the one mistake that is very expensive to fix later, because every line of code above it depends on its shape.

Design is also where most real bugs start. A donor who appears twice, a donation linked to a request that was deleted, a blood group stored as `"o+"`, `"O+"` and `"O pos"` in the same column, two people booking the last unit of blood at the same moment: none of these are bugs in your NestJS code. They are design problems. A good schema makes them impossible, because the database itself refuses bad data.

This chapter opens Part V. It is about the ideas that do not depend on any one product: what a database is, the main families of databases, the relational model, keys, relationships, normalisation, constraints, transactions and the trade-offs of distributed systems. We finish by designing the full BloodBridge schema step by step, in plain SQL and in Prisma. Chapter 28 then teaches SQL in depth, Chapter 29 runs PostgreSQL in production, Chapter 30 covers MongoDB and Chapter 31 covers Prisma.

**What you will learn in this chapter**

- Why we use a database management system instead of saving files
- The history of databases, from IBM's hierarchical systems to Codd's relational model, SQL and the NoSQL movement
- The main types of databases (relational, document, key-value, wide-column, graph, time-series, vector, search) and when each fits
- The relational model: tables, rows, columns, schemas and NULL
- Keys: primary, foreign, candidate, composite, natural vs surrogate, and UUID vs serial IDs
- Relationships: one-to-one, one-to-many and many-to-many with join tables
- Drawing and reading ER diagrams
- Normalisation (1NF, 2NF, 3NF, BCNF) with worked examples, and when to denormalise
- Choosing data types well in PostgreSQL
- Constraints: NOT NULL, UNIQUE, CHECK, DEFAULT, foreign keys and ON DELETE actions
- Transactions and the ACID properties
- The CAP theorem, BASE and eventual consistency
- OLTP vs OLAP
- Designing the complete BloodBridge schema: users, donors, blood requests, donations and notifications
- Soft deletes, audit columns and the basics of multi-tenancy

> **Analogy:** Think of a database as a well-run hospital records office. There is one filing cabinet per kind of thing (patients, doctors, appointments). Each cabinet has a fixed form that every card must follow. Every card carries a unique number, and cards point at each other by number instead of copying details. A strict clerk at the door refuses any card that is incomplete or points at a patient who does not exist. We will come back to this records office throughout the chapter.

## 27.1 Why databases? Files vs a DBMS

### Data in plain files

The simplest way to keep data is a file. Many beginners start like this, and it is worth seeing exactly where it breaks.

```typescript
// donors-file.ts: storing BloodBridge donors in a JSON file (do not do this in production)
import { readFile, writeFile } from 'node:fs/promises';

type Donor = { id: number; name: string; bloodGroup: string; city: string };

const FILE = './donors.json';

async function loadDonors(): Promise<Donor[]> {
  try {
    return JSON.parse(await readFile(FILE, 'utf8')) as Donor[];
  } catch {
    return []; // file does not exist yet
  }
}

async function addDonor(donor: Omit<Donor, 'id'>): Promise<Donor> {
  const donors = await loadDonors();                 // 1. read the WHOLE file
  const id = donors.length + 1;                      // 2. invent an id
  const saved = { id, ...donor };
  donors.push(saved);
  await writeFile(FILE, JSON.stringify(donors, null, 2)); // 3. rewrite the WHOLE file
  return saved;
}

async function findByGroup(group: string): Promise<Donor[]> {
  const donors = await loadDonors();                 // read everything to find a few
  return donors.filter((d) => d.bloodGroup === group);
}

await addDonor({ name: 'Ayesha', bloodGroup: 'O+', city: 'Lahore' });
console.log(await findByGroup('O+'));
```

This works for ten donors on your laptop. It fails in real life for many reasons:

| Problem | What happens with files |
|---|---|
| **Concurrency** | Two API requests call `addDonor` at the same time. Both read the file, both add a donor, the second write overwrites the first. One donor is silently lost. Both may even get the same `id`. |
| **Crashes** | The server dies halfway through `writeFile`. The file is now half-written, invalid JSON. All donors are gone. |
| **Speed** | Finding O+ donors in Lahore means reading and parsing every donor every time. With 2 million donors that is seconds per request. |
| **Validation** | Nothing stops `bloodGroup: "purple"` or a missing name. Every program that writes the file must remember every rule. |
| **Relationships** | Linking a donation to a donor and a request means copying data or writing your own lookup logic. Deleting a donor leaves broken links. |
| **Querying** | Every new question ("how many donations per city last month?") needs new hand-written code. |
| **Security** | Anyone who can read the file can read everything. There are no users, roles or per-table permissions. |
| **Sharing** | Two servers behind a load balancer cannot safely share one file. |

### What a DBMS gives you

A **database** is an organised collection of data. A **database management system (DBMS)** is the software that stores that data and controls every access to it. PostgreSQL, MySQL, SQLite, MongoDB and Redis are all DBMSs. People often say "database" for both, and that is fine in conversation.

A DBMS sits between your application and the disk. Your code never touches the data files; it sends requests and the DBMS does the work.

```text
   NestJS API         Python worker        psql (you)
       │                   │                   │
       └─────────┬─────────┴─────────┬─────────┘
                 │  SQL over TCP     │
                 ▼  (port 5432)      ▼
        ┌──────────────────────────────────┐
        │      DBMS (PostgreSQL server)    │
        │  ┌────────────────────────────┐  │
        │  │ parser + query planner     │  │  decides HOW to answer
        │  ├────────────────────────────┤  │
        │  │ transactions + locking     │  │  many users, no lost writes
        │  ├────────────────────────────┤  │
        │  │ constraints + permissions  │  │  refuses bad data and users
        │  ├────────────────────────────┤  │
        │  │ indexes + buffer cache     │  │  fast lookups, hot data in RAM
        │  ├────────────────────────────┤  │
        │  │ write-ahead log (WAL)      │  │  survives crashes
        │  └────────────────────────────┘  │
        └──────────────────┬───────────────┘
                           ▼
                  data files on disk
```

Each layer answers one of the file problems:

- **Concurrency control** lets thousands of clients read and write at the same time without losing updates.
- **Crash recovery** (through a write-ahead log, Chapter 29) means a committed change survives a power cut.
- **Indexes** find rows without reading the whole table, the same way a book index finds a page.
- **Constraints** enforce rules (every donor has a name, blood group is one of eight values) for every program, forever.
- **A query language** (SQL) lets you ask new questions without writing new storage code.
- **Users, roles and privileges** control who may read or change what.
- **A network server** lets many application servers share one source of truth.

> **Analogy:** The JSON file is a shoebox of index cards that anyone may grab, scribble on and throw back. The DBMS is the records office clerk from the chapter opening: you hand requests through a window, the clerk checks them, files them in the right cabinet, keeps a carbon copy in case of fire and never lets two people edit the same card at the same moment.

> **Difference:** **Database vs DBMS vs database server.** The **database** is the data itself, organised into tables or collections. The **DBMS** is the software product that manages it (PostgreSQL). A **database server** is a running instance of that software on a machine, which may host many separate databases (`bloodbridge_dev`, `bloodbridge_test`, `nox`). When someone says "connect to the database", they usually mean a specific database on a specific server.

> **Common mistake:** Building "just a quick version" with JSON files, Firebase-style free-form documents or Google Sheets, planning to "move to a real database later". The quick version becomes production, and the migration later costs weeks because the data is already inconsistent. Start with PostgreSQL in Docker from day one; it takes one command (`docker run --name pg -e POSTGRES_PASSWORD=dev -p 5432:5432 -d postgres:18`).

> **Note:** **SQLite** is a real DBMS that stores a whole database in one file and runs inside your process, with no server. It handles transactions and constraints properly. It is excellent for mobile apps (Flutter's `sqflite` and `drift` use it), tests, desktop apps and small sites. It is not a good fit when many servers must write to the same data at once, which is why your APIs use PostgreSQL.

> **In one line:** A DBMS is software that stores data safely, lets many users share it at once, enforces rules on it and answers any question about it quickly.

## 27.2 A short history of databases

Knowing the history explains why today's tools look the way they do, and why the "SQL vs NoSQL" debate keeps coming back.

> **The problem it solved:** In the 1960s, companies stored data in files designed for one program each. IBM built **IMS** (Information Management System) in the late 1960s, partly to manage the parts list for NASA's Apollo programme. IMS was **hierarchical**: data was a tree (a rocket has stages, a stage has parts). Around the same time, Charles Bachman's **Integrated Data Store** and the **CODASYL** standard used a **network model**, where records point to other records. In both models, programs had to **navigate** pointers by hand: "start at this customer, follow the pointer to the first order, follow the next pointer...". If the data layout changed, every program broke. Asking a new question meant writing a new program.

### Codd and the relational model (1970)

In 1970, **Edgar F. Codd**, a mathematician at IBM, published *A Relational Model of Data for Large Shared Data Banks*. His key ideas:

- Store all data in **relations**: simple tables of rows and columns.
- Rows are linked by **values** (a donation row holds the donor's ID), not by hidden physical pointers.
- Programs say **what** data they want, not **how** to find it. The system works out the "how".
- The logical view of data is separated from how it is physically stored, so storage can change without breaking programs. This is called **data independence**.

Codd's model rests on set theory and logic, which made it possible to reason precisely about queries. Codd received the Turing Award in 1981 for this work.

### SQL and the commercial databases

At IBM, Donald Chamberlin and Raymond Boyce designed a language to query relational data in the mid-1970s, first called **SEQUEL** and later renamed **SQL** (Structured Query Language). IBM's research prototype was called **System R**. A small company that later became **Oracle** shipped one of the first commercial SQL databases in 1979. SQL became an ANSI standard in 1986 and an ISO standard soon after, and it is still revised regularly.

At the University of California, Berkeley, Michael Stonebraker led **Ingres** in the 1970s and then **Postgres** ("post-Ingres") from 1986. Postgres added SQL support in the mid-1990s and was renamed **PostgreSQL** in 1996. **MySQL** appeared in 1995 and became the "M" in the LAMP stack that ran much of the early web. **SQLite** followed in 2000. Microsoft SQL Server, IBM Db2 and Oracle dominated large companies.

For about thirty years, "database" simply meant "relational database with SQL".

### The NoSQL movement

In the 2000s, companies like Google and Amazon hit problems that one big relational server could not solve: billions of users, data spread across many data centres, and services that must stay up even when machines fail. They published influential papers on their internal systems: Google's **Bigtable** (2006) and Amazon's **Dynamo** (2007). These systems gave up some relational features (joins, strict consistency, fixed schemas) to scale across thousands of cheap machines.

Open-source projects followed: **Cassandra** (created at Facebook), **HBase**, **CouchDB**, **MongoDB** (2009) and **Redis** (2009). In 2009 a meetup about these "non-relational, distributed" databases used the hashtag **NoSQL**, and the name stuck. Today it is usually read as "**Not only SQL**".

### Where we are now

The story has come full circle. Relational databases learned from NoSQL: PostgreSQL stores and indexes JSON (`jsonb`), replicates, partitions and, with extensions, does geospatial queries and vector search. NoSQL databases learned from relational ones: MongoDB added multi-document transactions and schema validation. "**NewSQL**" and distributed SQL systems (Google Spanner, CockroachDB, YugabyteDB) offer SQL with horizontal scaling.

| Era | Main idea | Examples |
|---|---|---|
| 1960s | Hierarchical and network models, navigate pointers | IBM IMS, CODASYL |
| 1970s | Relational model, declarative queries | Codd's paper, System R, Ingres |
| 1980s–2000s | SQL everywhere, commercial and open-source RDBMSs | Oracle, Db2, SQL Server, MySQL, PostgreSQL |
| Late 2000s | Scale out, flexible schemas, give up some guarantees | Bigtable, Dynamo, Cassandra, MongoDB, Redis |
| 2010s–now | Convergence: SQL + JSON + scale, specialised engines | PostgreSQL with extensions, Spanner, CockroachDB, vector databases |

> **Key idea:** The relational model won because it separates **what** you ask from **how** the data is stored. NoSQL systems exist because some workloads value scale and flexibility over strict structure. Neither replaced the other.

> **In one line:** Databases moved from hand-navigated pointers to Codd's declarative tables, then branched out into NoSQL for massive scale, and are now converging again.

> **From the past:** In June 2009 **Johan Oskarsson**, a developer at Last.fm, organised a meetup in San Francisco for people building open-source, distributed, non-relational databases. Teams behind several of the new databases gave talks. Oskarsson wanted a short hashtag for the event, and Eric Evans of Rackspace suggested **NoSQL**. The name spread fast, even though it was never a design or a standard, only a label for one meetup. Many people later reread it as "Not only SQL", which describes what happened better: most companies kept their relational databases and added other kinds next to them. The lesson for you: judge a database by the data shape and guarantees it offers, not by the movement its marketing belongs to.

## 27.3 Types of databases

There is no single best database. Each type is shaped around one way of organising data and one kind of question. Learn the shapes, and you can pick the right tool in any interview or design meeting.

### Relational databases

Data lives in **tables** with a fixed set of typed **columns**. Tables are linked by keys, and you query them with SQL, joining tables together. Relational databases give strong guarantees (transactions, constraints).

- **Examples:** PostgreSQL, MySQL, MariaDB, SQLite, SQL Server, Oracle.
- **Best for:** most business applications. Users, orders, payments, bookings, donations: anything with clear structure and relationships, where correctness matters.

```sql
SELECT d.full_name, d.blood_group
FROM donors d
JOIN users u ON u.id = d.user_id
WHERE d.blood_group = 'O-' AND u.city = 'Lahore';
```

### Document databases

Data lives in **documents**, usually JSON-like objects, grouped into **collections**. A document can contain nested objects and arrays, and documents in the same collection may have different fields.

- **Examples:** MongoDB, Couchbase, Firestore, Amazon DocumentDB.
- **Best for:** data that is naturally read as a whole object (a product with variable attributes, a CMS page, a user profile with nested settings), fast-changing schemas, and apps where most reads fetch one document by ID.

```json
{
  "_id": "6650f1c2a1b2c3d4e5f60718",
  "fullName": "Ayesha Khan",
  "bloodGroup": "O-",
  "address": { "city": "Lahore", "area": "Gulberg" },
  "donations": [
    { "date": "2026-03-14", "hospital": "Services Hospital" }
  ]
}
```

### Key-value stores

The simplest model: a giant dictionary. You store a **value** under a **key** and fetch it back by the exact key. The store does not look inside the value.

- **Examples:** Redis, Valkey, Memcached, Amazon DynamoDB (which is also a document store), etcd.
- **Best for:** caches, sessions, rate-limit counters, feature flags, queues, leaderboards, and short-lived data such as "OTP for this phone number".

```text
key                           value                    expiry
otp:+923001234567          →  "482913"                 300 s
session:9f2c...            →  {"userId":"u_42"}        7 days
ratelimit:ip:39.40.1.2     →  17                       60 s
```

### Wide-column stores

Data is stored in rows identified by a key, but each row can have a huge, variable set of columns, grouped into column families. Tables are designed around the exact queries you will run, and data is spread across many machines by the row key.

- **Examples:** Apache Cassandra, ScyllaDB, HBase, Google Bigtable.
- **Best for:** very high write volumes spread across many servers: event logs, IoT readings, messaging, where you always read by a known key and time range.

### Graph databases

Data is stored as **nodes** (things) and **edges** (relationships between things), and both can have properties. Queries walk the graph: "friends of friends who live in Karachi".

- **Examples:** Neo4j, Amazon Neptune, Memgraph.
- **Best for:** social networks, recommendations, fraud rings, knowledge graphs, network topology. Anything where the relationships, many hops deep, are the main question.

```text
(Ayesha:Donor) -[:DONATED_TO]-> (Request #81) -[:AT]-> (Services Hospital)
      │
      └─[:REFERRED]-> (Bilal:Donor)
```

### Time-series databases

Optimised for **timestamped measurements** that arrive in order and are queried by time range: "average speed per device per 5 minutes over the last day". They compress data, automatically roll up old data and expire it.

- **Examples:** TimescaleDB (a PostgreSQL extension), InfluxDB, Prometheus (for metrics), QuestDB.
- **Best for:** metrics, sensor data, GPS points, stock prices.

### Vector databases

They store **embeddings**: lists of numbers (vectors) produced by AI models that capture the meaning of a text or image. The main query is "find the vectors most similar to this one" (nearest-neighbour search).

- **Examples:** pgvector (PostgreSQL extension), Pinecone, Qdrant, Weaviate, Chroma, Milvus.
- **Best for:** semantic search and Retrieval-Augmented Generation (Volume 2, Chapter 7), recommendations, finding duplicate images or messages.

### Search engines

Built around an **inverted index**: for each word, the list of documents containing it. They rank results by relevance, handle typos, stemming ("donate", "donated", "donating") and filters, and return results in milliseconds.

- **Examples:** Elasticsearch, OpenSearch, Meilisearch, Typesense, Apache Solr.
- **Best for:** search boxes, log search, product catalogues with facets ("filter by brand and price").

### Comparison

| Type | Data shape | Typical query | Strength | Weakness | Examples |
|---|---|---|---|---|---|
| Relational | Tables, typed columns | Joins, filters, aggregates | Correctness, flexible querying | Scaling writes across many machines is harder | PostgreSQL, MySQL |
| Document | JSON-like documents | Get or filter documents | Flexible schema, natural objects | Cross-document joins and integrity are weaker | MongoDB, Firestore |
| Key-value | Key → opaque value | Get/set by key | Extremely fast, simple | No queries on content | Redis, Memcached |
| Wide-column | Row key → many columns | Read by key and range | Huge write scale | Must design around queries; few joins | Cassandra, ScyllaDB |
| Graph | Nodes and edges | Traverse relationships | Deep relationship queries | Less suited to bulk aggregates | Neo4j |
| Time-series | Timestamped points | Range and roll-up by time | Compression, retention | Narrow use case | TimescaleDB, InfluxDB |
| Vector | Embedding vectors | Nearest neighbours | Semantic similarity | Approximate results; not a general database | pgvector, Qdrant |
| Search | Inverted index | Full-text relevance | Ranking, typo tolerance | Not a source of truth; eventually consistent | Elasticsearch, Meilisearch |

> **Difference:** **SQL vs NoSQL.** SQL (relational) databases store data in tables with a fixed schema, link them by keys, and give strong consistency with transactions; you design the data first and ask any question later. NoSQL is an umbrella term for everything else (document, key-value, wide-column, graph). They usually have flexible schemas and are designed to scale out across machines, and you often design the data around the questions you already know. Choose relational by default for business data; choose a NoSQL type when its specific shape matches your problem.

> **Difference:** **Primary database vs specialised store.** Your **primary database** (system of record) holds the truth: if it is lost, the business is lost. **Specialised stores** (Redis cache, Elasticsearch index, vector index) hold copies or derived data that you can rebuild from the primary. Never keep data *only* in a cache or search index.

> **Real-world example:** **NOX** uses more than one store, each for what it does best. PostgreSQL holds users, organisations, devices and alerts, because those need relationships and correctness. GPS points arrive every few seconds from every device, so they suit a time-series layout (a partitioned PostgreSQL table or TimescaleDB). Redis holds each device's *latest* position and online status for the live map, and Socket.IO uses Redis to share events between API instances. If Redis is wiped, NOX rebuilds the latest positions from PostgreSQL within seconds.

> **Real-world example:** **ScamShield AI** stores users and scan history in PostgreSQL. To find "messages similar to this new one" it stores an embedding for each known scam message in a `vector` column using pgvector, so the same database answers both normal queries and similarity searches. You will build this in Volume 2, Chapter 7.

> **Tip:** The professional default is "**PostgreSQL first**". It is relational, strongly consistent, free, runs everywhere, and with `jsonb`, PostGIS, full-text search, TimescaleDB and pgvector it covers document, geospatial, search, time-series and vector needs well enough for most products. Add a specialised store only when you have measured a real need.

> **In one line:** Each database type is built around one shape of data and one kind of question; pick the shape that matches your data, and start with relational when unsure.

> **Looking ahead:** The categories in this section are blurring. PostgreSQL already has extensions for vectors, time series and geographic data, MongoDB has added vector search and transactions, and search engines now store vectors too. Expect more general-purpose databases to absorb features that once needed a specialised product, especially vector search for AI apps. Specialised databases will likely remain for very large or very demanding workloads. What to learn now: understand the shape of data each type is built for, so you can tell when one PostgreSQL database is enough and when a second system really pays for itself.

## 27.4 The relational model

### Relations, tuples and attributes

Codd used mathematical words. Everyday SQL uses simpler ones. You should know both, because interviewers and documentation mix them.

| Theory (Codd) | SQL / everyday | File-thinking | Meaning |
|---|---|---|---|
| Relation | Table | File | A set of rows that all describe the same kind of thing |
| Tuple | Row (record) | Record / line | One thing: one donor, one donation |
| Attribute | Column (field) | Field | One property of every row: `blood_group` |
| Domain | Data type + rules | Format | The set of allowed values for a column |
| Degree | Number of columns | | |
| Cardinality | Number of rows | | |

```text
 table: donors                       ← relation
 ┌──────┬──────────────┬─────────────┬──────────┐
 │  id  │  full_name   │ blood_group │  city    │ ← attributes (columns)
 ├──────┼──────────────┼─────────────┼──────────┤
 │  1   │ Ayesha Khan  │ O-          │ Lahore   │ ← tuple (row)
 │  2   │ Bilal Ahmed  │ B+          │ Karachi  │
 │  3   │ Sana Iqbal   │ AB+         │ Lahore   │
 └──────┴──────────────┴─────────────┴──────────┘
   degree = 4 columns, cardinality = 3 rows
```

Some rules follow from the theory:

- **Every row in a table has the same columns.** You cannot give one donor an extra `favourite_colour` field.
- **Each column holds one type of value.** `blood_group` is always text from a fixed list, never a number.
- **Rows have no meaningful order.** Without `ORDER BY`, the database may return rows in any order, and the order can change between runs.
- **Each row must be uniquely identifiable** (by a key, section 27.5). A relation is a *set*, and sets have no duplicates.
- **Each cell holds a single value** (this becomes First Normal Form in section 27.8).

> **Common mistake:** Assuming `SELECT * FROM donors` returns rows in insertion order and building "the latest donor is the last row" logic on it. It often looks true in development, then breaks after updates, deletes or vacuuming in production. If order matters, always write `ORDER BY created_at DESC` (and usually `LIMIT`).

### Schema: the shape of the data

The **schema** is the description of the database's structure: which tables exist, their columns and types, keys and constraints. The data changes every second; the schema changes only through deliberate **migrations** (Chapter 31).

```sql
-- Schema: the shape (DDL, Data Definition Language)
CREATE TABLE donors (
  id          bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  full_name   text NOT NULL,
  blood_group text NOT NULL,
  city        text NOT NULL
);

-- Data: the contents (DML, Data Manipulation Language)
INSERT INTO donors (full_name, blood_group, city)
VALUES ('Ayesha Khan', 'O-', 'Lahore');
```

> **Difference:** **Schema (the design) vs schema (the namespace).** In design talk, "the schema" means the whole structure of tables and columns. In PostgreSQL, a **schema** is also a named folder inside a database that groups tables, such as the default `public` schema or a separate `audit` schema. A table's full name is `schema.table`, for example `public.donors`. Context tells you which meaning is used.

### NULL: the missing value

**NULL** means "unknown" or "not applicable". It is not zero, not an empty string and not `false`. A donor whose last donation date is unknown has `last_donated_at = NULL`.

NULL behaves differently from every other value, and this catches everyone at least once:

```sql
SELECT NULL = NULL;          -- NULL (not true!) : "unknown equals unknown" is unknown
SELECT NULL <> 5;            -- NULL
SELECT 5 + NULL;             -- NULL
SELECT NULL IS NULL;         -- true  : the correct way to test for NULL
SELECT NULL IS DISTINCT FROM NULL;   -- false : NULL-safe comparison

-- This finds NOTHING, even if some users have no email:
SELECT * FROM users WHERE email = NULL;
-- This is correct:
SELECT * FROM users WHERE email IS NULL;
```

SQL uses **three-valued logic**: a condition can be true, false or unknown (NULL). `WHERE` keeps only rows where the condition is *true*, so unknown rows are dropped.

> **Common mistake:** Writing `WHERE status <> 'cancelled'` and expecting rows with a NULL status to be included. `NULL <> 'cancelled'` is unknown, so those rows are silently excluded. Either make the column `NOT NULL` with a default (best), or write `WHERE status IS DISTINCT FROM 'cancelled'`.

> **Tip:** Make every column `NOT NULL` unless you can explain what NULL would *mean* for it. "Not known yet" (a donor's last donation date) is a good reason. "I was not sure" is not.

> **In one line:** A relational database stores facts as rows in typed tables, links them by values, and treats NULL as "unknown", which is never equal to anything.

## 27.5 Keys

A **key** is a column, or set of columns, used to identify rows. Keys are how the relational model replaces the old hand-made pointers.

### Super keys, candidate keys and primary keys

- A **super key** is any set of columns whose values are unique for every row. For users, `{id}`, `{email}` and `{email, name}` are all super keys.
- A **candidate key** is a *minimal* super key: remove any column and it stops being unique. `{id}` and `{email}` are candidate keys; `{email, name}` is not, because `email` alone is already unique.
- The **primary key (PK)** is the one candidate key you choose as the main identifier of the row. Every table should have one. It is automatically `NOT NULL` and `UNIQUE`, and PostgreSQL creates an index for it.
- The other candidate keys are **alternate keys**. You enforce them with `UNIQUE` constraints.

```sql
CREATE TABLE users (
  id     bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,  -- primary key
  email  text NOT NULL UNIQUE,                             -- alternate key
  phone  text NOT NULL UNIQUE,                             -- alternate key
  name   text NOT NULL                                     -- not a key: names repeat
);
```

### Composite keys

A **composite key** is made of two or more columns together. It is common in join tables, where the pair is unique but neither column is unique alone.

```sql
-- A donor can speak many languages; a language is spoken by many donors.
CREATE TABLE donor_languages (
  donor_id    bigint NOT NULL,
  language    text   NOT NULL,
  PRIMARY KEY (donor_id, language)   -- the PAIR is unique
);
```

### Foreign keys

A **foreign key (FK)** is a column in one table that refers to the primary key (or a unique key) of another table. It says "this row belongs to that row", and the database guarantees the referenced row exists. This guarantee is called **referential integrity**.

```sql
CREATE TABLE donations (
  id        bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  donor_id  bigint NOT NULL REFERENCES donors (id),  -- foreign key
  donated_at timestamptz NOT NULL
);

INSERT INTO donations (donor_id, donated_at) VALUES (999, now());
-- ERROR:  insert or update on table "donations" violates foreign key constraint
--         "donations_donor_id_fkey"
-- DETAIL: Key (donor_id)=(999) is not present in table "donors".
```

```text
   donors                         donations
 ┌────┬─────────────┐          ┌────┬──────────┬─────────────┐
 │ id │ full_name   │          │ id │ donor_id │ donated_at  │
 ├────┼─────────────┤          ├────┼──────────┼─────────────┤
 │ 1  │ Ayesha Khan │◄─────────┤ 10 │    1     │ 2026-01-05  │
 │ 2  │ Bilal Ahmed │◄────┐    │ 11 │    1     │ 2026-04-09  │
 └────┴─────────────┘     └────┤ 12 │    2     │ 2026-02-20  │
     parent table              └────┴──────────┴─────────────┘
   (referenced)                    child table (referencing)
```

> **Analogy:** In the records office, an appointment card does not copy the patient's name and address. It just says "Patient No. 1042". The clerk refuses an appointment card for a patient number that has no card in the patients cabinet. That number is the foreign key; the clerk's check is referential integrity.

> **Difference:** **Primary key vs foreign key.** A **primary key** identifies a row in *its own* table and must be unique and not null; a table has exactly one. A **foreign key** points to a row in *another* (or the same) table; it can repeat (many donations share one `donor_id`), can be nullable if the link is optional, and a table can have many foreign keys.

> **Difference:** **PRIMARY KEY vs UNIQUE.** Both guarantee uniqueness and create an index. A table has only one primary key and its columns can never be NULL; it is the row's official identity and the target of foreign keys. A table can have many `UNIQUE` constraints, and in PostgreSQL a `UNIQUE` column may hold several NULLs by default (because NULL is not equal to NULL), unless you declare it `UNIQUE NULLS NOT DISTINCT` (PostgreSQL 15 and later).

### Natural keys vs surrogate keys

A **natural key** is a value that already exists in the real world and is unique: an email address, a national ID card number (CNIC in Pakistan), an ISO country code (`PK`), a phone number, a vehicle registration plate.

A **surrogate key** is an artificial value invented by the database with no business meaning: `1, 2, 3...` or a UUID.

| | Natural key | Surrogate key |
|---|---|---|
| Example | `email`, `cnic`, `country_code` | `id bigint`, `id uuid` |
| Meaning | Has business meaning | Meaningless by design |
| Stability | Can change (people change email and phone numbers) | Never changes |
| Size | Often long text | Small, fixed size (8 or 16 bytes) |
| Privacy | May be personal data (CNIC in every URL and log) | Safe to expose (UUIDs) |
| Joins | Slower, wider foreign keys everywhere | Fast, narrow foreign keys |
| Duplicates | The database prevents real-world duplicates | Must add a separate `UNIQUE` on the natural value |

The professional default: **use a surrogate primary key, and add `UNIQUE` constraints on natural keys.** You get stable, small IDs for relationships, and the database still stops two users from registering the same email.

```sql
CREATE TABLE users (
  id    uuid PRIMARY KEY DEFAULT gen_random_uuid(),  -- surrogate: used by foreign keys
  email text NOT NULL UNIQUE,                        -- natural: still unique
  cnic  text UNIQUE                                  -- natural, optional
);
```

Natural keys still make sense for small, truly stable reference data: `country_code char(2) PRIMARY KEY` with values like `'PK'`, or currency codes like `'PKR'`.

> **Common mistake:** Using a phone number or email as the primary key because "it is unique anyway". The day a donor changes their number, you must update the primary key *and every foreign key in every table that references it*. Use a surrogate `id` and keep `phone` as `UNIQUE`.

### Serial and identity vs UUID

Two kinds of surrogate keys dominate.

**Auto-incrementing integers.** The database hands out 1, 2, 3, and so on. In PostgreSQL, the modern way is an **identity column**; the older `serial` type does almost the same thing with a hidden sequence.

```sql
-- Modern, SQL-standard (PostgreSQL 10+): prefer this
id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY

-- Older PostgreSQL shorthand, still common in tutorials
id bigserial PRIMARY KEY
```

`GENERATED ALWAYS` refuses manual values unless you explicitly override, which prevents accidental clashes with the sequence. Use `bigint` rather than `int`: a 32-bit `int` runs out at about 2.1 billion, which a busy GPS-points table can reach.

**UUIDs** (Universally Unique Identifiers) are 128-bit values written as 36 characters, like `0b6d8f2e-3c1a-4e7b-9a55-2f1d0c9e8b71`. They can be generated anywhere (database, API server, even a Flutter app offline) with essentially no chance of collision.

```sql
-- Random UUID (version 4): built into PostgreSQL 13+
id uuid PRIMARY KEY DEFAULT gen_random_uuid()

-- Time-ordered UUID (version 7): built into PostgreSQL 18+
id uuid PRIMARY KEY DEFAULT uuidv7()
```

| | `bigint` identity | UUID v4 (random) | UUID v7 (time-ordered) |
|---|---|---|---|
| Size | 8 bytes | 16 bytes | 16 bytes |
| Readable | `/donors/42` | long | long |
| Guessable | Yes: `/donors/43` is next | No | Not practically, but reveals creation time |
| Leaks business volume | Yes (ID 50,000 means about 50,000 donors) | No | Partly (timestamps) |
| Generate outside the DB | No | Yes | Yes |
| Merge data from many databases | Clashes | Safe | Safe |
| Index performance | Excellent: always appended at the end | Worse: random inserts spread across the index | Good: roughly appended in order |

> **Difference:** **UUID v4 vs UUID v7.** Both are 128-bit and globally unique. **v4** is fully random, so new rows land in random places in the primary key index; on very large tables this causes more page splits and cache misses. **v7** puts a millisecond timestamp in the first bits, so new IDs are roughly increasing and insert like integers, while still being generated anywhere. For new projects that want UUIDs, v7 is the better default when your tools support it; v4 is fine for most apps.

> **Tip:** A clean, common compromise is: UUIDs for anything that appears in URLs, API responses or the mobile app (users, donors, requests), and `bigint` identity for high-volume internal tables that never leave the server (GPS points, audit logs). In Prisma, `@default(uuid())` generates UUIDs on the client side and `@default(dbgenerated("gen_random_uuid()"))` lets PostgreSQL do it (Chapter 31).

> **Warning:** Sequential IDs in public URLs invite **enumeration**: an attacker changes `/api/requests/1041` to `/api/requests/1042` and reads someone else's blood request, including phone numbers and hospital names. Random IDs make this harder, but they are **not** access control. Always check in your NestJS service that the current user is allowed to see that row (Chapter 24).

> **In one line:** Give every table a stable surrogate primary key, keep real-world identifiers unique with `UNIQUE`, and link tables with foreign keys the database enforces.

> **From the past:** In 2010 **Twitter** was planning to move tweet storage away from MySQL, whose auto-increment IDs only work when one server hands them out. Twitter needed IDs that many machines could create at once without asking each other, and that still sorted roughly by time. Its engineers built **Snowflake**, which packs a timestamp, a machine number and a sequence counter into one 64-bit integer. One side effect surprised API users: the numbers were too large for JavaScript to represent exactly, so JavaScript apps rounded some IDs and pointed at the wrong tweets. Twitter added a string copy of every ID, `id_str`, to its API responses. The lesson for you: choose your key type with the whole system in mind, including every client that will read it.

> **Looking ahead:** In 2024 the IETF published RFC 9562, which standardised **UUID version 7**: a UUID whose first bits are a timestamp, so new IDs sort by creation time and land near each other in a B-tree index. It combines the main benefit of Snowflake-style IDs with the familiar UUID format. Databases, ORMs and ID libraries have started to add support for it. Expect UUIDv7 to become a common default for new tables that need IDs created outside the database. What to learn now: know why random UUIDv4 keys spread writes across an index, and check whether your database and ORM can generate UUIDv7.

## 27.6 Relationships

A **relationship** describes how rows in one table relate to rows in another. Its **cardinality** says how many on each side: one-to-one, one-to-many or many-to-many. Getting cardinality right is the heart of data modelling, because it decides where each foreign key goes.

### One-to-many (1:N)

The most common relationship. One parent row has many child rows; each child belongs to exactly one parent.

- One donor has many donations; each donation is by one donor.
- One hospital has many blood requests; each request is at one hospital.
- One NOX organisation has many devices.

**Rule:** the foreign key goes on the **many** side.

```sql
CREATE TABLE hospitals (
  id   bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  name text NOT NULL
);

CREATE TABLE blood_requests (
  id          bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  hospital_id bigint NOT NULL REFERENCES hospitals (id), -- FK on the "many" side
  blood_group text   NOT NULL,
  units       int    NOT NULL
);
```

```text
 hospitals (1)                    blood_requests (N)
 ┌────┬───────────────────┐       ┌────┬─────────────┬───────┐
 │ id │ name              │       │ id │ hospital_id │ group │
 ├────┼───────────────────┤       ├────┼─────────────┼───────┤
 │ 1  │ Services Hospital │◄──┬───┤ 81 │      1      │ O-    │
 │ 2  │ Jinnah Hospital   │   └───┤ 82 │      1      │ A+    │
 └────┴───────────────────┘   ┌───┤ 83 │      2      │ B+    │
                ▲─────────────┘   └────┴─────────────┴───────┘
```

> **Common mistake:** Putting the list on the "one" side, such as a `request_ids` text column on `hospitals` holding `"81,82"`. You cannot index it properly, cannot enforce that the requests exist, and every update must rewrite the string. A parent never stores a list of its children; each child stores its parent's ID.

### One-to-one (1:1)

Each row on one side matches at most one row on the other.

- One user has at most one donor profile (not every user is a donor; some are hospital staff).
- One device in NOX has one current SIM record.

**Rule:** put the foreign key on the optional or "extension" side, and make it `UNIQUE`. The `UNIQUE` is what turns one-to-many into one-to-one.

```sql
CREATE TABLE donor_profiles (
  id          bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  user_id     bigint NOT NULL UNIQUE REFERENCES users (id), -- UNIQUE makes it 1:1
  blood_group text   NOT NULL
);
```

A variation uses the same value as both primary key and foreign key (`user_id bigint PRIMARY KEY REFERENCES users (id)`). It saves a column and makes the 1:1 obvious.

Why split at all instead of adding columns to `users`? Good reasons are: the extra columns apply only to some rows (only donors have a blood group), they are large or rarely read (a profile photo, a long bio), or they have different security rules (medical details). If none apply, one table is simpler.

> **Difference:** **One-to-one vs one-to-many in SQL.** Both are written as a foreign key. The only difference is a `UNIQUE` constraint on the foreign key column. Without it, nothing stops a user from having two donor profiles. Prisma uses the same rule: a relation field with `@unique` on the scalar becomes 1:1 (Chapter 31).

### Many-to-many (M:N)

Rows on both sides can relate to many rows on the other side.

- A donor can respond to many blood requests; a request receives responses from many donors.
- A NOX user can watch many devices; a device can be watched by many users.
- A medicine is stocked by many pharmacies; a pharmacy stocks many medicines (Pillpoint).

A relational table cannot hold a list in a cell, so a many-to-many relationship always needs a third table, called a **join table** (also junction, link, bridge or associative table). It holds one row per pair, with a foreign key to each side.

```sql
CREATE TABLE pharmacies (
  id   bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  name text NOT NULL
);

CREATE TABLE medicines (
  id   bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  name text NOT NULL UNIQUE
);

-- The join table: one row per (pharmacy, medicine) pair
CREATE TABLE pharmacy_stock (
  pharmacy_id bigint NOT NULL REFERENCES pharmacies (id),
  medicine_id bigint NOT NULL REFERENCES medicines (id),
  quantity    int    NOT NULL CHECK (quantity >= 0),   -- data ABOUT the pair
  price_pkr   numeric(10, 2) NOT NULL,
  updated_at  timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (pharmacy_id, medicine_id)               -- each pair only once
);
```

```text
 pharmacies           pharmacy_stock                  medicines
 ┌────┬────────┐     ┌──────────┬──────────┬─────┐    ┌────┬─────────────┐
 │ id │ name   │     │ pharm_id │ medic_id │ qty │    │ id │ name        │
 ├────┼────────┤     ├──────────┼──────────┼─────┤    ├────┼─────────────┤
 │ 1  │ Fazal  │◄────┤    1     │    7     │ 40  ├───►│ 7  │ Panadol     │
 │ 2  │ Clinix │◄─┐  │    1     │    9     │  3  ├───►│ 9  │ Augmentin   │
 └────┴────────┘  └──┤    2     │    7     │ 12  ├──┘ └────┴─────────────┘
                     └──────────┴──────────┴─────┘
```

Notice that `quantity` and `price_pkr` belong to neither a pharmacy nor a medicine. They describe the *pair*. A join table that carries its own data is often promoted to a real concept with its own name: "stock entry", "donation", "enrolment", "membership". In fact, BloodBridge's `donations` table is a join between donors and blood requests with extra data (date, units, status).

> **Difference:** **Implicit vs explicit many-to-many.** An **implicit** join table only holds the two foreign keys, and tools like Prisma can create and hide it for you. An **explicit** join table is a model you define yourself, so you can add columns such as `quantity`, `role` or `created_at`. Start explicit whenever you can imagine ever needing data about the link; converting later requires a migration.

### Self-referencing relationships

A table can have a foreign key to itself.

```sql
CREATE TABLE users (
  id          bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  name        text   NOT NULL,
  referred_by bigint REFERENCES users (id)   -- which donor invited this donor (optional)
);

-- Categories nested inside categories (Pillpoint: Medicines > Pain relief > Paracetamol)
CREATE TABLE categories (
  id        bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  name      text   NOT NULL,
  parent_id bigint REFERENCES categories (id)
);
```

Querying trees like this uses recursive CTEs (Chapter 28).

### Optional vs mandatory participation

Cardinality says "how many at most". **Participation** says "at least one or zero". It is set by `NOT NULL` on the foreign key:

- `hospital_id bigint NOT NULL REFERENCES hospitals (id)`: every request **must** have a hospital.
- `assigned_donor_id bigint REFERENCES donors (id)`: a request **may** have an assigned donor; NULL means "not yet".

| Relationship | Where the FK goes | Extra rule | Example |
|---|---|---|---|
| One-to-many | On the "many" (child) table | `NOT NULL` if the child must have a parent | `donations.donor_id` |
| One-to-one | On the extension/optional table | `UNIQUE` on the FK | `donor_profiles.user_id` |
| Many-to-many | In a new join table, one FK to each side | Composite PK or `UNIQUE` on the pair | `pharmacy_stock` |
| Self-reference | On the same table | Usually nullable (the root has no parent) | `categories.parent_id` |

> **Real-world example:** In **NOX**, an organisation (a transport company) has many devices (1:N, `devices.organisation_id`). Each device has one SIM card record (1:1, `sims.device_id UNIQUE`). Supervisors watch many devices and each device is watched by many supervisors (M:N, `device_watchers(user_id, device_id)` with a `can_lock boolean` column, because the permission belongs to the pair, not to the user or the device alone).

> **In one line:** Put the foreign key on the "many" side, add `UNIQUE` to make it one-to-one, and use a join table for many-to-many.

## 27.7 Entity-relationship (ER) diagrams

Before writing SQL, professionals draw the data. An **entity-relationship diagram (ERD)** shows the **entities** (things you store: Donor, Request), their **attributes** (fields) and the **relationships** between them. Peter Chen introduced the entity-relationship model in 1976, and it is still the standard way to talk about data design.

> **The problem it solved:** Developers and business people struggled to agree on what data a system needed. Long text specifications hid contradictions ("a request has one donor" in one paragraph, "many donors can respond" in another). An ER diagram puts the whole model on one page, so a hospital administrator, a designer and a backend developer can point at the same box and line and agree before any code exists.

### Three levels of data model

| Level | Audience | Contains | Example |
|---|---|---|---|
| **Conceptual** | Business, product | Entities and relationships only, no types | "A Donor makes Donations to Requests" |
| **Logical** | Developers | Attributes, keys, cardinality, normalised | `donations(id, donor_id FK, request_id FK, donated_at)` |
| **Physical** | Database | Exact types, indexes, constraints for one DBMS | `donated_at timestamptz NOT NULL`, index on `donor_id` |

You usually sketch the conceptual level on a whiteboard, refine it into a logical model, and the physical model *is* your migration SQL or Prisma schema.

### Crow's foot notation

The most common notation in industry is **crow's foot**. Each end of a relationship line shows the minimum and maximum number of rows on that side.

```text
 Symbol at a line end        Meaning
 ────────────────────        ──────────────────────────────
     ──┼┼──                  exactly one (one and only one)
     ──○┼──                  zero or one
     ──┼<──                  one or many
     ──○<──                  zero or many

 Read it as: the symbol NEAREST an entity says how many of THAT
 entity relate to ONE row on the other side.

 ┌──────────┐                       ┌────────────┐
 │  DONOR   │ ┼┼──────────────────○< │  DONATION  │
 └──────────┘                       └────────────┘
 one donor makes zero or many donations;
 each donation belongs to exactly one donor
```

### A text ERD for BloodBridge

You will build this schema in section 27.15. Here is the conceptual and logical model first.

```text
 ┌──────────────────┐            ┌──────────────────┐
 │      USER        │            │     HOSPITAL     │
 ├──────────────────┤            ├──────────────────┤
 │ PK id            │            │ PK id            │
 │    email   (UQ)  │            │    name          │
 │    phone   (UQ)  │            │    city          │
 │    role          │            │    location      │
 └───┬──────────┬───┘            └────────┬─────────┘
     ┼┼         ┼┼                        ┼┼
     │          │                         │
     ○┼         ○<                        ○<
 ┌───┴──────────────┐  ┌──────────────────┴───────┐
 │      DONOR       │  │      BLOOD_REQUEST       │
 ├──────────────────┤  ├──────────────────────────┤
 │ PK id            │  │ PK id                    │
 │ FK user_id (UQ)  │  │ FK requested_by → USER   │
 │    blood_group   │  │ FK hospital_id           │
 │    location      │  │    blood_group           │
 │    last_donated  │  │    units_needed          │
 └────────┬─────────┘  │    urgency, status       │
          ┼┼           └────────────┬─────────────┘
          │                         ┼┼
          ○<                        ○<
     ┌────┴─────────────────────────┴────┐
     │             DONATION              │
     ├───────────────────────────────────┤
     │ PK id                             │
     │ FK donor_id                       │
     │ FK request_id                     │
     │    units, status, donated_at      │
     └───────────────────────────────────┘

 USER ┼┼───○< NOTIFICATION   (a user receives many notifications)
```

Reading it aloud is a good test: "A user has zero or one donor profile. A user can create zero or many blood requests. A hospital has zero or many requests. A donor makes zero or many donations, and a request receives zero or many donations. Each donation links exactly one donor and one request."

### How to design a data model, step by step

1. **List the nouns** in the requirements. "A *hospital* posts a blood *request*; nearby *donors* get a *notification*; a donor who gives blood records a *donation*." The nouns are candidate entities.
2. **List the verbs between nouns.** "posts", "notifies", "gives". These are relationships.
3. **Decide cardinality** for each relationship by asking two questions: "Can one A have many B?" and "Can one B have many A?".
4. **List the attributes** of each entity. Ask "what do we need to show, filter, sort or calculate?".
5. **Pick primary keys** (surrogate) and identify natural keys to make `UNIQUE`.
6. **Place foreign keys** using the rules from section 27.6. Create join tables for many-to-many.
7. **Normalise** (section 27.8) to remove duplication.
8. **Add constraints**, types and indexes for the physical model.
9. **Test with real questions.** Write the SQL for the ten most important screens. If a query is painful, revisit the design.

> **Tip:** Tools that draw ERDs from code save time and stay up to date: **dbdiagram.io** (write a small text language), **DBeaver** and **pgAdmin** (reverse-engineer a live database), and **Prisma ERD generators** that draw your `schema.prisma`. For quick sketches in a README or chat, the Mermaid `erDiagram` syntax is supported by GitHub.

> **Difference:** **Entity vs table.** An **entity** is a concept in the model ("Donor"). A **table** is its physical implementation (`donors`). Usually there is one table per entity, but a many-to-many relationship adds a table that is not an entity, and an entity with optional extensions may become two tables.

> **In one line:** An ER diagram shows entities, their attributes and the cardinality of each relationship, so everyone agrees on the data before any code is written.

## 27.8 Normalisation

**Normalisation** is the process of organising tables so each fact is stored in exactly one place. It removes duplication, and with it a whole family of bugs called **anomalies**.

> **The problem it solved:** Early databases often used one wide table per report, copying the same details into many rows. Updating a customer's address meant finding and changing every copy, and missing one left the data contradicting itself. Codd defined the first normal forms in the early 1970s, and Raymond Boyce and Codd defined Boyce-Codd Normal Form (BCNF) in 1974, as precise rules for when a design is free of these problems.

### The starting point: one big table

Imagine a new developer stores BloodBridge donations in a spreadsheet-style table:

```text
 donations_flat
 ┌────┬──────────────┬───────┬──────────────┬─────────┬──────────────┬─────────┐
 │ id │ donor_name   │ group │ donor_phones │ hosp_id │ hosp_name    │ hosp_   │
 │    │              │       │              │         │              │ city    │
 ├────┼──────────────┼───────┼──────────────┼─────────┼──────────────┼─────────┤
 │ 1  │ Ayesha Khan  │ O-    │ 0300-111,    │ 1       │ Services     │ Lahore  │
 │    │              │       │ 0321-222     │         │              │         │
 │ 2  │ Ayesha Khan  │ O-    │ 0300-111     │ 2       │ Jinnah       │ Lahore  │
 │ 3  │ Bilal Ahmed  │ B+    │ 0333-333     │ 1       │ Services     │ Lahore  │
 └────┴──────────────┴───────┴──────────────┴─────────┴──────────────┴─────────┘
```

It looks convenient, but watch what goes wrong:

| Anomaly | Example |
|---|---|
| **Update anomaly** | Ayesha's blood group was recorded wrongly. You fix row 1 and forget row 2. Now the database says she is two blood groups. |
| **Insert anomaly** | A new donor registers but has not donated yet. There is no donation row to put her in, so you cannot store her at all (or you insert a fake donation). |
| **Delete anomaly** | You delete donation 3 because it was a test. Bilal disappears from the system completely, because that was his only row. |
| **Redundancy** | "Services, Lahore" is stored in every donation at that hospital. Thousands of copies, more storage, more chances to disagree. |

Normalisation fixes these by splitting the table along **dependencies**.

### Functional dependencies: the idea behind it all

A **functional dependency**, written `A → B`, means "if you know A, you know exactly one B". Knowing a donor's ID tells you their name: `donor_id → donor_name`. Knowing a hospital ID tells you the hospital's city: `hosp_id → hosp_city`. Knowing a name does *not* tell you an ID (two people can share a name), so `donor_name → donor_id` does not hold.

Every normal form is a rule about which dependencies are allowed in a table. In plain words: **every non-key column must depend on the key, the whole key, and nothing but the key.** That phrase, a famous summary attributed to Bill Kent, covers 1NF, 2NF and 3NF in one sentence.

### First Normal Form (1NF): atomic values, no repeating groups

A table is in **1NF** when:

- every cell holds a **single (atomic) value**, not a list;
- there are **no repeating groups** of columns such as `phone1, phone2, phone3`;
- every row is unique (there is a primary key).

`donor_phones` holding `"0300-111, 0321-222"` breaks 1NF. So would columns `phone1` and `phone2`. You cannot easily search by phone, cannot make phones unique and cannot have a third phone without changing the schema.

The fix is to move the repeating values into their own table, one row per value:

```sql
CREATE TABLE donor_phones (
  donor_id bigint NOT NULL REFERENCES donors (id),
  phone    text   NOT NULL UNIQUE,
  PRIMARY KEY (donor_id, phone)
);
```

```text
 Before (not 1NF)                     After (1NF)
 donor_id │ donor_phones              donor_id │ phone
 ─────────┼──────────────────         ─────────┼──────────
    1     │ 0300-111, 0321-222  ──►      1     │ 0300-111
                                         1     │ 0321-222
```

> **Note:** "Atomic" depends on how you use the value. A full address stored in one `text` column is fine if you only ever display it. If you filter by city, the city needs its own column. PostgreSQL arrays and `jsonb` technically break 1NF; they are acceptable for data you always read and write as a whole (tags, a settings object), and a bad idea for data you join, filter or constrain on.

### Second Normal Form (2NF): depend on the whole key

A table is in **2NF** when it is in 1NF and **no non-key column depends on only part of a composite key**. 2NF only matters for tables with composite keys.

Example: a table recording which donors responded to which requests.

```text
 request_responses   PK = (donor_id, request_id)
 ┌──────────┬────────────┬──────────────┬───────────────┬──────────────┐
 │ donor_id │ request_id │ donor_name   │ request_group │ responded_at │
 ├──────────┼────────────┼──────────────┼───────────────┼──────────────┤
 │    1     │     81     │ Ayesha Khan  │ O-            │ 10:05        │
 │    1     │     82     │ Ayesha Khan  │ A+            │ 11:40        │
 │    3     │     81     │ Bilal Ahmed  │ O-            │ 10:12        │
 └──────────┴────────────┴──────────────┴───────────────┴──────────────┘

 dependencies:
   (donor_id, request_id) → responded_at     whole key   ✓
   donor_id               → donor_name       PART of key ✗
   request_id             → request_group    PART of key ✗
```

`donor_name` depends only on `donor_id`, and `request_group` only on `request_id`. These are **partial dependencies**, and they cause the same anomalies as before. The fix: move each partially dependent column to the table where its determinant is the whole key.

```text
 donors(id PK, full_name, ...)
 blood_requests(id PK, blood_group, ...)
 request_responses(donor_id FK, request_id FK, responded_at,
                   PK (donor_id, request_id))
```

> **Tip:** If every table has a single-column surrogate primary key, partial dependencies on the key cannot happen, so 2NF is automatic. But keep the idea in mind: a join table with `id` as its key and `UNIQUE (donor_id, request_id)` can still hide `donor_name` in the wrong place. Think in terms of the real candidate key, not just the `id` column.

### Third Normal Form (3NF): nothing but the key

A table is in **3NF** when it is in 2NF and **no non-key column depends on another non-key column**. Such a chain, `key → A → B`, is called a **transitive dependency**.

Back to the flat donations table, after 1NF and 2NF fixes:

```text
 donations   PK = id
 ┌────┬──────────┬─────────┬────────────┬────────────┬────────────┐
 │ id │ donor_id │ hosp_id │ hosp_name  │ hosp_city  │ donated_at │
 ├────┼──────────┼─────────┼────────────┼────────────┼────────────┤
 │ 1  │    1     │    1    │ Services   │ Lahore     │ 2026-01-05 │
 │ 2  │    1     │    2    │ Jinnah     │ Lahore     │ 2026-04-09 │
 │ 3  │    3     │    1    │ Services   │ Lahore     │ 2026-02-20 │
 └────┴──────────┴─────────┴────────────┴────────────┴────────────┘

   id → hosp_id → hosp_name, hosp_city      transitive ✗
```

`hosp_name` and `hosp_city` depend on `hosp_id`, which is not the key. The hospital's details are facts about the hospital, not about the donation. Move them to `hospitals`:

```sql
CREATE TABLE hospitals (
  id   bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  name text NOT NULL,
  city text NOT NULL
);

CREATE TABLE donations (
  id          bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  donor_id    bigint NOT NULL REFERENCES donors (id),
  hospital_id bigint NOT NULL REFERENCES hospitals (id),
  donated_at  timestamptz NOT NULL
);
```

Now renaming a hospital changes one row, and every donation shows the new name through a join.

Another classic 3NF violation is a **derived value**: storing `age` next to `date_of_birth` (age depends on the date of birth and the current date), or `total` next to `quantity` and `unit_price`. Calculate these in queries, or use a generated column (section 27.10).

### Boyce-Codd Normal Form (BCNF)

3NF allows one rare loophole. **BCNF** closes it: a table is in BCNF when, **for every functional dependency `A → B`, A is a super key** (A uniquely identifies the row). 3NF only demanded this for non-key columns; BCNF demands it for every column.

The loophole appears when a table has several overlapping candidate keys. A worked example from BloodBridge: hospitals have blood bank **counters**, each counter is run by one supervisor, and a supervisor works at only one counter. Donors are assigned to a counter for each visit.

```text
 visit_assignments
 ┌──────────┬────────────┬──────────────────┐
 │ donor_id │ counter    │ supervisor       │
 ├──────────┼────────────┼──────────────────┤
 │    1     │ Counter A  │ Dr. Hina         │
 │    3     │ Counter A  │ Dr. Hina         │
 │    1     │ Counter B  │ Dr. Usman        │
 │    4     │ Counter B  │ Dr. Usman        │
 └──────────┴────────────┴──────────────────┘

 rules:      a donor sees one supervisor per counter
 candidate keys: (donor_id, counter)  and  (donor_id, supervisor)
 dependency:     supervisor → counter     but supervisor is NOT a super key
```

Every column here is part of some candidate key, so there are no "non-key" columns and the table is technically in 3NF. Yet "Dr. Hina works at Counter A" is repeated in every row with her, and if you change her counter in one row but not the other, the data contradicts itself. That is an update anomaly, so the design is not in BCNF.

The fix splits the dependency out:

```text
 supervisors(supervisor PK, counter)          ← supervisor → counter
 visit_assignments(donor_id, supervisor,      ← counter is found by a join
                   PK (donor_id, supervisor))
```

> **Note:** The BCNF split above loses the ability to enforce "one supervisor per donor per counter" with a simple unique constraint, because `counter` now lives in another table. This is a known trade-off: a BCNF decomposition does not always preserve every dependency, while 3NF always can. In practice you pick BCNF and enforce the lost rule in a trigger or the service layer, or you stay in 3NF and accept the small redundancy.

### Higher normal forms

There are further normal forms (4NF deals with independent multi-valued facts in one table; 5NF with tables that must be split into three or more to avoid redundancy). You rarely need their names in day-to-day work. If every table describes **one thing**, and every many-to-many relationship has its own join table, you are almost always already there.

| Normal form | Rule in plain words | Typical violation | Fix |
|---|---|---|---|
| 1NF | One value per cell, no repeating groups, has a key | `phones = "0300, 0321"`, `phone1, phone2` | Child table, one row per value |
| 2NF | Non-key columns depend on the **whole** key | `donor_name` in a `(donor_id, request_id)` table | Move to the table keyed by `donor_id` |
| 3NF | Non-key columns depend on **nothing but** the key | `hospital_city` in `donations` | Move to `hospitals`, keep only `hospital_id` |
| BCNF | Every determinant is a super key | `supervisor → counter` in an assignment table | Split out the dependency into its own table |

> **Difference:** **3NF vs BCNF.** 3NF says no *non-key* column may depend on something other than a key. BCNF says *no column at all* may be determined by something that is not a super key. They only differ when a table has several overlapping composite candidate keys, which is rare. Most well-designed 3NF tables are already in BCNF.

> **Remember:** The key, the whole key, and nothing but the key. 1NF: there *is* a key and one value per cell. 2NF: the *whole* key. 3NF: *nothing but* the key.

> **In one line:** Normalisation splits tables until every fact is stored once, which removes update, insert and delete anomalies.

## 27.9 When to denormalise

**Denormalisation** is deliberately storing a fact in more than one place, or storing a derived value, to make reads faster or simpler. It is a trade: faster reads in exchange for more work (and risk) on every write.

> **Key idea:** Normalise first, denormalise only when a measured performance problem demands it. A normalised design is easy to keep correct. A denormalised design is easy to read and easy to corrupt.

### Good reasons to denormalise

- **Expensive aggregates read constantly.** Showing "units still needed" on every request card means summing donations each time. A `units_fulfilled` counter column on `blood_requests` makes the list query trivial.
- **Historical snapshots.** An order must keep the price *at the time of purchase*, even if the product price changes later. Copying `price_pkr` into `order_items` is not redundancy; it is a different fact ("the price paid").
- **Reporting and analytics.** Data warehouses use wide, denormalised **star schemas** on purpose (section 27.14).
- **Read models for very hot screens.** A NOX live dashboard might read a `device_latest_status` table updated on each GPS ping, instead of finding the newest of millions of points.
- **Search and caching.** Copies in Elasticsearch, Redis or a materialised view (Chapter 28) are denormalised data you can rebuild.

### How to denormalise safely

The danger is the copies drifting apart. Keep them in sync with one of these, from safest to riskiest:

1. **Generated columns** computed by the database from other columns of the same row (section 27.10).
2. **Materialised views** refreshed on a schedule (Chapter 28).
3. **Triggers**, functions the database runs automatically on insert, update or delete.
4. **Updating both in the same transaction** in your service code (section 27.12).
5. **Asynchronous jobs** that recompute later (eventually consistent).

```sql
-- Keep blood_requests.units_fulfilled in sync inside ONE transaction
BEGIN;
INSERT INTO donations (donor_id, request_id, units, status)
VALUES (1, 81, 1, 'completed');

UPDATE blood_requests
SET units_fulfilled = units_fulfilled + 1
WHERE id = 81;
COMMIT;   -- both changes happen, or neither does
```

> **Difference:** **Redundant data vs snapshot data.** **Redundant** data is a copy of a fact that lives elsewhere and must always match it (the donor's current blood group copied into donations); it can drift and should be avoided or kept in sync. **Snapshot** data records what something was at a moment (the price paid, the hospital address printed on a certificate); it is *supposed* to differ from the current value later, so it is correct to store it.

> **Real-world example:** In **Pillpoint**, a search for "Panadol near me" must be instant. The normalised tables are `pharmacies`, `medicines` and `pharmacy_stock`. The search page reads a materialised view that joins all three with the pharmacy's location and only includes rows with `quantity > 0`, refreshed every few minutes. Writes still go to the normalised tables, so the truth is never in doubt, and the view can be rebuilt any time.

> **Common mistake:** Denormalising "for speed" before having any users. You pay the cost of keeping copies in sync on day one, and you usually guess wrong about which query will be slow. Add indexes first (Chapter 29), measure with `EXPLAIN ANALYZE`, and only then consider a counter column or a materialised view.

> **In one line:** Denormalise only to fix a measured read problem, keep the normalised tables as the source of truth, and keep copies in sync inside the database or a transaction.

## 27.10 Data types and choosing them

Every column has a **data type**. The type decides which values are allowed, how much space each value takes, how values sort and compare, and which functions work on them. Choosing types well is the first line of defence against bad data: a `date` column cannot hold `"next Tuesday"`.

We use PostgreSQL types here because it is the reader's main database. Chapter 29 lists the MySQL equivalents.

### Numbers

| Type | Size | Range / precision | Use for |
|---|---|---|---|
| `smallint` | 2 bytes | −32,768 to 32,767 | Small counts where space matters (rarely worth it) |
| `integer` (`int`) | 4 bytes | about ±2.1 billion | Counts, quantities, units of blood |
| `bigint` | 8 bytes | about ±9.2 × 10¹⁸ | IDs, large counters |
| `numeric(p, s)` | variable | Exact decimals: `p` digits, `s` after the point | **Money**, quantities that must add up exactly |
| `real` / `double precision` | 4 / 8 bytes | Approximate floating point | Scientific values, sensor readings, scores |

```sql
SELECT 0.1::double precision + 0.2::double precision;  -- 0.30000000000000004
SELECT 0.1::numeric + 0.2::numeric;                    -- 0.3
```

> **Warning:** Never store money in `real` or `double precision`. Floating-point numbers cannot represent most decimal fractions exactly, so totals drift by fractions of a rupee and reconciliation fails. Use `numeric(12, 2)` for amounts, or store an integer number of the smallest unit (paisa, cents) in a `bigint`. Avoid PostgreSQL's `money` type: its behaviour depends on a locale setting.

### Text

| Type | Meaning | Notes |
|---|---|---|
| `text` | Any length | The normal choice in PostgreSQL |
| `varchar(n)` | Up to `n` characters | Same storage and speed as `text`; the limit is a constraint |
| `char(n)` | Exactly `n` characters, space-padded | Only for truly fixed codes (`char(2)` country code) |

In PostgreSQL, `text` and `varchar` perform identically. Use `text`, and add a `CHECK` when a real rule exists (`CHECK (char_length(full_name) BETWEEN 2 AND 100)`). In MySQL, `VARCHAR(n)` with a sensible `n` is the norm.

> **Note:** Case matters in comparisons: `'Ayesha@Mail.com' = 'ayesha@mail.com'` is false. For emails, either store them lowercased (`lower(email)` in the service and a `CHECK (email = lower(email))`), create a unique index on `lower(email)`, or use the `citext` extension's case-insensitive text type (Chapter 29).

### Dates and times

| Type | Stores | Use for |
|---|---|---|
| `date` | A calendar day, no time | Date of birth, `last_donated_on` |
| `time` | Time of day, no date | Opening hours (`09:00`) |
| `timestamp` (without time zone) | Date and time, no zone | Almost never; ambiguous |
| `timestamptz` (with time zone) | An exact instant, stored as UTC | **Every event**: `created_at`, `donated_at` |
| `interval` | A duration | `'90 days'`, `'15 minutes'` |

```sql
SET TIME ZONE 'Asia/Karachi';
SELECT '2026-03-14 10:00:00+05'::timestamptz;   -- 2026-03-14 10:00:00+05
SET TIME ZONE 'UTC';
SELECT '2026-03-14 10:00:00+05'::timestamptz;   -- 2026-03-14 05:00:00+00  (same instant)

SELECT now() - interval '90 days';               -- the BloodBridge cooldown cut-off
```

> **Difference:** **timestamp vs timestamptz.** Despite the name, `timestamptz` does not store a time zone. It converts the input to UTC and stores an exact instant, then shows it in the session's time zone. `timestamp` stores the wall-clock digits with no idea which zone they belong to, so `10:00` in Karachi and `10:00` in London look identical. Use `timestamptz` for anything that happened at a moment. Use `date` for calendar days.

### Booleans, enums and lookup tables

`boolean` holds `true`, `false` (or NULL). Use it for real yes/no facts: `is_available`, `phone_verified`.

When a column has a fixed list of values (blood groups, request status), you have three options:

```sql
-- Option 1: a PostgreSQL ENUM type
CREATE TYPE request_status AS ENUM ('open', 'fulfilled', 'cancelled', 'expired');
CREATE TABLE blood_requests (
  id     bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  status request_status NOT NULL DEFAULT 'open'
);

-- Option 2: text with a CHECK constraint
CREATE TABLE blood_requests_v2 (
  id     bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  status text NOT NULL DEFAULT 'open'
         CHECK (status IN ('open', 'fulfilled', 'cancelled', 'expired'))
);

-- Option 3: a lookup (reference) table with a foreign key
CREATE TABLE request_statuses (code text PRIMARY KEY, label_en text, label_ur text);
CREATE TABLE blood_requests_v3 (
  id     bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  status text NOT NULL REFERENCES request_statuses (code)
);
```

| | ENUM type | text + CHECK | Lookup table |
|---|---|---|---|
| Storage | 4 bytes | the text | the text (or an id) |
| Add a value | `ALTER TYPE ... ADD VALUE` (easy) | Replace the CHECK (easy) | `INSERT` a row (easiest, no migration) |
| Remove or rename a value | Rename is easy; removing is hard | Easy | Easy |
| Extra data per value (labels, order, colour) | No | No | Yes |
| Prisma support | Native `enum` | Plain `String` (validate in the app) | A related model |

> **Tip:** Use an `enum` (or Prisma `enum`) for small, stable, code-driven lists such as `BloodGroup` and `RequestStatus`; your TypeScript types then match the database exactly. Use a lookup table when non-developers must edit the list or each value needs extra data, such as Urdu labels for a Flutter dropdown.

### UUID, JSON, arrays and binary

| Type | Use for | Avoid for |
|---|---|---|
| `uuid` | IDs (section 27.5) | Storing as `text`, which takes more than twice the space and compares slower |
| `jsonb` | Truly flexible data: device metadata, webhook payloads, settings, AI model output | Core fields you filter, join or constrain on |
| `json` | Keeping JSON exactly as received (key order, duplicates) | Almost everything; prefer `jsonb` |
| `text[]`, `int[]` | Small lists read as a whole: tags | Lists of related entities (use a child table) |
| `bytea` | Small binary blobs: hashes, keys | Images and files (store them in object storage and save the URL) |
| `inet` / `cidr` | IP addresses and ranges | |

> **Difference:** **json vs jsonb.** `json` stores the original text and re-parses it on every access. `jsonb` stores a parsed binary form: slightly slower to write, much faster to query, supports indexing (GIN) and operators such as `@>` (contains). Use `jsonb` unless you need the exact original text.

> **Common mistake:** Putting everything in one `jsonb` column "for flexibility". You lose types, `NOT NULL`, foreign keys and simple indexes, and every query becomes `data->>'bloodGroup'`. A good rule: if your code reads a field by name in a `WHERE`, `JOIN` or `ORDER BY`, it deserves a real column.

### Geographic data

BloodBridge needs "donors within 10 km" and Pillpoint needs "pharmacies near me". You can store `latitude double precision` and `longitude double precision`, but distance queries are then slow and awkward. The **PostGIS** extension adds `geography(Point, 4326)` columns, distance functions and spatial (GiST) indexes. We use it in the BloodBridge schema below and in depth in Chapter 29.

```sql
CREATE EXTENSION IF NOT EXISTS postgis;
-- 4326 is the standard GPS coordinate system (WGS 84). Note: longitude first!
SELECT ST_Distance(
  'SRID=4326;POINT(74.3436 31.5497)'::geography,   -- Lahore (lng lat)
  'SRID=4326;POINT(74.3587 31.5204)'::geography    -- another point
) AS metres;
```

### Generated columns

A **generated column** is computed by the database from other columns in the same row. It is safe denormalisation: the copy can never drift.

```sql
CREATE TABLE blood_requests_demo (
  id              bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  units_needed    int NOT NULL,
  units_fulfilled int NOT NULL DEFAULT 0,
  units_remaining int GENERATED ALWAYS AS (units_needed - units_fulfilled) STORED
);
```

The expression can only use the row's own columns and functions whose result never changes for the same input. You cannot compute `age` from `now()`, because `now()` changes.

### A type-choosing checklist

| Data | Type | Why |
|---|---|---|
| Primary key | `uuid` or `bigint` identity | Section 27.5 |
| Name, address, message | `text` (+ `CHECK` on length) | Unlimited, same speed as `varchar` |
| Email | `text` lowercased + `UNIQUE`, or `citext` | Case-insensitive uniqueness |
| Phone number | `text` (E.164: `+923001234567`) | Leading zeros and `+`; you never do arithmetic on it |
| Money | `numeric(12, 2)` or `bigint` paisa | Exact |
| Quantity, units | `integer` + `CHECK (>= 0)` | |
| An event time | `timestamptz` | Exact instant, time-zone safe |
| A calendar day | `date` | |
| Duration | `interval` | |
| Fixed list | `enum` or `text + CHECK` | |
| Yes / no | `boolean NOT NULL DEFAULT false` | |
| Location | PostGIS `geography(Point, 4326)` | Fast distance queries |
| Flexible metadata | `jsonb` | |
| Files and images | `text` URL to object storage | Keep the database small |

> **Common mistake:** Storing phone numbers, CNICs or postal codes as integers. `03001234567` becomes `3001234567` (the leading zero is gone), `+92` cannot be stored, and nobody ever adds two phone numbers. If you do not do arithmetic on it, it is text.

> **In one line:** Choose the narrowest type that matches the real meaning of the data: exact decimals for money, `timestamptz` for events, text for identifiers, and real columns for anything you query.

> **From the past:** In January 1982 the **Vancouver Stock Exchange** launched a new index with a starting value of 1,000. The index was recalculated after every trade, and each time the program cut the result to three decimal places instead of rounding it. Each cut lost only a tiny fraction, but thousands of trades a day added up. By late 1983 the index had fallen to roughly half its starting value, and when it was recalculated correctly it was above 1,000 again. The lesson for you: how a number is stored and rounded is a design decision. Use exact `numeric` types for money and similar values, and choose rounding rules on purpose.

## 27.11 Constraints

A **constraint** is a rule the database enforces on every insert and update, from every client, forever. Your NestJS DTO validation protects one API. Constraints protect the data itself, including from scripts, migrations, admin panels, a second service written in Python and your own bugs.

> **Analogy:** DTO validation is a receptionist checking forms at one entrance. Constraints are the strict clerk inside the records office, who checks every card no matter which door it came through. You want both: the receptionist gives friendly error messages; the clerk guarantees nothing bad is ever filed.

### NOT NULL

The column must always have a value.

```sql
full_name text NOT NULL
```

### UNIQUE

No two rows may have the same value (or the same combination of values).

```sql
email text NOT NULL UNIQUE,                 -- single column
UNIQUE (donor_id, request_id)               -- a donor responds to a request only once
```

A **partial unique index** enforces uniqueness only for some rows, which solves very common rules:

```sql
-- A user may have only ONE open request at a time (but any number of closed ones)
CREATE UNIQUE INDEX one_open_request_per_user
  ON blood_requests (requested_by)
  WHERE status = 'open';

-- Email unique among non-deleted users only (see soft deletes, section 27.16)
CREATE UNIQUE INDEX users_email_active_unique
  ON users (lower(email))
  WHERE deleted_at IS NULL;
```

### CHECK

A boolean condition every row must satisfy. It can use several columns of the same row.

```sql
units_needed int NOT NULL CHECK (units_needed BETWEEN 1 AND 20),
blood_group  text NOT NULL CHECK (blood_group IN ('A+','A-','B+','B-','AB+','AB-','O+','O-')),
CONSTRAINT needed_by_after_created CHECK (needed_by > created_at),
CONSTRAINT phone_e164 CHECK (phone ~ '^\+[1-9][0-9]{7,14}$')    -- regular expression match
```

A `CHECK` passes when the condition is true **or NULL**. `CHECK (units > 0)` allows NULL units; add `NOT NULL` too if the value is required.

### DEFAULT

The value used when an insert does not provide one.

```sql
status     request_status NOT NULL DEFAULT 'open',
created_at timestamptz    NOT NULL DEFAULT now(),
id         uuid           PRIMARY KEY DEFAULT gen_random_uuid(),
is_available boolean      NOT NULL DEFAULT true
```

> **Difference:** **DEFAULT vs NOT NULL.** `DEFAULT` fills in a value when you *leave the column out* of an insert. `NOT NULL` *refuses* NULL. They are independent: a column with `DEFAULT now()` but no `NOT NULL` still accepts an explicit `NULL`. For audit timestamps you want both.

### Foreign keys and referential actions

A foreign key also says what happens when the **parent** row is deleted or its key is updated. This is the `ON DELETE` (and `ON UPDATE`) action.

| Action | When the parent is deleted | Use for |
|---|---|---|
| `NO ACTION` (default) | Error if children exist (checked at the end of the statement) | The safe default |
| `RESTRICT` | Error if children exist (checked immediately) | Same as above, stricter timing |
| `CASCADE` | Children are deleted too | Children that are *part of* the parent and meaningless without it |
| `SET NULL` | The child's FK becomes NULL | Optional links: keep the child, forget the parent |
| `SET DEFAULT` | The child's FK becomes its default | Rare: reassign to a placeholder row |

```sql
CREATE TABLE donor_phones (
  donor_id bigint NOT NULL REFERENCES donors (id) ON DELETE CASCADE,
  -- deleting a donor deletes their phone numbers: they mean nothing alone
  phone text NOT NULL
);

CREATE TABLE blood_requests (
  id          bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  hospital_id bigint NOT NULL REFERENCES hospitals (id) ON DELETE RESTRICT,
  -- you cannot delete a hospital that still has requests: protects history
  assigned_donor_id bigint REFERENCES donors (id) ON DELETE SET NULL
  -- if the assigned donor leaves, the request survives without an assignee
);
```

```text
 DELETE FROM donors WHERE id = 1;

  ON DELETE CASCADE      ON DELETE SET NULL      ON DELETE RESTRICT
  ─────────────────      ──────────────────      ──────────────────
  donor 1   deleted      donor 1   deleted       ERROR: still
  phones    deleted      request.assigned        referenced
                         _donor_id = NULL        nothing changes
```

> **Warning:** `ON DELETE CASCADE` is powerful and dangerous. If `donations` cascades from `donors` and `notifications` cascades from `users`, one mistaken `DELETE FROM users WHERE ...` can silently wipe years of medical history across several tables. Use `CASCADE` only for true "parts" of a parent (phone numbers, join-table rows, a user's sessions). For historical records, use `RESTRICT` and soft deletes (section 27.16).

> **Common mistake:** Assuming PostgreSQL indexes foreign key columns automatically. It indexes the *referenced* primary key, but **not** the referencing column. Without an index on `donations.donor_id`, both "all donations by this donor" and every delete of a donor (which must check for children) scan the whole `donations` table. Add `CREATE INDEX ON donations (donor_id);` for every foreign key you query or delete through. Prisma does not add these for PostgreSQL either; use `@@index([donorId])`.

### Naming constraints

Give important constraints names. The name appears in error messages, which your API can turn into friendly responses.

```sql
ALTER TABLE users ADD CONSTRAINT users_phone_key UNIQUE (phone);
-- Error your NestJS app receives:
-- duplicate key value violates unique constraint "users_phone_key"
```

```typescript
// users.service.ts (with node-postgres): map a constraint name to a clear HTTP error
import { ConflictException } from '@nestjs/common';
import { DatabaseError } from 'pg';

export function mapDbError(err: unknown): never {
  if (err instanceof DatabaseError && err.code === '23505') {   // 23505 = unique_violation
    if (err.constraint === 'users_phone_key') {
      throw new ConflictException('This phone number is already registered');
    }
  }
  throw err;
}
```

Common PostgreSQL error codes you will meet: `23505` unique violation, `23503` foreign key violation, `23502` not-null violation, `23514` check violation. Prisma wraps them as `P2002`, `P2003` and so on (Chapter 31).

### Deferrable and exclusion constraints

Two advanced tools are worth knowing by name:

- **Deferrable constraints** (`DEFERRABLE INITIALLY DEFERRED`) are checked at `COMMIT` instead of after each statement. You need them when two rows must reference each other and you insert both in one transaction.
- **Exclusion constraints** generalise `UNIQUE` to "no two rows may *overlap*". The classic use is booking: no two donation appointments at the same chair may overlap in time. They use the `btree_gist` extension.

```sql
CREATE EXTENSION IF NOT EXISTS btree_gist;

CREATE TABLE chair_bookings (
  chair_id bigint NOT NULL,
  slot     tstzrange NOT NULL,          -- a time range: [start, end)
  EXCLUDE USING gist (chair_id WITH =, slot WITH &&)
  -- && means "overlaps": no two bookings for the same chair may overlap
);
```

> **Real-world example:** **BloodBridge**'s 90-day cooldown sounds like a constraint, but it cannot be a simple `CHECK`, because a `CHECK` only sees one row and the rule compares a new donation with the donor's previous ones. The design uses three layers. The NestJS service checks `last_donated_on` before creating a donation and returns a friendly message. A `CHECK` on `donors` guarantees `last_donated_on <= current_date`. Inside one transaction, the service locks the donor row (`SELECT ... FOR UPDATE`, Chapter 29) before checking and inserting, so two simultaneous requests cannot both pass the check.

> **Key idea:** Put every rule the database *can* enforce into the schema. Validation in the API gives good error messages; constraints guarantee correctness.

> **In one line:** Constraints are rules the database applies to every write from every client: NOT NULL, UNIQUE, CHECK, DEFAULT and foreign keys with deliberate ON DELETE actions.

## 27.12 Transactions and ACID

### What a transaction is

A **transaction** is a group of operations that the database treats as **one unit of work**: either all of them happen, or none of them do.

Recording a donation in BloodBridge takes several steps:

1. Insert a row into `donations`.
2. Add 1 to `blood_requests.units_fulfilled`.
3. Set `donors.last_donated_on` to today.
4. If the request now has enough units, set its status to `fulfilled`.

If the server crashes after step 2, the request shows a unit that no donation explains, and the donor can donate again tomorrow because step 3 never ran. A transaction prevents this.

```sql
BEGIN;                                             -- start the transaction

INSERT INTO donations (donor_id, request_id, units, status)
VALUES (1, 81, 1, 'completed');

UPDATE blood_requests
SET units_fulfilled = units_fulfilled + 1,
    status = CASE WHEN units_fulfilled + 1 >= units_needed THEN 'fulfilled' ELSE status END
WHERE id = 81;

UPDATE donors SET last_donated_on = current_date WHERE id = 1;

COMMIT;                                            -- make everything permanent
-- If anything fails, run ROLLBACK; and NONE of the changes remain.
```

> **The problem it solved:** Banks and airlines in the 1960s and 1970s lost money and double-booked seats when a crash or two simultaneous clerks left records half-updated. Jim Gray's work on transaction processing in the 1970s (for which he received the Turing Award in 1998) gave databases a rigorous way to make multi-step changes safe. Theo Härder and Andreas Reuter coined the acronym **ACID** in 1983 to name the four guarantees.

### The four ACID properties

| Letter | Property | Plain meaning | What would go wrong without it | How the DBMS provides it |
|---|---|---|---|---|
| **A** | Atomicity | All or nothing | Half a donation recorded | Undo on rollback, the write-ahead log |
| **C** | Consistency | Every transaction moves the database from one valid state to another, respecting all constraints | A donation pointing at a missing request | Constraints checked before commit |
| **I** | Isolation | Concurrent transactions do not see each other's half-finished work | Two donors both take the "last unit" | Locks and MVCC (Chapter 29) |
| **D** | Durability | Once committed, the change survives crashes and power cuts | "Donation saved" message, then the data is gone after a reboot | WAL flushed to disk before `COMMIT` returns |

> **Analogy:** A transaction is a bank transfer slip at the records office. The clerk will not debit one account without crediting the other (atomicity). The clerk will not accept a slip that leaves an account below its overdraft limit (consistency). While the clerk is working on your slip, other clerks cannot see the half-done state (isolation). Once you get a stamped receipt, a fire tonight will not undo it, because a copy is already in the fireproof safe (durability).

### Atomicity in more detail

Atomicity covers failures of every kind: a constraint violation in step 3, a network drop, a `kill -9` of the server, or your own code throwing an exception. In each case the database rolls back to the state before `BEGIN`.

In application code, you never write `BEGIN` and `COMMIT` by hand in many places. Your library does it, and rolls back automatically if your function throws.

```typescript
// donations.service.ts (Prisma interactive transaction, Chapter 31)
import { Injectable, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class DonationsService {
  constructor(private readonly prisma: PrismaService) {}

  async recordDonation(donorId: string, requestId: string) {
    return this.prisma.$transaction(async (tx) => {
      const request = await tx.bloodRequest.findUniqueOrThrow({ where: { id: requestId } });
      if (request.status !== 'OPEN') {
        throw new BadRequestException('Request is no longer open'); // → automatic ROLLBACK
      }

      const donation = await tx.donation.create({
        data: { donorId, requestId, units: 1, status: 'COMPLETED' },
      });

      const fulfilled = request.unitsFulfilled + 1;
      await tx.bloodRequest.update({
        where: { id: requestId },
        data: {
          unitsFulfilled: fulfilled,
          status: fulfilled >= request.unitsNeeded ? 'FULFILLED' : 'OPEN',
        },
      });

      await tx.donor.update({ where: { id: donorId }, data: { lastDonatedOn: new Date() } });
      return donation;                                               // → COMMIT
    });
  }
}
```

> **Note:** This code reads `unitsFulfilled` and then writes `fulfilled` computed in JavaScript. Under concurrency, two transactions can read the same old value and both write `+1` as the same number, losing an update. The fixes (an atomic `increment`, `SELECT ... FOR UPDATE` or a stricter isolation level) are covered in Chapter 29. The point here is atomicity: either all four writes happen or none do.

### Consistency in more detail

The "C" in ACID is the one the application shares responsibility for. The database guarantees that every **declared** rule (types, `NOT NULL`, `UNIQUE`, `CHECK`, foreign keys) holds at commit. It cannot guarantee rules it does not know about. If "a request's `units_fulfilled` equals the sum of its completed donations" is only in your head, a buggy transaction can break it while still committing successfully. This is another reason to put rules into constraints.

### Isolation in more detail

When many transactions run at once, the database could let them see each other's partial results. Isolation decides how much they are shielded. Full isolation (**serializable**) means the result is the same as if transactions ran one after another. Weaker levels allow some anomalies in exchange for speed.

| Anomaly | What happens |
|---|---|
| Dirty read | You read another transaction's change before it commits (and it may roll back) |
| Non-repeatable read | You read a row twice in one transaction and get different values |
| Phantom read | You run the same query twice and new rows have appeared |
| Lost update | Two transactions read, modify and write the same value; one change disappears |
| Write skew | Two transactions each check a condition, then both write, together breaking the rule |

PostgreSQL's default level is **Read Committed**: you never see uncommitted data, but each statement sees the latest committed data, so the other anomalies can occur. Chapter 29 explains **Repeatable Read** and **Serializable** and when to use each.

### Durability in more detail

`COMMIT` only returns after the change is recorded in the **write-ahead log (WAL)** on disk. If the server crashes a millisecond later, PostgreSQL replays the WAL on restart. Durability protects against crashes, not against disk failure or `DROP TABLE`. For those you need backups and replicas (Chapter 29).

> **Difference:** **Consistency in ACID vs consistency in CAP.** In ACID, *consistency* means the data obeys all its rules after each transaction. In CAP (next section), *consistency* means every reader sees the most recent write, no matter which server they ask. Same word, different ideas. Interviewers love this one.

> **Common mistake:** Making several related writes from your API without a transaction, one `await` after another. It works in every test, because tests rarely crash halfway. In production, a timeout or a deploy restart eventually leaves orphaned or half-updated rows. If two or more writes must succeed together, wrap them in a transaction.

> **Tip:** Keep transactions **short**. Do not call the OpenAI API, send an FCM notification or wait for user input inside a transaction. Locks are held until `COMMIT`, so a slow transaction blocks others. Do the database work, commit, then send notifications. (If the notification must be guaranteed, use the outbox pattern: insert a `notifications` row inside the transaction and let a worker send it.)

> **In one line:** A transaction makes several changes count as one, and ACID guarantees it is all-or-nothing, rule-abiding, shielded from concurrent work and permanent once committed.

> **From the past:** In March 2014 **Flexcoin**, a small Canadian bitcoin bank, shut down after an attacker emptied its online wallet. The attacker sent many transfer requests at almost the same moment. Each request checked the balance before any of the others had updated it, so the same coins could be moved again and again. This is a **race condition**: every request was valid on its own, but together they broke the rule that a balance cannot go below zero. Running the check and the update in one properly isolated transaction, or letting a `CHECK` constraint and a row lock do the work, would have stopped it. The lesson for you: any "read, check, then write" logic needs isolation, not just correct code.

## 27.13 The CAP theorem and BASE

So far we assumed one database server. Large systems copy data across several servers (**replicas**), often in different data centres, for speed and to survive failures. That brings a new, unavoidable trade-off.

> **The problem it solved:** As web companies spread data over many machines in the late 1990s, engineers kept arguing about why their distributed databases could not be fast, always available and perfectly consistent at once. Eric Brewer presented the CAP principle as a conjecture in 2000. Seth Gilbert and Nancy Lynch published a formal proof in 2002. It gave everyone a shared vocabulary for the trade-off.

### The three properties

- **Consistency (C):** every read receives the most recent write, or an error. All nodes agree, like one single copy.
- **Availability (A):** every request to a working node receives a (non-error) response, though it might not be the latest data.
- **Partition tolerance (P):** the system keeps working even when the network between nodes drops or delays messages.

The theorem says: **when a network partition happens, a distributed system must choose between consistency and availability.**

```text
         Karachi data centre              Lahore data centre
        ┌───────────────────┐            ┌───────────────────┐
        │  replica A        │   link     │  replica B        │
        │  units_left = 1   │◄──── X ───►│  units_left = 1   │
        └─────────▲─────────┘   broken   └─────────▲─────────┘
                  │                                │
        Donor 1 books the last unit       Donor 2 books the last unit

 Choose C (CP): refuse one or both bookings until the link returns.
                Correct, but some users see errors.
 Choose A (AP): accept both, reconcile later.
                Always responds, but now 2 donors for 1 unit.
```

Network partitions are not optional in the real world (cables are cut, cloud zones fail), so "P" is a given. The real choice is **CP or AP during a partition**. When there is no partition, a system can offer both C and A.

| Category | Behaviour during a partition | Examples (default configurations) |
|---|---|---|
| **CP** | Stays consistent, rejects some requests | A single PostgreSQL primary, etcd, ZooKeeper, MongoDB with majority writes |
| **AP** | Stays available, may return stale or conflicting data | Cassandra, DynamoDB (by default), CouchDB, DNS |

> **Note:** These labels describe typical configurations, not fixed facts. Many databases let you tune the trade-off per query. Cassandra and DynamoDB can require more replicas to agree (stronger consistency, less availability), and a PostgreSQL read replica can return slightly stale data.

### PACELC: the trade-off when nothing is broken

CAP only talks about partitions. Daniel Abadi's **PACELC** extension adds the everyday case: if there is a **P**artition, choose **A** or **C**; **E**lse (normal operation), choose **L**atency or **C**onsistency. Waiting for a replica in another city to confirm every write is consistent but slow. Replying immediately is fast but a replica may lag. This is the trade-off you actually feel most days.

### BASE and eventual consistency

ACID is the philosophy of strict, single-copy correctness. Many AP systems describe themselves with the deliberately contrasting acronym **BASE**:

- **B**asically **A**vailable: the system responds even when parts fail.
- **S**oft state: the data on a node may change without new input, as replicas sync up.
- **E**ventual consistency: if no new writes arrive, all replicas eventually hold the same value.

**Eventual consistency** is everywhere once you look. A like count on a social app that differs between two phones for a second. A DNS change that takes minutes to spread. A Redis cache that shows an old donor name until it expires. A search index that shows a new pharmacy a few seconds after it is added.

> **Difference:** **ACID vs BASE.** ACID systems guarantee each transaction is atomic, valid, isolated and durable, and readers see a single up-to-date truth; they favour correctness and may sacrifice availability or latency. BASE systems stay available and fast, accepting that replicas disagree for a while and converge later; the application must tolerate stale reads and resolve conflicts. Use ACID for money, stock, bookings and medical records. Use BASE for feeds, counters, analytics and caches.

> **Difference:** **Strong vs eventual consistency.** With **strong** consistency, a read after a write always returns that write. With **eventual** consistency, a read might return older data for a while. **Read-your-own-writes** is a useful middle ground: a user always sees their own changes, even if others see them slightly later. A common way to get it is to send a user's reads to the primary for a few seconds after they write.

> **Real-world example:** In **NOX**, the remote lock/unlock command and alert acknowledgements live in PostgreSQL on a single primary: they must be correct (CP). The live map's "last seen" positions come from Redis and Socket.IO events. If a supervisor's screen shows a truck's position from three seconds ago, nothing bad happens (AP, eventually consistent). Splitting the data by how much consistency it really needs lets each part use the right tool.

> **In one line:** In a distributed database, a network partition forces a choice between always-correct answers (CP) and always-available answers (AP); BASE systems choose availability and become consistent eventually.

> **From the past:** On 21 October 2018 **GitHub** was replacing failing network equipment when the link between its main US East Coast data center and a nearby network hub dropped for 43 seconds. During that gap its automatic failover tool promoted MySQL servers on the West Coast to be the new primaries. Some writes had reached the East Coast servers but had not yet been copied west, so the two sides now held different data. GitHub chose consistency over availability: it paused some features and ran in a degraded state for about a day while engineers restored and reconciled the data. This is CAP in real life, where a short partition forced a choice between serving possibly wrong data and serving less. The lesson for you: decide in advance which side your system takes when the network splits.

## 27.14 OLTP vs OLAP

Databases serve two very different kinds of work.

**OLTP (Online Transaction Processing)** is the everyday work of an application: register a donor, create a request, record a donation, look up a pharmacy. Many small, fast reads and writes, each touching a few rows, from many users at once.

**OLAP (Online Analytical Processing)** is analysis: "donations per city per month for the last three years", "which hospitals have the most unfulfilled O- requests on weekends". Few, large, read-only queries that scan millions of rows and aggregate them.

| | OLTP | OLAP |
|---|---|---|
| Purpose | Run the business | Understand the business |
| Users | The app's users, via the API | Analysts, managers, dashboards, data scientists |
| Typical query | `SELECT ... WHERE id = $1` | `SELECT city, month, count(*) ... GROUP BY ...` over years |
| Rows per query | A few | Millions |
| Writes | Constant small inserts and updates | Bulk loads, often nightly or streamed |
| Schema | Normalised (3NF) | Denormalised: star or snowflake schemas |
| Storage layout | **Row-oriented** (a whole row stored together) | **Column-oriented** (each column stored together) |
| Priority | Low latency, correctness, concurrency | Scan speed, compression |
| Examples | PostgreSQL, MySQL, SQL Server | BigQuery, Snowflake, Amazon Redshift, ClickHouse, DuckDB |

### Why column storage helps analytics

```text
 Row store (OLTP): each row's values are stored together on disk
   [1, Ayesha, O-, Lahore, 2026-01-05] [2, Bilal, B+, Karachi, ...] ...
   → great for "get donor 1": one read gets the whole row

 Column store (OLAP): each column's values are stored together
   id:     [1, 2, 3, 4, ...]
   group:  [O-, B+, AB+, O-, ...]      ← compresses very well
   city:   [Lahore, Karachi, Lahore, ...]
   → great for "count by city": read ONLY the city column
```

### Star schemas

Warehouses usually organise data as a **star schema**: a central **fact table** of events (one row per donation, with numeric measures such as `units`) surrounded by **dimension tables** describing the who, where and when (donor, hospital, date). Dimensions are deliberately denormalised (a date dimension has `year`, `month`, `weekday`, `is_ramadan` columns) so analysts can group by anything with simple joins.

```text
                    ┌───────────────┐
                    │  dim_date     │
                    │ date, month,  │
                    │ year, weekday │
                    └───────┬───────┘
 ┌───────────────┐  ┌───────┴───────┐  ┌────────────────┐
 │  dim_donor    │──│ fact_donation │──│  dim_hospital  │
 │ group, gender,│  │ donor_key     │  │ name, city,    │
 │ age_band      │  │ hospital_key  │  │ province       │
 └───────────────┘  │ date_key      │  └────────────────┘
                    │ units         │
                    └───────────────┘
```

Data moves from the OLTP database to the warehouse through an **ETL** (extract, transform, load) or **ELT** pipeline, or by streaming changes (**change data capture**).

> **Difference:** **OLTP vs OLAP.** OLTP databases run the app: many tiny, concurrent reads and writes on normalised, row-stored tables, where milliseconds and correctness matter. OLAP systems analyse history: few huge read-only queries on denormalised, column-stored data, where scanning billions of values quickly matters. Do not run heavy reports on the production OLTP primary; use a read replica or a warehouse.

> **Tip:** For a small startup, you do not need Snowflake on day one. Run analytics on a PostgreSQL **read replica** (Chapter 29) or use materialised views refreshed nightly. **DuckDB** is a free, embedded column store that can query PostgreSQL tables or exported Parquet files from your laptop, which is perfect for exploring BloodBridge data with Python.

> **In one line:** OLTP runs the application with many small transactions on normalised row stores; OLAP answers big analytical questions with scans over denormalised column stores.

> **Looking ahead:** The wall between OLTP and OLAP is getting thinner. Extensions that embed the DuckDB analytics engine inside PostgreSQL, columnar storage extensions, and cloud databases that copy operational data into a column store automatically are all becoming common. Expect small and medium teams to run more analytics close to their main database instead of building a separate warehouse on day one. Large companies will likely still use dedicated warehouses and data lakes. What to learn now: understand why row and column storage suit different queries, so you can judge which hybrid tool fits a workload.

## 27.15 Designing the BloodBridge schema step by step

Now we use everything so far to design a real schema from requirements. Work through it the way you would at a whiteboard, then in SQL.

### Step 1: the requirements

BloodBridge connects people who need blood with nearby eligible donors.

- People sign up with a phone number (email optional) and choose a role: **donor**, **requester** (a patient's family member), **hospital staff** or **admin**.
- Hospital staff belong to one hospital.
- A donor records their blood group, date of birth, weight and location, and can mark themselves unavailable.
- A requester or hospital staff member posts a **blood request**: patient name, blood group, units needed, urgency, the hospital, and the time it is needed by.
- The system finds **compatible** donors within **10 km** of the hospital who have not donated in the last **90 days**, and sends them a push **notification** through Firebase Cloud Messaging (FCM).
- A donor **pledges** to donate for a request; when they actually donate, the donation is marked **completed**. Pledges can be cancelled, or marked as a no-show.
- A donor can also donate as a walk-in, without a request.
- When enough units are completed, the request becomes **fulfilled**.
- Users get an in-app notification list with read/unread state.
- Nothing medical is ever truly deleted; accounts can be deactivated.

### Step 2: entities and relationships

Underline the nouns: user, role, hospital, donor, blood group, location, blood request, donation (pledge), notification, push token. Roles and blood groups are fixed lists (enums), and location is an attribute. Push tokens are a separate entity, because a user can have several phones.

| Relationship | Cardinality | Foreign key |
|---|---|---|
| Hospital has staff users | 1 : N (optional for users) | `users.hospital_id` (nullable) |
| User has a donor profile | 1 : 0..1 | `donors.user_id UNIQUE` |
| User creates requests | 1 : N | `blood_requests.requested_by` |
| Hospital receives requests | 1 : N | `blood_requests.hospital_id` |
| Donor makes donations | 1 : N | `donations.donor_id` |
| Request receives donations | 1 : N (optional for walk-ins) | `donations.request_id` (nullable) |
| Hospital where a donation happened | 1 : N | `donations.hospital_id` |
| User receives notifications | 1 : N | `notifications.user_id` |
| User has push tokens | 1 : N | `push_tokens.user_id` |
| Blood group can donate to blood group | M : N (reference data) | `blood_compatibility(donor_group, recipient_group)` |

Donations are effectively the many-to-many link between donors and requests, carrying their own data (units, status, dates).

### Step 3: decide the cross-cutting conventions

Decide these once, for every table, before writing any table:

| Convention | Decision | Reason |
|---|---|---|
| Table names | Plural, `snake_case` (`blood_requests`) | Common PostgreSQL style; Prisma maps them to `BloodRequest` with `@@map` |
| Column names | `snake_case` (`blood_group`) | Unquoted identifiers in PostgreSQL are folded to lowercase |
| Primary keys | `id uuid DEFAULT gen_random_uuid()`; `bigint` identity for high-volume notifications | IDs appear in the Flutter app and URLs |
| Foreign keys | `<singular>_id`, always indexed | Section 27.11 |
| Times | `timestamptz`; calendar days as `date` | Section 27.10 |
| Audit columns | `created_at`, `updated_at` on every table | Section 27.16 |
| Deletes | Soft delete with `deleted_at` on users and donors; `RESTRICT` on history | Medical history must survive |
| Fixed lists | PostgreSQL enums | Match TypeScript and Dart enums |

> **Common mistake:** Mixing naming styles: `userId` in one table, `user_id` in another, `UserID` in a third. In PostgreSQL, a camelCase name must be written in double quotes forever (`"userId"`), and forgetting the quotes gives "column userid does not exist". Pick `snake_case` in the database and let Prisma's `@map` translate to camelCase in TypeScript.

### Step 4: enums and extensions

```sql
-- 001_extensions_and_types.sql
CREATE EXTENSION IF NOT EXISTS postgis;     -- geography type and distance functions
-- gen_random_uuid() is built in (PostgreSQL 13+); no extension needed

CREATE TYPE user_role       AS ENUM ('donor', 'requester', 'hospital_staff', 'admin');
CREATE TYPE blood_group     AS ENUM ('A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-');
CREATE TYPE urgency_level   AS ENUM ('normal', 'urgent', 'critical');
CREATE TYPE request_status  AS ENUM ('open', 'fulfilled', 'cancelled', 'expired');
CREATE TYPE donation_status AS ENUM ('pledged', 'completed', 'cancelled', 'no_show');
CREATE TYPE notification_type AS ENUM (
  'request_nearby', 'pledge_received', 'donation_confirmed', 'cooldown_over', 'system'
);
```

### Step 5: hospitals and users

`hospitals` comes first, because `users` refers to it.

```sql
-- 002_hospitals_users.sql
CREATE TABLE hospitals (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name        text NOT NULL CHECK (char_length(name) BETWEEN 2 AND 150),
  city        text NOT NULL,
  address     text NOT NULL,
  phone       text,
  location    geography(Point, 4326) NOT NULL,      -- used for the 10 km search
  created_at  timestamptz NOT NULL DEFAULT now(),
  updated_at  timestamptz NOT NULL DEFAULT now(),
  UNIQUE (name, city)                               -- natural key, kept unique
);

CREATE TABLE users (
  id                uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  full_name         text NOT NULL CHECK (char_length(full_name) BETWEEN 2 AND 100),
  phone             text NOT NULL CHECK (phone ~ '^\+[1-9][0-9]{7,14}$'), -- E.164
  email             text CHECK (email = lower(email)),       -- optional, stored lowercase
  password_hash     text NOT NULL,                           -- never the password itself
  role              user_role NOT NULL DEFAULT 'donor',
  hospital_id       uuid REFERENCES hospitals (id) ON DELETE RESTRICT,
  city              text,
  phone_verified_at timestamptz,
  created_at        timestamptz NOT NULL DEFAULT now(),
  updated_at        timestamptz NOT NULL DEFAULT now(),
  deleted_at        timestamptz,                             -- soft delete
  -- hospital staff MUST belong to a hospital; others must NOT
  CONSTRAINT users_staff_has_hospital
    CHECK ((role = 'hospital_staff') = (hospital_id IS NOT NULL))
);

-- Unique among ACTIVE users only, so a deleted account frees its phone/email
CREATE UNIQUE INDEX users_phone_active_key ON users (phone) WHERE deleted_at IS NULL;
CREATE UNIQUE INDEX users_email_active_key ON users (email) WHERE deleted_at IS NULL;
CREATE INDEX users_hospital_id_idx ON users (hospital_id);
```

Points worth noticing:

- `users_staff_has_hospital` compares two booleans. It is true only when "is staff" and "has a hospital" are both true or both false, so it enforces the rule in both directions with one line.
- `email` is nullable (optional) but, when present, must be lowercase and unique among active users.
- We store `password_hash` from Argon2 or bcrypt (Chapter 24), never the password.

### Step 6: donors

```sql
-- 003_donors.sql
CREATE TABLE donors (
  id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id         uuid NOT NULL UNIQUE                -- UNIQUE: one profile per user (1:1)
                  REFERENCES users (id) ON DELETE RESTRICT,
  blood_group     blood_group NOT NULL,
  date_of_birth   date NOT NULL,
  weight_kg       numeric(5, 1) NOT NULL CHECK (weight_kg BETWEEN 30 AND 250),
  location        geography(Point, 4326) NOT NULL,
  is_available    boolean NOT NULL DEFAULT true,       -- donor can pause requests
  last_donated_on date,                                 -- NULL = never donated
  created_at      timestamptz NOT NULL DEFAULT now(),
  updated_at      timestamptz NOT NULL DEFAULT now(),
  deleted_at      timestamptz,
  CONSTRAINT donors_dob_before_last_donation
    CHECK (last_donated_on IS NULL OR last_donated_on > date_of_birth)
);

-- Spatial index: makes "within 10 km" fast instead of scanning every donor
CREATE INDEX donors_location_gix ON donors USING gist (location);
-- Most searches filter by group; a partial index skips unavailable/deleted donors
CREATE INDEX donors_group_active_idx ON donors (blood_group)
  WHERE is_available AND deleted_at IS NULL;
```

> **Note:** `last_donated_on` is a small, deliberate denormalisation. It could be calculated as `max(donated_at)` over completed donations, but the matching query runs for every new request across thousands of donors, so we keep it as a column and update it in the same transaction that completes a donation (section 27.12).

Age eligibility (for example, 18 to 60) depends on today's date, so it is checked in the service and in the matching query, not in a `CHECK`.

### Step 7: blood compatibility (reference data)

Which donor groups can give red cells to which patients is fixed medical knowledge. Storing it as a table turns a big `CASE` expression in code into a simple join.

```sql
-- 004_blood_compatibility.sql
CREATE TABLE blood_compatibility (
  donor_group     blood_group NOT NULL,
  recipient_group blood_group NOT NULL,
  PRIMARY KEY (donor_group, recipient_group)
);

INSERT INTO blood_compatibility (donor_group, recipient_group) VALUES
  ('O-', 'O-'), ('O-', 'O+'), ('O-', 'A-'), ('O-', 'A+'),
  ('O-', 'B-'), ('O-', 'B+'), ('O-', 'AB-'), ('O-', 'AB+'),
  ('O+', 'O+'), ('O+', 'A+'), ('O+', 'B+'), ('O+', 'AB+'),
  ('A-', 'A-'), ('A-', 'A+'), ('A-', 'AB-'), ('A-', 'AB+'),
  ('A+', 'A+'), ('A+', 'AB+'),
  ('B-', 'B-'), ('B-', 'B+'), ('B-', 'AB-'), ('B-', 'AB+'),
  ('B+', 'B+'), ('B+', 'AB+'),
  ('AB-', 'AB-'), ('AB-', 'AB+'),
  ('AB+', 'AB+');
```

> **Tip:** Reference data like this belongs in a migration or seed script under version control, not typed into a production database by hand. Then every environment (dev, test, staging, production) has exactly the same rules.

### Step 8: blood requests

```sql
-- 005_blood_requests.sql
CREATE TABLE blood_requests (
  id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  requested_by    uuid NOT NULL REFERENCES users (id) ON DELETE RESTRICT,
  hospital_id     uuid NOT NULL REFERENCES hospitals (id) ON DELETE RESTRICT,
  patient_name    text NOT NULL,
  blood_group     blood_group NOT NULL,
  units_needed    int NOT NULL CHECK (units_needed BETWEEN 1 AND 20),
  units_fulfilled int NOT NULL DEFAULT 0 CHECK (units_fulfilled >= 0),
  urgency         urgency_level NOT NULL DEFAULT 'normal',
  status          request_status NOT NULL DEFAULT 'open',
  needed_by       timestamptz NOT NULL,
  notes           text CHECK (char_length(notes) <= 1000),
  created_at      timestamptz NOT NULL DEFAULT now(),
  updated_at      timestamptz NOT NULL DEFAULT now(),
  closed_at       timestamptz,
  CONSTRAINT requests_fulfilled_le_needed CHECK (units_fulfilled <= units_needed),
  CONSTRAINT requests_needed_by_future    CHECK (needed_by > created_at),
  -- an open request has no closed_at; any other status must have one
  CONSTRAINT requests_closed_at_matches_status
    CHECK ((status = 'open') = (closed_at IS NULL))
);

CREATE INDEX blood_requests_requested_by_idx ON blood_requests (requested_by);
CREATE INDEX blood_requests_hospital_id_idx  ON blood_requests (hospital_id);
-- The home screen lists open requests by urgency and deadline
CREATE INDEX blood_requests_open_idx ON blood_requests (urgency, needed_by)
  WHERE status = 'open';
```

### Step 9: donations

```sql
-- 006_donations.sql
CREATE TABLE donations (
  id           uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  donor_id     uuid NOT NULL REFERENCES donors (id) ON DELETE RESTRICT,
  request_id   uuid REFERENCES blood_requests (id) ON DELETE SET NULL, -- NULL = walk-in
  hospital_id  uuid NOT NULL REFERENCES hospitals (id) ON DELETE RESTRICT,
  units        int NOT NULL DEFAULT 1 CHECK (units BETWEEN 1 AND 2),
  status       donation_status NOT NULL DEFAULT 'pledged',
  pledged_at   timestamptz NOT NULL DEFAULT now(),
  donated_at   timestamptz,
  created_at   timestamptz NOT NULL DEFAULT now(),
  updated_at   timestamptz NOT NULL DEFAULT now(),
  -- a completed donation must have a donation time; others must not
  CONSTRAINT donations_completed_has_time
    CHECK ((status = 'completed') = (donated_at IS NOT NULL))
);

CREATE INDEX donations_donor_id_idx    ON donations (donor_id, donated_at DESC);
CREATE INDEX donations_request_id_idx  ON donations (request_id);
CREATE INDEX donations_hospital_id_idx ON donations (hospital_id);

-- A donor can have only one live pledge per request (cancelled ones do not count)
CREATE UNIQUE INDEX donations_one_live_pledge
  ON donations (donor_id, request_id)
  WHERE status IN ('pledged', 'completed');
```

Why `request_id ... ON DELETE SET NULL` when requests are never deleted? Defence in depth. If an admin ever removes a spam request, the real donations made by donors stay in their history as walk-ins instead of blocking the delete or disappearing.

### Step 10: notifications and push tokens

```sql
-- 007_notifications.sql
CREATE TABLE notifications (
  id          bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY, -- high volume, internal
  user_id     uuid NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  request_id  uuid REFERENCES blood_requests (id) ON DELETE SET NULL,
  type        notification_type NOT NULL,
  title       text NOT NULL,
  body        text NOT NULL,
  data        jsonb NOT NULL DEFAULT '{}',   -- extra payload for the Flutter app
  sent_at     timestamptz,                   -- when FCM accepted it (NULL = not sent yet)
  read_at     timestamptz,                   -- NULL = unread
  created_at  timestamptz NOT NULL DEFAULT now()
);

-- "My notifications, newest first" and "unread count"
CREATE INDEX notifications_user_created_idx ON notifications (user_id, created_at DESC);
CREATE INDEX notifications_unread_idx ON notifications (user_id) WHERE read_at IS NULL;
-- The sender worker picks up unsent notifications
CREATE INDEX notifications_unsent_idx ON notifications (created_at) WHERE sent_at IS NULL;

CREATE TABLE push_tokens (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id     uuid NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  token       text NOT NULL UNIQUE,          -- the FCM registration token
  platform    text NOT NULL CHECK (platform IN ('android', 'ios', 'web')),
  last_seen_at timestamptz NOT NULL DEFAULT now(),
  created_at  timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX push_tokens_user_id_idx ON push_tokens (user_id);
```

Notifications and push tokens use `ON DELETE CASCADE` from users: they are worthless without the user. Users are soft-deleted anyway, so the cascade only runs if an admin hard-deletes an account, for example to honour a data deletion request.

The `notifications` table is also an **outbox**: the API inserts rows inside the same transaction that creates the request, and a separate worker sends them through FCM and sets `sent_at`. If FCM is down, nothing is lost.

### Step 11: the matching query

The schema must make the most important question easy. Here it is: "eligible donors for this request".

```sql
-- Eligible donors for request $1, nearest first
SELECT d.id AS donor_id,
       u.full_name,
       d.blood_group,
       round(ST_Distance(d.location, h.location)) AS distance_m
FROM blood_requests r
JOIN hospitals h            ON h.id = r.hospital_id
JOIN blood_compatibility bc ON bc.recipient_group = r.blood_group
JOIN donors d               ON d.blood_group = bc.donor_group
JOIN users u                ON u.id = d.user_id
WHERE r.id = $1
  AND d.is_available
  AND d.deleted_at IS NULL
  AND u.deleted_at IS NULL
  AND (d.last_donated_on IS NULL OR d.last_donated_on <= current_date - 90)  -- cooldown
  AND d.date_of_birth BETWEEN current_date - interval '60 years'
                          AND current_date - interval '18 years'           -- age 18–60
  AND ST_DWithin(d.location, h.location, 10000)                            -- 10 km
  AND d.user_id <> r.requested_by
ORDER BY distance_m
LIMIT 200;
```

`ST_DWithin` uses the GiST index on `donors.location`, so the database only looks at donors near the hospital instead of every donor in the country. Chapter 28 explains each part of this query, and Chapter 29 shows how to check its plan with `EXPLAIN ANALYZE`.

> **Key idea:** A schema is finished when its most important queries are simple and fast. If the matching query had needed string parsing, JSON digging or code-side filtering, the design would be wrong.

### Step 12: the same schema in Prisma

In the NestJS API you manage the schema with Prisma (Chapter 31). The models map to the tables above. Here are the core ones; the connection settings and generator are explained in Chapter 31.

```text
// prisma/schema.prisma (core BloodBridge models)
datasource db {
  provider = "postgresql"
  // The connection URL is configured in prisma.config.ts in current Prisma
  // versions (older versions used url = env("DATABASE_URL") here). See Ch. 31.
}

enum BloodGroup {
  A_POS  @map("A+")
  A_NEG  @map("A-")
  B_POS  @map("B+")
  B_NEG  @map("B-")
  AB_POS @map("AB+")
  AB_NEG @map("AB-")
  O_POS  @map("O+")
  O_NEG  @map("O-")

  @@map("blood_group")
}

enum RequestStatus {
  OPEN      @map("open")
  FULFILLED @map("fulfilled")
  CANCELLED @map("cancelled")
  EXPIRED   @map("expired")

  @@map("request_status")
}

model User {
  id          String    @id @default(dbgenerated("gen_random_uuid()")) @db.Uuid
  fullName    String    @map("full_name")
  phone       String
  email       String?
  role        UserRole  @default(DONOR)
  hospitalId  String?   @map("hospital_id") @db.Uuid
  hospital    Hospital? @relation(fields: [hospitalId], references: [id],
                                  onDelete: Restrict)
  donor       Donor?                       // 1:1 back-relation
  requests    BloodRequest[]               // 1:N back-relation
  createdAt   DateTime  @default(now()) @map("created_at") @db.Timestamptz
  updatedAt   DateTime  @updatedAt @map("updated_at") @db.Timestamptz
  deletedAt   DateTime? @map("deleted_at") @db.Timestamptz

  @@index([hospitalId])
  @@map("users")
}

model Donor {
  id            String     @id @db.Uuid
                           @default(dbgenerated("gen_random_uuid()"))
  userId        String     @unique @map("user_id") @db.Uuid   // @unique → 1:1
  user          User       @relation(fields: [userId], references: [id],
                                     onDelete: Restrict)
  bloodGroup    BloodGroup @map("blood_group")
  dateOfBirth   DateTime   @map("date_of_birth") @db.Date
  weightKg      Decimal    @map("weight_kg") @db.Decimal(5, 1)
  location      Unsupported("geography(Point, 4326)")
  isAvailable   Boolean    @default(true) @map("is_available")
  lastDonatedOn DateTime?  @map("last_donated_on") @db.Date
  donations     Donation[]
  createdAt     DateTime   @default(now()) @map("created_at") @db.Timestamptz
  updatedAt     DateTime   @updatedAt @map("updated_at") @db.Timestamptz
  deletedAt     DateTime?  @map("deleted_at") @db.Timestamptz

  @@map("donors")
}

model Donation {
  id         String         @id @db.Uuid
                            @default(dbgenerated("gen_random_uuid()"))
  donorId    String         @map("donor_id") @db.Uuid
  donor      Donor          @relation(fields: [donorId], references: [id],
                                      onDelete: Restrict)
  requestId  String?        @map("request_id") @db.Uuid
  request    BloodRequest?  @relation(fields: [requestId], references: [id],
                                      onDelete: SetNull)
  units      Int            @default(1)
  status     DonationStatus @default(PLEDGED)
  donatedAt  DateTime?      @map("donated_at") @db.Timestamptz

  @@index([donorId, donatedAt(sort: Desc)])
  @@index([requestId])
  @@map("donations")
}
```

What Prisma's schema language cannot express (CHECK constraints, partial unique indexes, the GiST index on a `Unsupported` column, PostGIS) you add by editing the generated migration SQL file before applying it, a normal and supported workflow covered in Chapter 31. The `UserRole`, `DonationStatus` and remaining models follow the same pattern.

> **Difference:** **`@default(uuid())` vs `@default(dbgenerated("gen_random_uuid()"))`.** With `uuid()`, Prisma Client generates the ID in Node.js before the insert, so rows inserted by raw SQL, a Python worker or `psql` get no default. With `dbgenerated(...)`, PostgreSQL generates it, so every client gets an ID. Prefer the database default when other programs also write to the table.

> **Real-world example:** The **BloodBridge** Flutter app never sees these tables directly. It calls `POST /requests` on the NestJS API. The service validates the DTO, then in one transaction inserts the `blood_requests` row, runs the matching query, and inserts one `notifications` row per eligible donor. After commit, a worker reads unsent notifications, looks up each user's `push_tokens`, sends them through FCM and sets `sent_at`. Every rule the app depends on, from "one live pledge per request" to "units fulfilled never exceeds units needed", is guaranteed by the schema, not by trusting the code.

> **In one line:** Design from requirements to entities, relationships and conventions, then encode every rule you can as types, keys, constraints and indexes, and prove the design with its most important query.

## 27.16 Soft deletes and audit columns

### Hard delete vs soft delete

A **hard delete** removes the row with `DELETE`. It is gone (except from backups). A **soft delete** keeps the row and marks it as deleted, usually by setting a `deleted_at` timestamp. Every normal query then ignores rows where `deleted_at IS NOT NULL`.

```sql
-- Soft delete: mark, do not remove
UPDATE users SET deleted_at = now() WHERE id = $1;

-- Restore (undo) is trivial
UPDATE users SET deleted_at = NULL WHERE id = $1;

-- Every "normal" query must filter
SELECT * FROM users WHERE deleted_at IS NULL AND phone = $1;
```

Why soft delete?

- **Undo.** A user deletes their account by mistake, or an admin removes the wrong hospital.
- **History and legal records.** Donations reference donors. Deleting a donor would either fail (`RESTRICT`) or destroy medical history (`CASCADE`).
- **Auditing and disputes.** "Who posted this fake request?" needs the row that posted it.

The costs are real:

- **Every query must remember the filter.** One forgotten `deleted_at IS NULL` shows deleted users in search results.
- **Uniqueness gets harder.** A deleted user still "owns" their phone number under a plain `UNIQUE`. Use partial unique indexes (`WHERE deleted_at IS NULL`), as in the BloodBridge schema.
- **Foreign keys do not know about soft deletes.** A request can still point at a soft-deleted user. That is usually what you want for history, but your API must decide how to display it ("Deleted user").
- **Tables grow forever**, and privacy laws may require real deletion.

### Making soft deletes safer

```sql
-- 1. A view that hides deleted rows: point most read queries at it
CREATE VIEW active_donors AS
SELECT * FROM donors WHERE deleted_at IS NULL;

-- 2. Partial indexes so filtered queries stay fast and small
CREATE INDEX donors_active_user_idx ON donors (user_id) WHERE deleted_at IS NULL;
```

In NestJS with Prisma, centralise the filter instead of repeating it: put it in one repository method, or use a Prisma Client extension that adds `deletedAt: null` to reads on soft-deletable models (Chapter 31).

> **Difference:** **Soft delete vs archive table vs anonymise.** A **soft delete** keeps the row in place with a `deleted_at` mark; it is easy to undo but every query must filter. An **archive table** (`users_archive`) moves deleted rows out so live tables stay clean; restoring takes more work. **Anonymising** keeps the row for history but overwrites personal fields (`full_name = 'Deleted user'`, `phone = NULL`), which satisfies "delete my data" requests while keeping donation statistics correct. Mature systems often combine them: soft delete first, anonymise after 30 days.

> **Warning:** Soft delete is not the same as deleting personal data. If a donor asks you to delete their account, data-protection laws (such as the EU's GDPR) and app-store account-deletion policies may require you to really remove or anonymise their name, phone, location and date of birth. Keep the `donations` row (with no personal data) for statistics, and remove the identity.

> **Common mistake:** Adding `deleted_at` to every table "just in case". Join-table rows, sessions, push tokens and notifications rarely need undo; soft-deleting them only adds filters and bloat. Use soft deletes for important business entities with history (users, donors, hospitals, requests) and hard deletes for the rest.

### Audit columns

**Audit columns** record when, and sometimes by whom, a row changed. The common set:

| Column | Type | Meaning | Set by |
|---|---|---|---|
| `created_at` | `timestamptz NOT NULL DEFAULT now()` | When the row was inserted | Database default |
| `updated_at` | `timestamptz NOT NULL DEFAULT now()` | Last change | Trigger, or Prisma `@updatedAt` |
| `deleted_at` | `timestamptz` (nullable) | Soft-delete time | Application |
| `created_by` | `uuid REFERENCES users (id)` | Who created it | Application |
| `updated_by` | `uuid REFERENCES users (id)` | Who last changed it | Application |

`DEFAULT now()` only works on insert. To keep `updated_at` correct even for raw SQL updates, use a trigger:

```sql
-- One function, reused by every table
CREATE OR REPLACE FUNCTION set_updated_at() RETURNS trigger AS $$
BEGIN
  NEW.updated_at := now();     -- overwrite whatever the UPDATE set
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER donors_set_updated_at
  BEFORE UPDATE ON donors
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();
```

> **Difference:** **Prisma `@updatedAt` vs a database trigger.** `@updatedAt` is set by Prisma Client in Node.js on every update it performs; updates from `psql`, a Python worker or raw SQL do not touch it. A trigger runs inside PostgreSQL for every update from every client. Use `@updatedAt` for convenience; add the trigger when other programs write to the table.

### An audit log table

Audit columns tell you *the last* change. For sensitive tables (blood requests, NOX remote lock commands), you often need *every* change: who changed what, from which value to which. A common pattern is one generic audit table filled by a trigger.

```sql
CREATE TABLE audit_log (
  id          bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  table_name  text NOT NULL,
  row_id      uuid NOT NULL,
  action      text NOT NULL CHECK (action IN ('INSERT', 'UPDATE', 'DELETE')),
  changed_by  uuid,                         -- app user, passed in by the API
  old_data    jsonb,
  new_data    jsonb,
  changed_at  timestamptz NOT NULL DEFAULT now()
);

CREATE OR REPLACE FUNCTION audit_row() RETURNS trigger AS $$
BEGIN
  INSERT INTO audit_log (table_name, row_id, action, changed_by, old_data, new_data)
  VALUES (
    TG_TABLE_NAME,
    COALESCE(NEW.id, OLD.id),
    TG_OP,                                                   -- INSERT/UPDATE/DELETE
    nullif(current_setting('app.user_id', true), '')::uuid,  -- set by the API
    CASE WHEN TG_OP <> 'INSERT' THEN to_jsonb(OLD) END,
    CASE WHEN TG_OP <> 'DELETE' THEN to_jsonb(NEW) END
  );
  RETURN COALESCE(NEW, OLD);
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER blood_requests_audit
  AFTER INSERT OR UPDATE OR DELETE ON blood_requests
  FOR EACH ROW EXECUTE FUNCTION audit_row();
```

The API tells the database who the current user is at the start of each transaction with `SELECT set_config('app.user_id', $1, true)`; the `true` makes the setting last only until the end of the transaction.

> **Tip:** An audit log is **append-only**. Grant your application role `INSERT` and `SELECT` on `audit_log`, but not `UPDATE` or `DELETE` (Chapter 29), so even a compromised API cannot erase its tracks.

> **In one line:** Soft deletes keep important rows recoverable by marking them with `deleted_at`; audit columns and an audit log record when, and by whom, data changed.

> **Looking ahead:** Privacy laws such as the EU's GDPR already give people a right to have their personal data erased, and similar laws keep appearing in more countries. A soft delete keeps the data, so on its own it may not satisfy an erasure request. Expect more apps to need a two-stage design: a soft delete for safety, then a scheduled job that truly deletes or anonymises personal fields after a set period. Expect audit logs to need the same care, because they often copy personal data. What to learn now: know which columns in your schema hold personal data, and design deletion and retention rules together with the tables.

## 27.17 Multi-tenancy basics

A **tenant** is a customer organisation that uses your software and must see only its own data. **Multi-tenancy** means one deployment of your app serves many tenants. NOX is a natural example: each transport company, school or security firm is a tenant with its own devices, users and alerts. If Company A can ever see Company B's vehicle locations, that is a serious security incident.

There are three main designs.

```text
 1. Shared tables, tenant_id column     2. Schema per tenant
 ┌──────────────────────────────┐       ┌──────────────────────────┐
 │ devices                      │       │ schema tenant_acme       │
 │ org_id │ id │ name           │       │   devices, users, alerts │
 │ acme   │ 1  │ Truck 12       │       ├──────────────────────────┤
 │ zeta   │ 2  │ Bus 4          │       │ schema tenant_zeta       │
 │ acme   │ 3  │ Van 7          │       │   devices, users, alerts │
 └──────────────────────────────┘       └──────────────────────────┘

 3. Database per tenant
 ┌───────────────┐ ┌───────────────┐ ┌───────────────┐
 │ db: nox_acme  │ │ db: nox_zeta  │ │ db: nox_...   │
 └───────────────┘ └───────────────┘ └───────────────┘
```

| | Shared tables + `tenant_id` | Schema per tenant | Database per tenant |
|---|---|---|---|
| Isolation | Logical (your queries + RLS) | Stronger | Strongest |
| Cost per tenant | Lowest | Medium | Highest |
| Migrations | Run once | Run once per schema | Run once per database |
| Cross-tenant reports | Easy | Harder | Hard |
| Number of tenants | Thousands to millions | Hundreds | Tens to hundreds |
| Per-tenant backup/restore | Hard | Medium | Easy |
| Typical use | Most SaaS products | Moderate B2B | Large, regulated enterprise customers |

> **Tip:** Start with shared tables and a `tenant_id` (here `organisation_id`) on every tenant-owned table. It is the simplest to build and migrate. Move a very large or demanding customer to its own database later if they need it.

### Shared tables done properly

Every tenant-owned table gets the tenant column, every query filters by it, and indexes start with it:

```sql
CREATE TABLE organisations (
  id   uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL
);

CREATE TABLE devices (
  id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organisation_id uuid NOT NULL REFERENCES organisations (id),
  name            text NOT NULL,
  imei            text NOT NULL,
  UNIQUE (organisation_id, imei),      -- unique WITHIN a tenant
  UNIQUE (organisation_id, id)         -- lets other tables reference (org, device)
);

CREATE TABLE alerts (
  id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organisation_id uuid NOT NULL,
  device_id       uuid NOT NULL,
  message         text NOT NULL,
  created_at      timestamptz NOT NULL DEFAULT now(),
  -- composite FK: an alert can only point at a device in the SAME organisation
  FOREIGN KEY (organisation_id, device_id) REFERENCES devices (organisation_id, id)
);
CREATE INDEX alerts_org_created_idx ON alerts (organisation_id, created_at DESC);
```

The composite foreign key is a quiet but powerful trick: even a buggy API cannot create an alert for Company A that points at Company B's device.

### Row-Level Security (RLS)

Filtering by `organisation_id` in every query works until someone forgets one. PostgreSQL's **Row-Level Security** adds a filter inside the database itself, applied to every query on the table.

```sql
ALTER TABLE devices ENABLE ROW LEVEL SECURITY;

-- Rows are visible only when they belong to the tenant set for this transaction
CREATE POLICY tenant_isolation ON devices
  USING (organisation_id = current_setting('app.org_id')::uuid);

-- In the API, at the start of each request's transaction:
--   SELECT set_config('app.org_id', '<org uuid from the JWT>', true);
SELECT * FROM devices;          -- returns only that organisation's devices
```

> **Warning:** RLS does not apply to the table's owner or to superusers by default, and many tutorials connect as exactly those roles. Run your API as a separate, non-owner role (or use `ALTER TABLE ... FORCE ROW LEVEL SECURITY`), and test that a query without `app.org_id` set returns nothing or fails. Chapter 29 covers roles and privileges.

> **Common mistake:** Taking the tenant ID from the request body or a query parameter (`?orgId=...`). An attacker simply changes it. The tenant must come from the authenticated identity, such as a claim inside the verified JWT (Chapter 24), never from input the client controls.

> **Real-world example:** In **NOX**, each supervisor's JWT carries their `organisationId`. A NestJS interceptor opens a transaction per request, calls `set_config('app.org_id', ...)`, and RLS policies on `devices`, `alerts`, `gps_points` and `commands` do the rest. Socket.IO rooms are named by organisation (`org:<id>`), so live GPS events never reach another tenant's dashboard either. The database and the real-time layer enforce the same boundary.

> **In one line:** Multi-tenancy serves many customer organisations from one system; the common design is a tenant ID on every row, enforced with composite foreign keys and Row-Level Security.

> **Looking ahead:** Serverless PostgreSQL and SQLite platforms now make it cheap to create a small database in seconds, and some of them present one database per customer as a normal pattern. Expect more SaaS products to mix models: shared tables with a tenant ID for most customers, and a separate database for large or regulated ones. Row-Level Security is also likely to become more common as platforms such as Supabase put it in front of beginners. What to learn now: master the shared-table design with tenant IDs and RLS, because it remains the default, and learn what you give up when you split tenants into separate databases.

## 27.18 Putting it all together: running the BloodBridge schema

Let us turn the design into a working database you can poke at, prove that the constraints really protect the data, and run the matching query.

### Project layout

Before Prisma takes over migrations (Chapter 31), keep the hand-written SQL in numbered files so they always run in the same order.

```text
bloodbridge-api/
├── docker-compose.yml        ← PostgreSQL + PostGIS for local development
├── .env                      ← DATABASE_URL (never committed)
├── db/
│   ├── migrations/
│   │   ├── 001_extensions_and_types.sql
│   │   ├── 002_hospitals_users.sql
│   │   ├── 003_donors.sql
│   │   ├── 004_blood_compatibility.sql
│   │   ├── 005_blood_requests.sql
│   │   ├── 006_donations.sql
│   │   ├── 007_notifications.sql
│   │   └── 008_triggers.sql  ← set_updated_at() on every table
│   └── seed.sql              ← sample hospitals, users and donors
└── src/                      ← the NestJS app (Chapters 23 and 24)
```

### Start PostgreSQL with PostGIS

```yaml
# docker-compose.yml
services:
  db:
    image: postgis/postgis:17-3.5     # PostgreSQL 17 with PostGIS 3.5 preinstalled
    environment:
      POSTGRES_USER: bloodbridge
      POSTGRES_PASSWORD: dev_only_password   # local only; real secrets go in env vars
      POSTGRES_DB: bloodbridge_dev
    ports:
      - "5432:5432"
    volumes:
      - pgdata:/var/lib/postgresql/data      # keep data between restarts
volumes:
  pgdata:
```

```ini
# .env
DATABASE_URL=postgresql://bloodbridge:dev_only_password@localhost:5432/bloodbridge_dev
```

```bash
docker compose up -d                          # start the database in the background
docker compose ps                             # check it is running

# Apply every migration in order; stop at the first error
for f in db/migrations/*.sql; do
  echo "Applying $f"
  psql "postgresql://bloodbridge:dev_only_password@localhost:5432/bloodbridge_dev" \
       -v ON_ERROR_STOP=1 -f "$f" || break
done

psql "postgresql://bloodbridge:dev_only_password@localhost:5432/bloodbridge_dev"
```

Inside `psql`, `\dt` lists tables, `\d donations` shows a table's columns, constraints and indexes, and `\dT+` lists the enum types (Chapter 28 covers `psql` in depth).

### Seed some data

```sql
-- db/seed.sql
INSERT INTO hospitals (name, city, address, location) VALUES
  ('Services Hospital', 'Lahore', 'Jail Road',
   'SRID=4326;POINT(74.3311 31.5395)'),
  ('Jinnah Hospital', 'Lahore', 'Usmani Road',
   'SRID=4326;POINT(74.2973 31.4840)');

INSERT INTO users (full_name, phone, password_hash, role) VALUES
  ('Ayesha Khan', '+923001110001', 'x', 'donor'),
  ('Bilal Ahmed', '+923001110002', 'x', 'donor'),
  ('Sana Iqbal',  '+923001110003', 'x', 'requester');

-- Ayesha: O-, never donated
INSERT INTO donors (user_id, blood_group, date_of_birth, weight_kg, location)
SELECT id, 'O-', '1998-05-01', 58, 'SRID=4326;POINT(74.3400 31.5300)'
FROM users WHERE phone = '+923001110001';

-- Bilal: B+, donated 30 days ago (still in the 90-day cooldown)
INSERT INTO donors (user_id, blood_group, date_of_birth, weight_kg, location, last_donated_on)
SELECT id, 'B+', '1995-02-11', 72, 'SRID=4326;POINT(74.3500 31.5200)', current_date - 30
FROM users WHERE phone = '+923001110002';

INSERT INTO blood_requests (requested_by, hospital_id, patient_name, blood_group,
                            units_needed, urgency, needed_by)
SELECT u.id, h.id, 'Mr. Tariq', 'B+', 2, 'urgent', now() + interval '1 day'
FROM users u, hospitals h
WHERE u.phone = '+923001110003' AND h.name = 'Services Hospital';
```

### Prove the constraints work

Each statement below should **fail**. Run them one by one and read the error: this is the database protecting you.

```sql
-- 1. Invalid enum value
INSERT INTO donors (user_id, blood_group, date_of_birth, weight_kg, location)
SELECT id, 'C+', '2000-01-01', 60, 'SRID=4326;POINT(74.3 31.5)' FROM users LIMIT 1;
-- ERROR: invalid input value for enum blood_group: "C+"

-- 2. Duplicate active phone number
INSERT INTO users (full_name, phone, password_hash) VALUES ('Copy', '+923001110001', 'x');
-- ERROR: duplicate key value violates unique constraint "users_phone_active_key"

-- 3. Phone not in E.164 format
INSERT INTO users (full_name, phone, password_hash) VALUES ('Bad', '0300-1234567', 'x');
-- ERROR: new row for relation "users" violates check constraint "users_phone_check"

-- 4. Hospital staff without a hospital
INSERT INTO users (full_name, phone, password_hash, role)
VALUES ('Dr. Hina', '+923001110009', 'x', 'hospital_staff');
-- ERROR: ... violates check constraint "users_staff_has_hospital"

-- 5. More units fulfilled than needed
UPDATE blood_requests SET units_fulfilled = 5;
-- ERROR: ... violates check constraint "requests_fulfilled_le_needed"

-- 6. A completed donation without a donation time
INSERT INTO donations (donor_id, hospital_id, status)
SELECT d.id, h.id, 'completed' FROM donors d, hospitals h LIMIT 1;
-- ERROR: ... violates check constraint "donations_completed_has_time"

-- 7. Deleting a hospital that has requests
DELETE FROM hospitals WHERE name = 'Services Hospital';
-- ERROR: update or delete on table "hospitals" violates RESTRICT setting of
--        foreign key constraint "blood_requests_hospital_id_fkey" ...
```

And these should **succeed**, showing soft deletes and partial unique indexes working together:

```sql
UPDATE users SET deleted_at = now() WHERE phone = '+923001110002';   -- soft delete Bilal
INSERT INTO users (full_name, phone, password_hash)
VALUES ('New Bilal', '+923001110002', 'x');   -- OK: the old row is no longer "active"
```

### Run the matching query

Replace `$1` in the query from Step 11 with the request ID (`SELECT id FROM blood_requests;` shows it). The request is for **B+**. Ayesha (**O-**) is compatible and has never donated, so she appears. Bilal (**B+**) is compatible but donated 30 days ago, so the 90-day cooldown hides him (and his account is now soft-deleted too). Ayesha is about 1.35 km from the hospital; your exact number may differ by a few metres.

```text
             donor_id               │  full_name  │ blood_group │ distance_m
────────────────────────────────────┼─────────────┼─────────────┼───────────
 7c1e...                            │ Ayesha Khan │ O-          │ 1350
(1 row)
```

### How it connects to the rest of the stack

```text
 Flutter app (BloodBridge)
   │  POST /requests  { hospitalId, bloodGroup, unitsNeeded, neededBy }
   ▼
 NestJS API
   │  DTO validation (class-validator): friendly 400 errors
   │  RequestsService → prisma.$transaction(...)
   │     1. INSERT blood_requests              (constraints check the row)
   │     2. matching query ($queryRaw, PostGIS)
   │     3. INSERT notifications (one per donor)  ← the outbox
   │  COMMIT
   ▼
 PostgreSQL + PostGIS  ◄──────── notification worker (polls sent_at IS NULL)
                                     │ looks up push_tokens
                                     ▼
                                 Firebase Cloud Messaging → donors' phones
```

Each layer has one job. The app collects input, the API validates and orchestrates, the database guarantees correctness and answers the hard question, and the worker talks to the outside world after the data is safely committed.

> **Try it:** Mark Ayesha's donation as completed using the transaction from section 27.12 (with real IDs), then rerun the matching query for a new request. Ayesha should disappear for 90 days. Next, set her `last_donated_on` to `current_date - 91` and confirm she is back.

> **In one line:** A good schema runs in one command, rejects every kind of bad data you can think of, and answers the app's key question with one indexed query.

## Database design cheat sheet

| Decision | Default choice |
|---|---|
| Which database? | PostgreSQL, unless a measured need says otherwise |
| Primary key | `id uuid DEFAULT gen_random_uuid()` (or `uuidv7()` on PostgreSQL 18+); `bigint GENERATED ALWAYS AS IDENTITY` for internal high-volume tables |
| Natural identifiers (email, phone, CNIC) | `UNIQUE` constraint, never the primary key |
| One-to-many | FK on the "many" side, `NOT NULL` if mandatory, indexed |
| One-to-one | FK with `UNIQUE` on the extension table |
| Many-to-many | Explicit join table, composite PK or `UNIQUE` on the pair |
| Names | Plural `snake_case` tables, `snake_case` columns, `<thing>_id` FKs |
| Normal form | 3NF by default; denormalise only after measuring |
| Money | `numeric(12, 2)` or integer paisa in `bigint` |
| Events | `timestamptz`; calendar days as `date` |
| Fixed lists | `enum`, or `text` + `CHECK`, or a lookup table |
| Every column | `NOT NULL` unless NULL has a clear meaning |
| ON DELETE | `RESTRICT` for history, `CASCADE` for parts, `SET NULL` for optional links |
| Audit | `created_at`, `updated_at` on every table; audit log for sensitive tables |
| Deletes | Soft delete important entities with `deleted_at` + partial unique indexes |
| Multi-step writes | One short transaction |
| Multi-tenant | `tenant_id` on every row, composite FKs, Row-Level Security |
| Reports | Read replica, materialised view or a warehouse; not the OLTP primary |

## Chapter summary

- A **DBMS** stores data safely and shares it between many clients, with concurrency control, crash recovery, indexes, constraints, a query language and permissions. Plain files cannot do this.
- Databases moved from navigational systems (IMS, CODASYL) to **Codd's relational model** (1970) and **SQL**, then branched into **NoSQL** for massive scale, and are now converging again.
- The main types are **relational, document, key-value, wide-column, graph, time-series, vector and search**. Each fits one data shape and one kind of question. PostgreSQL is the professional default.
- A relational table is a set of rows with typed columns, and rows have no order without `ORDER BY`. **NULL** means unknown; test it with `IS NULL`, never `= NULL`.
- Every table needs a **primary key**. Prefer **surrogate** keys (UUID or identity) and make **natural** keys `UNIQUE`. **Foreign keys** link tables and enforce **referential integrity**. UUID v7 combines global uniqueness with index-friendly ordering.
- **One-to-many** puts the FK on the many side, **one-to-one** adds `UNIQUE` to the FK, and **many-to-many** needs a **join table**, which often carries its own data.
- **ER diagrams** (crow's foot notation) show entities, attributes and cardinality before any code exists.
- **Normalisation** removes update, insert and delete anomalies: **1NF** atomic values, **2NF** whole key, **3NF** nothing but the key, **BCNF** every determinant is a super key. **Denormalise** only to fix measured read problems, and keep copies in sync.
- Choose **types** by meaning: `numeric` for money, `timestamptz` for events, `text` for identifiers like phone numbers, enums for fixed lists, `jsonb` only for truly flexible data, PostGIS for locations.
- **Constraints** (`NOT NULL`, `UNIQUE`, `CHECK`, `DEFAULT`, foreign keys) enforce rules for every client. Choose `ON DELETE` actions deliberately, and index every foreign key.
- A **transaction** groups writes into one unit; **ACID** means atomic, consistent, isolated and durable. Keep transactions short.
- **CAP**: during a network partition, a distributed system must choose consistency or availability. **BASE** systems choose availability and **eventual consistency**.
- **OLTP** runs the app on normalised row stores; **OLAP** analyses history on denormalised column stores with star schemas.
- The **BloodBridge schema** puts users, hospitals, donors, compatibility rules, requests, donations, notifications and push tokens into normalised tables whose constraints make bad states impossible, and whose matching query is one indexed statement.
- **Soft deletes** (`deleted_at`) make important deletions reversible but require filters and partial unique indexes. **Audit columns** and an **audit log** record changes.
- **Multi-tenancy** usually means a tenant ID on every row, protected by composite foreign keys and **Row-Level Security**, with the tenant taken from the verified identity.

## Key terms

| Term | Simple meaning |
|---|---|
| Database | An organised collection of data |
| DBMS | Software that stores and controls access to databases (PostgreSQL) |
| Relational model | Codd's model: data in tables linked by values |
| SQL | The standard language for querying relational databases |
| NoSQL | Umbrella term for non-relational databases |
| Table / relation | A set of rows describing one kind of thing |
| Row / tuple | One record in a table |
| Column / attribute | One property of every row, with a type |
| Schema | The structure of a database; in PostgreSQL also a namespace |
| NULL | A missing or unknown value |
| Primary key | The column(s) that uniquely identify each row |
| Candidate key | A minimal set of columns that could be the primary key |
| Composite key | A key made of two or more columns |
| Foreign key | A column that refers to a key in another table |
| Referential integrity | The guarantee that every foreign key points at an existing row |
| Natural key | A real-world unique value (email, CNIC) |
| Surrogate key | An invented, meaningless ID (UUID, identity) |
| UUID | A 128-bit globally unique identifier |
| Identity column | An auto-incrementing integer column (SQL standard) |
| Cardinality | How many rows relate on each side (1:1, 1:N, M:N) |
| Join table | A table that links two tables in a many-to-many relationship |
| ER diagram | A drawing of entities, attributes and relationships |
| Functional dependency | A → B: knowing A determines exactly one B |
| Normalisation | Splitting tables so each fact is stored once |
| Anomaly | An update, insert or delete problem caused by redundancy |
| 1NF / 2NF / 3NF / BCNF | Increasingly strict normal forms |
| Denormalisation | Deliberately storing redundant data for faster reads |
| Constraint | A rule the database enforces on every write |
| CHECK | A constraint that a condition is true for every row |
| ON DELETE action | What happens to child rows when the parent is deleted |
| Partial index | An index (or unique rule) that covers only rows matching a condition |
| Generated column | A column computed by the database from other columns |
| Transaction | A group of operations that succeed or fail together |
| ACID | Atomicity, consistency, isolation, durability |
| WAL | Write-ahead log: the on-disk change log that makes commits durable |
| CAP theorem | During a partition, choose consistency or availability |
| BASE | Basically available, soft state, eventually consistent |
| Eventual consistency | Replicas may differ for a while but converge |
| OLTP / OLAP | Transactional workloads / analytical workloads |
| Star schema | A fact table surrounded by denormalised dimension tables |
| Soft delete | Marking a row deleted (`deleted_at`) instead of removing it |
| Audit log | An append-only record of every change to sensitive data |
| Tenant | A customer organisation whose data must stay isolated |
| Row-Level Security | PostgreSQL policies that filter rows per user or tenant |
| Outbox pattern | Writing messages to a table inside the transaction, sent later by a worker |

## Exercises

1. List five problems you would hit if Pillpoint stored pharmacy stock in a single JSON file on the server. For each, name the DBMS feature that solves it.
2. For each of these, choose a database type and justify it in one sentence: NOX GPS points, a login session store, ScamShield's "similar scam messages" search, Pillpoint's medicine search box, BloodBridge's donations.
3. Predict the result of each, then run them in `psql`: `SELECT NULL = NULL;`, `SELECT NULL IS NULL;`, `SELECT count(*) FROM (VALUES (1), (NULL)) t(x) WHERE x <> 1;`. Explain the last one.
4. For a `users` table with `id`, `email`, `phone`, `cnic` and `full_name`, list all candidate keys, choose the primary key, and write the `CREATE TABLE` with the right `UNIQUE` constraints.
5. Write a table comparing `bigint` identity, UUID v4 and UUID v7 for the BloodBridge `blood_requests` table, then choose one and explain why.
6. Draw a text ER diagram in crow's foot notation for Pillpoint: pharmacies, medicines, stock, users, and users' saved favourite pharmacies. Mark every PK and FK.
7. The table `orders(order_id, customer_name, customer_phone, items, pharmacy_name, pharmacy_city)` stores `items` as `"Panadol x2, Augmentin x1"`. Normalise it to 3NF step by step, naming the anomaly each step removes.
8. Write `CREATE TABLE` statements for NOX `devices` and `commands` (lock/unlock) with suitable types, `CHECK` constraints, `ON DELETE` actions and indexes. Explain each `ON DELETE` choice.
9. Add a partial unique index so a donor can have only one `pledged` donation at a time across all requests. Prove it works by inserting two pledges.
10. Write a transaction that completes a pledged donation: updates the donation, increments the request's `units_fulfilled`, sets the request to `fulfilled` when complete, and updates the donor's `last_donated_on`. Then force an error in the third statement and show that nothing changed.
11. Add the `set_updated_at()` trigger to every BloodBridge table with a single `DO` block that loops over the table names.
12. Explain, with a two-data-centre diagram, what a CP system and an AP system would each do if two donors pledged for the last unit of a request during a network partition.
13. Convert the BloodBridge `blood_requests` and `notifications` tables to Prisma models, including enums with `@map`, relations with `onDelete`, `@@index` and `@@map`. List the constraints you must add by editing the migration SQL.
14. Design multi-tenancy for a version of BloodBridge sold to hospital networks: add `organisation_id` where needed, use composite foreign keys, enable Row-Level Security on `blood_requests`, and write a test that proves one organisation cannot read another's requests.

## Interview questions

> **Interview:** What is normalisation, and what are 1NF, 2NF and 3NF?

Normalisation is organising tables so each fact is stored in exactly one place, which removes update, insert and delete anomalies caused by redundancy. First Normal Form requires atomic values (no lists in a cell), no repeating groups of columns, and a key for every row. Second Normal Form requires that no non-key column depends on only part of a composite key. Third Normal Form requires that no non-key column depends on another non-key column (no transitive dependencies). In short, every non-key column depends on the key, the whole key and nothing but the key. BCNF goes one step further and requires every determinant to be a super key.

> **Interview:** When would you denormalise a database?

Only when a measured read performance problem cannot be fixed with indexes or query changes, or when the data is really a historical snapshot. Examples are a counter column such as `units_fulfilled`, a materialised view for a hot search page, or copying the price paid into order items. I would keep the normalised tables as the source of truth and keep copies in sync with generated columns, triggers or the same transaction, so they cannot drift.

> **Interview:** Natural key or surrogate key? UUID or auto-increment?

I use a surrogate primary key and put `UNIQUE` constraints on natural keys such as email or phone. Natural keys can change and are often personal data, and changing a primary key means updating every foreign key that references it. Between integers and UUIDs: identity `bigint` is compact and fastest to index, but it is guessable and reveals volume. UUIDs can be generated anywhere and are safe to expose in URLs. I choose UUID v7 when available, because it is time-ordered and so inserts nearly as efficiently as an integer. Either way, authorisation checks are still required, because an unguessable ID is not access control.

> **Interview:** How do you model a many-to-many relationship?

With a join table that holds a foreign key to each side and a composite primary key, or a `UNIQUE` constraint on the pair, so each pair appears once. Both foreign keys should be indexed. If the relationship has its own data, such as quantity and price in Pillpoint's `pharmacy_stock` or units and status in BloodBridge's `donations`, those columns go in the join table, which often becomes a named entity in its own right.

> **Interview:** Explain the ACID properties.

Atomicity means a transaction's changes all happen or none do, even if the server crashes halfway. Consistency means each transaction takes the database from one valid state to another, so every declared constraint holds at commit. Isolation means concurrent transactions do not see each other's uncommitted work; the isolation level controls which anomalies are still possible, and PostgreSQL defaults to Read Committed. Durability means once `COMMIT` returns, the change survives a crash, because it has been written to the write-ahead log on disk.

> **Interview:** What is the CAP theorem? Is PostgreSQL CP or AP?

CAP says that when a network partition splits a distributed system, it cannot be both consistent (every read sees the latest write) and available (every request gets a non-error response); it must give up one. Partitions happen in practice, so the real choice is between CP and AP behaviour during a partition. A single PostgreSQL primary is effectively CP: if clients cannot reach it, writes fail rather than diverge. Reading from asynchronous replicas trades some consistency for availability and latency, which PACELC describes. CAP consistency is not the same as ACID consistency.

> **Interview:** What does `ON DELETE CASCADE` do, and when would you avoid it?

It makes the database delete child rows automatically when their parent row is deleted. It is right for rows that are parts of the parent and meaningless alone, such as join-table rows, phone numbers or sessions. I avoid it for historical or financial data such as donations, payments and audit logs, because one mistaken delete can silently remove large amounts of history across several tables. For those, I use `RESTRICT` together with soft deletes.

> **Interview:** What is the difference between OLTP and OLAP?

OLTP systems run the application: many small, concurrent reads and writes that touch a few rows each, on normalised row-oriented tables, with low latency and strict correctness. OLAP systems support analysis: fewer, large read-only queries that scan and aggregate millions of rows, usually on denormalised star schemas in column-oriented warehouses such as BigQuery, Snowflake or ClickHouse. Heavy reports should run on a replica or a warehouse, not on the production primary.

> **Interview:** How would you implement soft deletes, and what are the pitfalls?

Add a nullable `deleted_at timestamptz` column, set it instead of deleting, and filter `deleted_at IS NULL` in normal queries, ideally centrally through a view, a repository method or a Prisma Client extension. The pitfalls are forgetting the filter, uniqueness (a deleted user still owns their email under a plain `UNIQUE`, which partial unique indexes such as `WHERE deleted_at IS NULL` fix), foreign keys still pointing at deleted rows, table growth, and privacy laws that require real deletion or anonymisation of personal data.

> **Interview:** How do you isolate tenants' data in a multi-tenant SaaS?

The common approach is shared tables with a `tenant_id` column on every tenant-owned row, indexes that start with `tenant_id`, and composite foreign keys so rows can only reference rows of the same tenant. On top of that, I enable PostgreSQL Row-Level Security with a policy comparing `tenant_id` to a per-transaction setting, and the API sets that value from the verified JWT, never from client input. The API connects as a non-owner role so RLS cannot be bypassed. Schema-per-tenant or database-per-tenant give stronger isolation at higher operational cost, and suit a smaller number of large or regulated customers.
