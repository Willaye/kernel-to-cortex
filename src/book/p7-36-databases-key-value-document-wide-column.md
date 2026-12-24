# Chapter 36: Modern Databases I: Key-Value, Embedded, Document and Wide-Column

Part V taught you PostgreSQL as the default database for business data, and Chapter 30 taught you MongoDB. In real jobs you will meet many more. A team lead asks you to "put the OTP codes in Redis". A mobile client wants the app to work in a hospital basement with no signal, so the data must live on the phone in SQLite. A startup built its first version on Firestore and now its bill is growing faster than its users. An enterprise client runs everything on AWS and stores orders in DynamoDB. A chat feature writes millions of messages a day, and someone suggests Cassandra.

Each of these databases is good at one shape of data and one way of reading it. Each is bad, sometimes very bad, at everything else. A developer who only knows their names will copy a tutorial and get surprised later by a lost cache, a locked SQLite file, a huge Firestore bill or a DynamoDB table that cannot answer a new question. A developer who knows how they work inside can choose well, design the keys correctly the first time, and explain the trade-off to a client.

This chapter covers four families. **Key-value** stores (Redis and Valkey) keep small values in memory under keys. **Embedded** databases (SQLite, and Turso/libSQL built on it) run inside your program with no server. **Document** databases (Cloud Firestore here, MongoDB in Chapter 30) store JSON-like documents. **Wide-column** and partitioned stores (Amazon DynamoDB, Apache Cassandra and ScyllaDB) spread huge tables across many machines by a key. For each one you get the problem it solved, how it works, how to run it in Docker, and working code from Node.js and Python. Chapter 37 continues with search, analytics, graph, time-series and distributed SQL databases.

**What you will learn in this chapter**

- How to choose a database by data shape, access pattern, consistency needs, scale and cost
- Redis and Valkey: data types (strings, hashes, lists, sets, sorted sets, streams, geo), TTL and eviction, RDB and AOF persistence, pub/sub, transactions, Lua scripts and the modules built into Redis 8
- Redis patterns: sessions, leaderboards, rate limits, queues, idempotency and locks, from Node.js (ioredis, node-redis) and Python (redis-py)
- SQLite: when it is the right choice, WAL mode, the pragmas every app needs, STRICT tables, mobile, desktop and test use, from Python (`sqlite3`) and Node.js (`node:sqlite`, better-sqlite3)
- Turso and libSQL: SQLite as a networked database at the edge
- Cloud Firestore in depth: data modelling, queries and their limits, indexes, security rules, offline use, and pricing traps
- Amazon DynamoDB: partition and sort keys, capacity modes, conditions, transactions, TTL, streams, GSIs and single-table design
- Apache Cassandra and ScyllaDB: the ring, partition and clustering keys, replication, consistency levels, the write path, tombstones and chat-message tables
- A comparison table and a decision guide, then a food delivery backend that uses four stores together

> **Analogy:** Think of the record keeping in a large **hospital**. The **whiteboard at the nurses' station** shows which beds are free and who is waiting right now. It is fast to read and write, and nobody keeps it for years. That is **Redis**. A doctor's **pocket notebook** goes wherever she goes and needs no clerk, but only one person writes in it at a time. That is **SQLite**. The **patient folder** holds everything about one patient in one place, so one pull from the shelf gives the whole story. That is a **document database** like Firestore. The **central records room** has numbered shelves: give the clerk a shelf number and a position, and she returns the folder in seconds, but she cannot answer "every folder written in blue ink". That is **DynamoDB**. Finally, picture **branch archives in several cities** that copy each other, where you decide how many branches must confirm before a record counts as saved. That is **Cassandra**. We come back to this hospital throughout the chapter.

## 36.1 Choosing a database by data shape and access pattern

Chapter 27 (section 27.3) listed the types of databases. This section gives you a method for choosing between them.

### Five questions to ask

1. **What shape is the data?** Rows with relationships (orders, payments, patients)? Self-contained objects (a product with varied attributes)? Small values looked up by name (a session, a counter)? A long, growing list per key (messages per chat, readings per device)?
2. **What are the access patterns?** Write down every read and write the app will do, with how often each happens. "Get the session by token, 5,000 times a second." "List a customer's last 20 orders." "Count orders per restaurant per day, once a night."
3. **How correct must it be?** Must a read always see the latest write (strong consistency), or is a few seconds of delay fine (eventual consistency, section 27.13)? Do several changes need to succeed or fail together (transactions)?
4. **How big and how fast?** Thousands of rows or billions? Ten writes a second or a million? One region or many?
5. **Who runs it, and how is it billed?** A server you manage, a managed service billed per hour, or a serverless service billed per request?

> **Key idea:** In a relational database you design the tables first and ask any question later, because SQL can join and filter anything. In key-value, document and wide-column stores you **list the questions first** and design the keys so that each question becomes one fast lookup. A question you did not plan for may be slow, expensive or impossible.

> **Difference:** **Data shape vs access pattern.** The **data shape** is what the data looks like: tables, objects, key-value pairs, lists over time. The **access pattern** is how the app reads and writes it: by which key, in what order, how often, and how many items at once. Two apps can store the same orders (same shape) but need different databases: a store that runs reports across all orders wants SQL, while a tracking screen that only ever reads "the last 50 events of this order" can use a key-based store.

### Access-pattern table

Professionals write this table before choosing a database. Here it is for the order tracking part of a food delivery app.

| # | Access pattern | Type | Frequency | Key you look up by |
|---|---|---|---|---|
| 1 | Get an order by ID | Read | Very high | `orderId` |
| 2 | A customer's last 20 orders, newest first | Read | High | `customerId` + time |
| 3 | A restaurant's open orders | Read | High | `restaurantId` + status |
| 4 | Append a status event to an order | Write | Very high | `orderId` + time |
| 5 | Riders within 3 km of a restaurant | Read | Very high | location |
| 6 | Revenue per restaurant per month | Read | Once a night | scan of everything |

Patterns 1 to 4 are key lookups and suit DynamoDB or Cassandra. Pattern 5 needs a geo index (Redis GEO or PostGIS). Pattern 6 is analytics and belongs in a SQL database or warehouse (Chapter 37), not in a key-value store.

Section 36.13 compares the five families side by side once you have seen each one.

> **Tip:** The rule from Chapter 27 still holds: start with PostgreSQL. Add one of these stores when an access pattern in your table clearly fits it better, and keep PostgreSQL as the **system of record** (the source of truth) unless you have a strong reason not to.

> **In one line:** List your access patterns with their frequency and correctness needs first, then pick the database whose data model turns each important pattern into one cheap lookup.

## 36.2 Redis and Valkey: an in-memory data structure server

You have already used Redis in three places: BullMQ job queues (section 24.12), the NestJS cache (section 24.13) and the Socket.IO adapter (section 25.16). There it was a helper. This section treats it as a database in its own right.

> **The problem it solved:** In 2009 the Italian developer **Salvatore Sanfilippo** was building a real-time web analytics tool and found that MySQL could not keep up with the stream of small writes it needed. He wrote a small server that kept data in memory and offered ready-made data structures, such as lists and sets, through simple commands. He released it as open source and called it **Redis**, short for "REmote DIctionary Server". Developers liked that it was far faster than a disk database and much richer than **Memcached**, the popular cache of the time, which only stored plain strings.

### What Redis is

Redis is a **server** that keeps all of its data in **RAM** (memory). Clients connect over TCP (port 6379 by default) and send short commands such as `SET`, `GET` or `ZADD`. Each key holds one value of one **data type**: a string, a hash, a list, a set, a sorted set, a stream and a few more. Because the data is in memory and each command does a small, known amount of work, most commands finish in microseconds.

Redis runs commands one at a time on a main thread. That sounds slow, but it means every single command is **atomic**: no other client can see a half-finished `INCR`. Newer versions use extra threads for network input and output, so one server can still handle a very large number of requests per second.

```text
  App servers                     Redis server (one process)
 ┌────────────┐   SET / GET   ┌───────────────────────────────────┐
 │ NestJS #1  │──────────────►│ main thread: runs one command     │
 ├────────────┤               │ at a time, so each is atomic      │
 │ NestJS #2  │──────────────►│                                   │
 ├────────────┤               │ RAM: all keys and values          │
 │ FastAPI    │──────────────►│   otp:+92300...   "482913"  300 s │
 └────────────┘               │   cart:u42        {hash}          │
                              │   leaderboard     {sorted set}    │
                              └───────────────┬───────────────────┘
                                              │ optional
                                              ▼
                                  disk: RDB snapshot / AOF log
```

> **Difference:** **Redis as a cache vs Redis as a primary database.** As a **cache**, Redis holds copies of data whose truth lives elsewhere (PostgreSQL). If Redis is wiped, the app gets slower but loses nothing. As a **primary database**, Redis holds data that exists nowhere else, such as sessions, rate-limit counters or a live leaderboard. Then you must turn on persistence (section 36.4), set a memory policy that never silently deletes keys, and plan for replicas. Decide which role each key plays, and write it down.

### Valkey and the licence change

> **From the past:** On 20 March 2024 **Redis Ltd.**, the company that by then owned the Redis project, announced that new versions starting with Redis 7.4 would no longer use the permissive BSD licence. They would use two source-available licences instead (RSALv2 and SSPLv1), which limit how cloud companies can sell Redis as a service. Eight days later, on 28 March 2024, the **Linux Foundation** announced **Valkey**, a fork of the last BSD version, Redis 7.2.4, with backing from AWS, Google Cloud, Oracle and others. Many Linux distributions and cloud providers moved to Valkey. On 1 May 2025, with Redis 8, Redis added the open-source AGPLv3 licence as a third choice. The lesson for you: the licence of a database is part of its design. Check it before you build a product on it, and prefer standard protocols, so that a fork like Valkey can replace the original without changes to your code.

Valkey speaks the same protocol and commands as Redis, so ioredis, node-redis and redis-py all work with it. Since the fork the two projects have started to differ in new features. For the commands in this chapter they behave the same.

> **Difference:** **Redis vs Valkey.** **Redis** (from Redis 8) is developed by Redis Ltd. under a choice of AGPLv3 or two source-available licences, and bundles modules for JSON documents, search, time series, probabilistic structures and vector sets. **Valkey** is a Linux Foundation project under the BSD licence, forked from Redis 7.2.4, and is the engine behind several managed cloud offerings. For core data types and the patterns in this chapter, either works. Choose Redis when you need its bundled modules, and Valkey when licence or your cloud provider's offering matters more.

### Running Redis and Valkey with Docker

```bash
# Redis 8 with the append-only file turned on, data kept in a named volume
docker run -d --name redis -p 6379:6379 -v redis-data:/data \
  redis:8 redis-server --appendonly yes

# Valkey on a different host port, so both can run side by side
docker run -d --name valkey -p 6380:6379 -v valkey-data:/data valkey/valkey:9

# Open the command-line client inside the container
docker exec -it redis redis-cli
docker exec -it valkey valkey-cli
```

### Connecting from Node.js and Python

There are two popular Node.js clients. **ioredis** is used by BullMQ and many older projects. **node-redis** (the `redis` package) is maintained by Redis Ltd. and uses camelCase method names such as `hSet`. Both are fine. Pick one per project.

```bash
npm install ioredis        # or: npm install redis
pip install redis          # redis-py, the official Python client
```

```python
# redis_client.py (redis-py)
import os
import redis

# decode_responses=True returns str instead of bytes
r = redis.Redis.from_url(os.environ.get("REDIS_URL", "redis://localhost:6379"),
                         decode_responses=True)
```

> **Warning:** Never expose Redis to the internet. For years, scanners have found open Redis servers on port 6379 within minutes and used them to delete data, mine cryptocurrency or plant SSH keys on the host. Bind it to a private network, set a password or ACL user (`requirepass`, `ACL SETUSER`), use TLS (`rediss://`) to managed instances, and keep the port closed in your firewall. Memcached servers left open on the internet have also been abused to amplify denial-of-service attacks against other sites.

> **In one line:** Redis is a single-threaded, in-memory server of ready-made data structures, so every command is fast and atomic; Valkey is its BSD-licensed fork with the same commands.

## 36.3 Redis data types in practice

Picking the right data type is most of the skill in Redis. Each type has commands that run in constant or logarithmic time, so a good choice keeps every operation fast even with millions of keys.

### Key naming

Redis has one flat key space, so teams use colon-separated names that read like paths: `bb:otp:+923001234567`, `pp:stock:pharmacy:88:sku:12`, `nox:device:551:last` (app, entity, ID, field).

### Strings

A **string** holds up to 512 MB of text or bytes, and is the most common type. If the string looks like an integer, `INCR` and `DECR` treat it as a number atomically.

```text
SET otp:+923001234567 482913 EX 300   value with a 300-second lifetime
GET otp:+923001234567                 "482913"
TTL otp:+923001234567                 seconds left, for example 287
SET lock:job:7 w1 NX PX 30000         only set if Not eXists, 30 000 ms life
INCR views:product:77                 1, then 2, 3 ... atomic counter
MSET a 1 b 2   /   MGET a b           several keys in one round trip
```

### Hashes

A **hash** is a small map of fields to string values stored under one key. Use it for an object whose fields you read or update one at a time: a cart, a session, a user profile cache.

```text
HSET cart:u42 sku:101 2 sku:205 1     two fields
HINCRBY cart:u42 sku:101 1            sku:101 is now 3
HGETALL cart:u42                      all fields and values
HDEL cart:u42 sku:205                 remove one field
```

### Lists

A **list** is an ordered sequence of strings, fast to push and pop at both ends. Use it for "recent items" and simple queues.

```text
LPUSH recent:u42 p9                   add to the front
LTRIM recent:u42 0 9                  keep only the newest 10
LRANGE recent:u42 0 -1                read all (0 = first, -1 = last)
BLMOVE jobs:waiting jobs:active LEFT RIGHT 5   pop one job, wait up to 5 s
```

### Sets

A **set** is an unordered collection of unique strings. `SADD` ignores duplicates, and you can intersect or join sets on the server.

```text
SADD online:riders:lahore r1 r2 r3
SADD online:riders:bike r2 r3 r9
SINTER online:riders:lahore online:riders:bike    r2 r3
SISMEMBER online:riders:lahore r9                 0 (not a member)
```

### Sorted sets

A **sorted set** is like a set, but every member has a numeric **score**, and Redis keeps the members ordered by score. Reading the top N or finding a member's rank takes logarithmic time even with millions of members. This is the type behind leaderboards, "trending" lists, priority queues and sliding-window rate limits.

```text
ZADD leaderboard:week 120 ayesha 95 bilal 140 sana
ZINCRBY leaderboard:week 30 bilal                 bilal now 125
ZRANGE leaderboard:week 0 2 REV WITHSCORES        top 3, highest first
ZREVRANK leaderboard:week ayesha                  2 (0-based position)
ZRANGE leaderboard:week 100 200 BYSCORE           members with score 100..200
```

Redis stores every value as a string or bytes, so `HGETALL` returns `'3'`, not `3`. Your code converts types.

### Geo indexes

A **geo** set is a sorted set where Redis turns each longitude and latitude into a score. You can then search by radius or box.

```python
# geo.py
import redis

r = redis.Redis(host="localhost", port=6379, decode_responses=True)
r.delete("riders:lahore")

# GEOADD takes longitude first, then latitude
r.geoadd("riders:lahore", [74.3436, 31.5497, "rider:7",    # near Liberty Market
                           74.3587, 31.5204, "rider:9",    # Model Town
                           74.3090, 31.5820, "rider:12"])  # Badami Bagh

# Riders within 5 km of a customer in Gulberg, nearest first
near = r.geosearch("riders:lahore", longitude=74.3440, latitude=31.5150,
                   radius=5, unit="km", withdist=True, sort="ASC", count=5)
print(near)
```

```text
[['rider:9', 1.5178], ['rider:7', 3.8598]]
```

> **Real-world example:** A ride-hailing app like **Careem** could keep every online driver's latest position in a Redis geo set per city. Each driver app sends its location every few seconds, and the server calls `GEOADD` to overwrite the old point. When a customer requests a ride, `GEOSEARCH ... BYRADIUS 3 km ASC COUNT 10` returns the nearest drivers in well under a millisecond. The full trip history still goes to a durable database. Redis holds only "where is everyone right now", which is small, changes constantly and can be rebuilt within seconds if lost.

Redis also has bitmaps (one bit per user, for daily active users), HyperLogLog (approximate unique counts in about 12 KB), streams (section 36.5) and, built into Redis 8, JSON documents and vector sets.

> **Common mistake:** Running `KEYS *` (or `KEYS user:*`) on a production server. `KEYS` walks every key in one go, and because Redis runs one command at a time, every other client waits until it finishes. On a server with millions of keys that can freeze the app for seconds. Use `SCAN` with a `MATCH` pattern, which returns keys in small batches with a cursor, or better, keep your own set of the keys you need to find.

> **In one line:** Choose the Redis type by the operation you need: strings for values and counters, hashes for objects, lists for recent items, sets for membership, sorted sets for ranking, geo for distance.

## 36.4 Expiry, memory limits and persistence

Three settings decide whether Redis behaves like a throwaway cache or a database you can trust: how keys expire, what happens when memory is full, and whether data is written to disk.

### TTL: keys that delete themselves

Any key can have a **time to live** (TTL). When the time runs out, the key disappears. `SET key value EX 604800` creates a key with a TTL, `EXPIRE key 86400` adds or resets one, `PERSIST key` removes it, and `TTL key` returns the seconds left (`-1` means no TTL, `-2` means the key does not exist).

Redis removes expired keys in two ways. A key is checked when someone reads it (lazy expiry), and a background task samples keys with a TTL many times a second and deletes the expired ones (active expiry). You never need a cron job to clean up.

> **Common mistake:** Caching without a TTL. A cache key with no TTL lives forever, so the cache slowly fills with stale data until memory runs out. Give every cache key a TTL, even a long one, and add a little random "jitter" (for example 600 s plus up to 60 s) so that thousands of keys created together do not all expire in the same second and hit the database at once.

### When memory is full: eviction policies

`maxmemory` sets how much RAM Redis may use. `maxmemory-policy` decides what happens when it is reached.

| Policy | What happens at the limit | Use for |
|---|---|---|
| `noeviction` (default) | Writes fail with an error; nothing is deleted | Redis as a database, queues, sessions |
| `allkeys-lru` | Delete the least recently used keys | A pure cache |
| `allkeys-lfu` | Delete the least frequently used keys | A cache with some very popular keys |
| `volatile-lru` / `volatile-lfu` | Same, but only among keys that have a TTL | Mixed: cache keys have TTLs, data keys do not |
| `volatile-ttl` | Delete keys closest to expiry first | Short-lived data |
| `allkeys-random` / `volatile-random` | Delete random keys | Rarely the right choice |

You can change both at run time with `CONFIG SET maxmemory 512mb` and `CONFIG SET maxmemory-policy allkeys-lru`, and check usage with `INFO memory`.

> **Warning:** BullMQ queues, sessions and rate-limit counters must never be evicted. If you share one Redis between a cache and a queue, an `allkeys-*` policy can silently delete jobs. Use `noeviction` for queues, or run two Redis instances: one cache with `allkeys-lru`, one data store with `noeviction`.

### Persistence: RDB snapshots and the AOF log

By default, data in RAM is lost when Redis stops. Two mechanisms write it to disk.

An **RDB snapshot** is a compact binary copy of the whole dataset taken at intervals. Redis forks a child process that writes the file while the parent keeps serving clients. The default rules (`save 3600 1 300 100 60 10000`) mean: snapshot after an hour if at least 1 key changed, after 5 minutes if 100 changed, or after a minute if 10,000 changed.

The **AOF** (append-only file) logs every write command. On restart, Redis replays the log. The `appendfsync` setting decides how often the log is forced to disk: `always` (every write, slowest, safest), `everysec` (the default, lose at most about a second) or `no` (the operating system decides). Redis rewrites the AOF in the background so it does not grow forever.

```ini
# redis.conf (the parts that matter for durability)
appendonly yes            # turn on the AOF
appendfsync everysec      # fsync once per second
save 3600 1 300 100 60 10000   # keep RDB snapshots too, for fast restarts and backups
maxmemory 1gb
maxmemory-policy noeviction
```

> **Difference:** **RDB vs AOF.** **RDB** is a periodic snapshot: small files, fast restarts and easy backups, but you lose every write since the last snapshot if the server crashes. **AOF** is a log of every write: with `everysec` you lose about one second of writes at most, but files are larger and restarts replay more data. Production setups that use Redis as a database usually turn on both, and copy RDB files off the server as backups.

### Replication, Sentinel and Cluster

A **replica** (`replicaof <host> <port>`) receives a copy of every write from the primary and can serve reads. Replication is **asynchronous**: the primary answers the client before the replica has the write. If the primary dies, a write it acknowledged may be missing on the replica that takes over. The `WAIT` command lets a client wait until N replicas have a write, which narrows that gap.

**Redis Sentinel** watches a primary and its replicas and promotes a replica automatically when the primary fails. **Redis Cluster** splits keys across several primaries using **16,384 hash slots**: each key is hashed to a slot, and each primary owns a range of slots. Commands that touch several keys only work if all keys are in the same slot. You force that with a **hash tag**, the part of the key inside braces: `cart:{u42}` and `wishlist:{u42}` both hash on `u42`.

Most teams do not run this themselves. Managed services such as Amazon ElastiCache, Google Memorystore, Azure Cache for Redis, Upstash and Redis Cloud handle replicas, failover and backups. Check whether a managed service runs Redis or Valkey, and which version.

> **In one line:** TTLs clean up keys, the eviction policy decides what dies when memory is full, and RDB plus AOF decide how much you lose in a crash; set all three on purpose.

## 36.5 Pub/sub, streams, transactions and Lua

### Pub/sub: fire-and-forget messages

**Pub/sub** (publish/subscribe) lets one client publish a message to a named **channel** and every client subscribed to that channel receive it. Redis does not store the message. A subscriber that is offline at that moment misses it. Socket.IO's Redis adapter (section 25.16) is built on this.

```text
terminal 1> SUBSCRIBE order:o-1001:status
terminal 2> PUBLISH order:o-1001:status RIDER_ASSIGNED
(integer) 1                          number of subscribers that received it
terminal 1  1) "message"  2) "order:o-1001:status"  3) "RIDER_ASSIGNED"
```

In ioredis, a connection that has called `subscribe()` can only listen, so create a second `Redis` instance for publishing and other commands. Messages arrive through `sub.on('message', (channel, message) => ...)`.

### Streams: a durable log with consumer groups

A **stream** is an append-only log stored in Redis. Each entry has an ID made of a millisecond timestamp and a sequence number (`1764600000000-0`) and a set of fields. A **consumer group** lets several workers share the entries: each entry goes to one worker in the group, and stays in the group's **pending list** until that worker acknowledges it with `XACK`. If a worker crashes, another worker can claim its pending entries with `XAUTOCLAIM`.

```python
# redis_streams.py
import redis

r = redis.Redis(host="localhost", port=6379, decode_responses=True)

# Producer: append events (MAXLEN ~ keeps the stream at about 100k entries)
r.xadd("orders:events", {"orderId": "o-1001", "status": "placed"}, maxlen=100_000)
r.xadd("orders:events", {"orderId": "o-1002", "status": "placed"}, maxlen=100_000)

# Create the consumer group once, starting from the beginning ("0")
try:
    r.xgroup_create("orders:events", "notifier", id="0", mkstream=True)
except redis.ResponseError as e:
    if "BUSYGROUP" not in str(e):      # the group already exists: fine
        raise

# Consumer: ">" means "entries never delivered to this group"; block up to 2 s
resp = r.xreadgroup("notifier", "worker-1", {"orders:events": ">"}, count=10, block=2000)
for stream, messages in resp:
    for msg_id, fields in messages:
        print("handling", fields["orderId"], fields["status"])
        r.xack("orders:events", "notifier", msg_id)   # done: remove from pending

print("pending:", r.xpending("orders:events", "notifier")["pending"])
```

```text
handling o-1001 placed
handling o-1002 placed
pending: 0
```

> **Difference:** **Pub/sub vs streams.** **Pub/sub** delivers each message to whoever is listening at that moment and keeps nothing, so it suits live notifications where a missed message does not matter, such as "refresh the dashboard". **Streams** store every entry, let consumers read from any point, and track which entries each consumer group has acknowledged, so a crashed worker loses nothing. Use streams, or a job library like BullMQ, whenever each message must be processed.

### Transactions: MULTI and EXEC

`MULTI` starts a **transaction**. Commands after it are queued, and `EXEC` runs them all at once with no other client's command in between. There is **no rollback**: if one command fails at run time (for example `INCR` on a non-number), the others still run. In redis-py, `pipeline()` wraps commands in `MULTI`/`EXEC` by default.

`WATCH` adds **optimistic locking**. You watch a key, read it, then run `MULTI`/`EXEC`. If another client changed the key in between, `EXEC` returns nothing and you retry. In redis-py this is `pipe.watch(key)`, then `pipe.multi()`, then `pipe.execute()`, which raises `WatchError` when you must retry.

### Lua scripts: your own atomic command

A **Lua script** runs inside Redis as one atomic step. No other command runs while it executes, so you can read, decide and write without races, in one network round trip. Keys the script touches are passed in `KEYS`, other values in `ARGV`.

```python
# stock.py: reserve flash-sale stock without overselling
import redis

r = redis.Redis(host="localhost", port=6379, decode_responses=True)

# KEYS[1] = stock key, ARGV[1] = quantity wanted
RESERVE = r.register_script("""
local left = tonumber(redis.call('GET', KEYS[1]) or '0')
local want = tonumber(ARGV[1])
if left < want then
  return -1
end
return redis.call('DECRBY', KEYS[1], want)
""")

r.set("stock:sale:sku-501", 3)
for buyer, qty in [("b1", 1), ("b2", 2), ("b3", 1)]:
    left = RESERVE(keys=["stock:sale:sku-501"], args=[qty])
    print(buyer, "sold out" if left == -1 else f"reserved, {left} left")
```

```text
b1 reserved, 2 left
b2 reserved, 0 left
b3 sold out
```

`register_script` sends the script with `EVALSHA` (by its SHA-1 hash) and falls back to `EVAL` if Redis has not seen it yet. Redis 7 also added **functions** (`FUNCTION LOAD`, `FCALL`), which store named scripts on the server like stored procedures.

> **Difference:** **MULTI/EXEC vs Lua.** **MULTI/EXEC** runs a fixed list of commands together, but cannot use the result of one command to decide the next, and does not roll back on errors. A **Lua script** can read values, branch with `if`, and write, all as one atomic step. Use MULTI/EXEC (or a pipeline) to batch independent writes; use Lua when the logic is "check, then change".

> **In one line:** Pub/sub broadcasts without storing, streams store events for consumer groups, MULTI/EXEC batches commands, and Lua scripts turn "read, decide, write" into one atomic command.

## 36.6 Redis patterns: sessions, leaderboards, rate limits, queues and locks

### Sessions

A **session** stores who is logged in under a random token. Store it as a hash with a TTL, and refresh the TTL on each request for a "sliding" expiry. Delete the key to log out everywhere instantly, which JWTs alone cannot do (section 24.4).

```typescript
// sessions.ts (node-redis)
import { createClient } from 'redis';
import { randomBytes } from 'node:crypto';

const client = createClient({ url: process.env.REDIS_URL ?? 'redis://localhost:6379' });
client.on('error', (err) => console.error('Redis error', err));
await client.connect();                                // node-redis needs an explicit connect
const SEVEN_DAYS = 7 * 24 * 3600;

export async function createSession(userId: string, role: string) {
  const token = randomBytes(32).toString('base64url');   // unguessable
  await client.hSet(`sess:${token}`, { userId, role });
  await client.expire(`sess:${token}`, SEVEN_DAYS);
  return token;
}

export async function getSession(token: string) {
  const data = await client.hGetAll(`sess:${token}`);   // {} if the key does not exist
  if (!data.userId) return null;
  await client.expire(`sess:${token}`, SEVEN_DAYS);     // sliding expiry
  return data;
}
// Logging out is one command: await client.del(`sess:${token}`)
```

### Leaderboards

A leaderboard is a sorted set (section 36.3): `ZINCRBY` when a student scores, `ZRANGE ... REV WITHSCORES` for the top 10, and `ZREVRANK` for "your position". In node-redis the calls are `zIncrBy`, `zRangeWithScores(key, 0, 9, { REV: true })` and `zRevRank`. Use one key per period (`quiz:week48`) and give old periods a TTL.

### Rate limits

A **rate limit** caps how many requests a user, IP address or phone number may make in a period. The **fixed window** version counts requests per clock window: the key includes the window number, `INCR` counts, and `EXPIRE` cleans up. Send both in one pipeline (in redis-py, `r.pipeline()` wraps them in `MULTI`/`EXEC`).

```text
key = rl:otp:u8:<unix_time div 60>       one key per user per minute
INCR key  ->  1, 2, 3 ...                allow while the count <= 5
EXPIRE key 60                            the old window deletes itself
```

A fixed window allows a burst at the edge: 5 requests at 10:00:59 and 5 more at 10:01:00. A **sliding window** avoids that by storing each request's time in a sorted set and counting only those inside the last N milliseconds. The check and the insert must be atomic, so it is a Lua script.

```typescript
// sliding-window.ts (ioredis)
import { Redis } from 'ioredis';

const redis = new Redis(process.env.REDIS_URL ?? 'redis://localhost:6379');

// KEYS[1] = the key; ARGV = now (ms), window (ms), limit, unique member
const SLIDING_WINDOW = `
local key    = KEYS[1]
local now    = tonumber(ARGV[1])
local window = tonumber(ARGV[2])
local limit  = tonumber(ARGV[3])
redis.call('ZREMRANGEBYSCORE', key, 0, now - window)  -- drop old requests
local count = redis.call('ZCARD', key)
if count >= limit then
  return 0
end
redis.call('ZADD', key, now, ARGV[4])                 -- record this request
redis.call('PEXPIRE', key, window)
return 1
`;

// defineCommand loads the script once and then calls it by its SHA (EVALSHA)
redis.defineCommand('slidingWindow', { numberOfKeys: 1, lua: SLIDING_WINDOW });

// Tell TypeScript about the new command
declare module 'ioredis' {
  interface RedisCommander<Context> {
    slidingWindow(key: string, now: number, windowMs: number, limit: number,
      member: string): Result<number, Context>;
  }
}

export async function allowRequest(userId: string, limit = 3, windowMs = 10_000) {
  const now = Date.now();
  const member = `${now}-${Math.random()}`;  // unique, so two requests in 1 ms both count
  const ok = await redis.slidingWindow(`rl:login:${userId}`, now, windowMs, limit, member);
  return ok === 1;
}

const results: boolean[] = [];
for (let i = 0; i < 5; i++) results.push(await allowRequest('u42'));
console.log(results);
await redis.quit();
```

```text
[ true, true, true, false, false ]
```

> **Real-world example:** **BloodBridge** sends an SMS OTP when a donor signs up, and every SMS costs money. Attackers who find an open OTP endpoint can make it send thousands of messages (SMS pumping). BloodBridge could apply two Redis limits before calling the SMS provider: 3 OTPs per phone number per 10 minutes (sliding window keyed by `bb:rl:otp:phone:<number>`) and 20 per IP address per hour (fixed window). The OTP itself is stored with `SET bb:otp:<phone> <code> EX 300`, and the verify endpoint deletes it after one successful use.

### Idempotency keys

A client that times out may retry a request that actually succeeded. An **idempotency key** is a unique ID the client sends with the request, so the server can recognise the retry. `SET key value NX EX 86400` stores the key only if it is new. If `SET` returns `null`, this is a repeat and the server returns the saved result instead of doing the work again. Section 36.10 shows the same idea in DynamoDB.

### Locks, and why they are tricky

`SET lock:order:o-1001 <random-token> NX PX 30000` gives a simple **lock**: only one worker succeeds, and the lock expires after 30 seconds if the worker dies. To release it, a worker must delete the key only if it still holds its own token, which needs a small Lua script (`if GET == token then DEL`).

> **Warning:** A Redis lock is a performance helper, not a correctness guarantee. If a worker pauses longer than the lock's lifetime (a long garbage-collection pause, a slow network), the lock expires, a second worker takes it, and both run. In 2016 the researcher **Martin Kleppmann** published a well-known critique of the multi-node "Redlock" algorithm making this point. For money, stock or anything that must happen exactly once, protect the write itself: a database transaction, a unique constraint, a conditional write (section 36.10), or a **fencing token** that the storage layer checks.

> **Real-world example:** An online store like **Daraz** running an 11.11 flash sale could keep the sale stock of each product in Redis and reserve units with the Lua script from section 36.5, which never oversells because the check and the decrement are one atomic step. Each successful reservation is then pushed to a stream, and a worker creates the real order in PostgreSQL inside a transaction. If a payment fails or times out, the worker adds the unit back with `INCRBY`. Redis absorbs the burst of thousands of clicks per second, and PostgreSQL stays the record of what was actually sold.

> **Looking ahead:** Redis and Valkey are both adding features that move them beyond caching. Redis 8 ships JSON, search, time series and vector sets in the main server, and Valkey releases have focused on multi-threaded performance and memory efficiency. Expect more teams to use one of them as a small vector store or search index for AI features (Volume 2, Chapter 7), and expect the two projects to differ more with each release. What to learn now: the core data types and patterns in this chapter, which both share, and the habit of checking which engine and version your managed provider runs before you use a newer command.

> **In one line:** Sessions are hashes with TTLs, leaderboards are sorted sets, rate limits are counters or sorted sets in Lua, and locks speed things up but must never be your only guarantee of correctness.

## 36.7 SQLite: the database in a file

Every Android phone, every iPhone, every Mac and most browsers carry SQLite. Your Flutter app used it through sqflite and Drift (section 20.19). Here you learn why it is so widely used, when it is the right choice on a server too, and how to configure it properly.

> **The problem it solved:** In 2000 **D. Richard Hipp** needed a database for software that had to keep working even when no database server was available (Chapter 20 tells the story). Client-server databases need a separate process, a network connection, users and an administrator. Hipp wrote a library that reads and writes an ordinary file directly, with full SQL and transactions, and placed it in the public domain. The result, **SQLite**, has no server to install, no configuration and no network, so it can live inside any program.

### How SQLite differs from a server database

SQLite is a **library**. Your program calls it like any other function, and it reads and writes one database file (plus a couple of helper files). There is no port, no login and no separate process.

That design has clear consequences:

- **Reads are extremely fast**, because there is no network hop. A query is a function call.
- **Only one writer at a time.** Many connections can read together, but writes to one database file happen one after another.
- **The database is one file.** You copy it, email it, ship it inside an app, or open it on another operating system.
- **No users or permissions.** Anyone who can read the file can read the data, so protect the file (and encrypt it on devices if needed).

> **Difference:** **SQLite vs PostgreSQL.** **SQLite** runs inside your process and stores everything in one file. It is ideal for phones, desktop apps, tests, small and medium websites with one server, and data files. **PostgreSQL** is a separate server with users, network access, many concurrent writers, replication and a large extension ecosystem (PostGIS, pgvector). Choose SQLite when one machine owns the data and writes are moderate; choose PostgreSQL when several servers or many users write at once, or when you need its features.

### When SQLite is the right choice

| Good fit | Poor fit |
|---|---|
| Mobile and desktop apps, offline data | Many app servers writing to one database |
| Tests: a fresh in-memory database per test | Very high write concurrency (many writes per millisecond from many clients) |
| A website or API on one server with moderate writes | A file on a network file system (NFS, SMB): locking breaks and the file can be corrupted |
| Data files and exports (instead of CSV) | Data that needs fine-grained user permissions |
| Edge and serverless functions with Turso/libSQL (section 36.8) | Very large datasets that need many machines |

### The rollback journal and WAL mode

By default SQLite uses a **rollback journal**: before changing a page of the database file, it copies the old page into a `-journal` file, so it can undo a half-finished write after a crash. While a writer is working, readers must wait.

**WAL mode** (write-ahead log) turns this around. New changes are appended to a `-wal` file. Readers keep reading the main file plus any committed WAL entries, so **readers do not block the writer and the writer does not block readers**. From time to time a **checkpoint** copies WAL pages back into the main file. A `-shm` file holds a small shared index of the WAL.

> **Difference:** **Rollback journal vs WAL.** With a **rollback journal**, a write locks readers out until it commits, and each commit rewrites pages in the main file. With **WAL**, readers and one writer work at the same time, commits are usually faster because they only append, and the database becomes three files (`.db`, `-wal`, `-shm`) that belong together. Use WAL for almost every app. Avoid it only when the database sits on a network file system, where WAL is not supported.

### The settings every app needs

Some SQLite defaults exist for backward compatibility with old programs. Set these on every connection:

| Pragma | Why |
|---|---|
| `PRAGMA journal_mode=WAL;` | Readers and a writer at the same time. Saved in the file, so once is enough, but repeating it is harmless |
| `PRAGMA synchronous=NORMAL;` | Safe with WAL (a power cut can lose the last commits, never corrupt the file) and much faster than `FULL` |
| `PRAGMA foreign_keys=ON;` | Foreign keys are **off by default** and must be turned on for each connection |
| `PRAGMA busy_timeout=5000;` | Wait up to 5 s for a lock instead of failing at once with "database is locked" |

### SQLite from Python

Python ships the `sqlite3` module in its standard library.

```python
# clinic.py
import sqlite3

con = sqlite3.connect("clinic.db")
con.row_factory = sqlite3.Row          # rows behave like dicts

# Settings for this connection
print(con.execute("PRAGMA journal_mode=WAL").fetchone()[0])
con.execute("PRAGMA synchronous=NORMAL")
con.execute("PRAGMA foreign_keys=ON")
con.execute("PRAGMA busy_timeout=5000")

con.executescript("""
CREATE TABLE IF NOT EXISTS patients (
  id        INTEGER PRIMARY KEY,
  mrn       TEXT NOT NULL UNIQUE,      -- medical record number
  full_name TEXT NOT NULL
) STRICT;

CREATE TABLE IF NOT EXISTS visits (
  id          INTEGER PRIMARY KEY,
  patient_id  INTEGER NOT NULL REFERENCES patients(id),
  visited_at  TEXT NOT NULL DEFAULT (datetime('now')),
  notes       TEXT,
  synced      INTEGER NOT NULL DEFAULT 0   -- 0 = not yet sent to the server
) STRICT;
""")

# 'with con' is a transaction: commit on success, rollback on an exception
with con:
    cur = con.execute("INSERT INTO patients (mrn, full_name) VALUES (?, ?)",
                      ("MRN-0091", "Fatima Noor"))
    pid = cur.lastrowid
    con.executemany("INSERT INTO visits (patient_id, notes) VALUES (?, ?)",
                    [(pid, "BP 130/85"), (pid, "Follow-up in 2 weeks")])

rows = con.execute("""
  SELECT p.full_name, count(v.id) AS visits, sum(v.synced = 0) AS unsynced
  FROM patients p JOIN visits v ON v.patient_id = p.id
  GROUP BY p.id
""").fetchall()
print([dict(r) for r in rows])

# The foreign key now protects us: patient 999 does not exist
try:
    with con:
        con.execute("INSERT INTO visits (patient_id, notes) VALUES (?, ?)", (999, "x"))
except sqlite3.IntegrityError as e:
    print("rejected:", e)

con.close()
```

On a new file it prints:

```text
wal
[{'full_name': 'Fatima Noor', 'visits': 2, 'unsynced': 2}]
rejected: FOREIGN KEY constraint failed
```

Note that `with con:` commits or rolls back, but does **not** close the connection. Call `con.close()` yourself.

### Type affinity and STRICT tables

A normal SQLite table uses **type affinity**: a column declared `INTEGER` prefers integers but will store a string if you give it one. **STRICT** tables (added in SQLite 3.37.0, 2021) reject values of the wrong type, like PostgreSQL does.

```sql
CREATE TABLE loose (age INTEGER);
CREATE TABLE strict_t (age INTEGER) STRICT;
INSERT INTO loose VALUES ('twelve');     -- accepted: typeof(age) is 'text'
INSERT INTO strict_t VALUES ('twelve');  -- error: cannot store TEXT value in
                                         -- INTEGER column strict_t.age
```

### SQLite from Node.js

Node.js has a built-in module, `node:sqlite`, with a synchronous API. It shipped in Node 22.5. In Node 24 it still prints an "ExperimentalWarning" the first time you load it, so check the status in your Node version before relying on it in production. The **better-sqlite3** package is the long-established choice and is very fast.

```typescript
// outbox-node.ts (built-in node:sqlite)
import { DatabaseSync } from 'node:sqlite';

const db = new DatabaseSync('rider.db');
db.exec(`
  PRAGMA journal_mode = WAL;
  PRAGMA foreign_keys = ON;
  CREATE TABLE IF NOT EXISTS outbox (
    id         INTEGER PRIMARY KEY,
    kind       TEXT NOT NULL,
    payload    TEXT NOT NULL,              -- JSON text
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  ) STRICT;
`);

const insert = db.prepare('INSERT INTO outbox (kind, payload) VALUES (?, ?)');
insert.run('delivered', JSON.stringify({ orderId: 'o-1001', at: '2026-12-01T10:15:00Z' }));
insert.run('delivered', JSON.stringify({ orderId: 'o-1002', at: '2026-12-01T10:40:00Z' }));

// json_extract reads a field inside the JSON text
const rows = db.prepare(
  `SELECT id, json_extract(payload, '$.orderId') AS orderId FROM outbox ORDER BY id`,
).all();
console.log(rows);
db.close();
```

```text
[
  [Object: null prototype] { id: 1, orderId: 'o-1001' },
  [Object: null prototype] { id: 2, orderId: 'o-1002' }
]
```

```bash
npm install better-sqlite3
npm install -D @types/better-sqlite3
```

```typescript
// outbox-bs3.ts (better-sqlite3)
import Database from 'better-sqlite3';

const db = new Database('rider.db');
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');
db.exec(`CREATE TABLE IF NOT EXISTS outbox (
  id INTEGER PRIMARY KEY, kind TEXT NOT NULL, payload TEXT NOT NULL) STRICT`);

// Named parameters: @kind and @payload come from the object passed to run()
const insert = db.prepare('INSERT INTO outbox (kind, payload) VALUES (@kind, @payload)');

// db.transaction wraps a function: all inserts commit together, or none do
const insertMany = db.transaction((events: { kind: string; payload: object }[]) => {
  for (const e of events) insert.run({ kind: e.kind, payload: JSON.stringify(e.payload) });
  return events.length;
});

const n = insertMany([
  { kind: 'picked_up', payload: { orderId: 'o-1003' } },
  { kind: 'delivered', payload: { orderId: 'o-1003' } },
]);
const count = db.prepare('SELECT count(*) AS c FROM outbox').get() as { c: number };
console.log(n, count.c);
db.close();
```

> **Difference:** **`node:sqlite` vs better-sqlite3.** **`node:sqlite`** is built into Node.js, so there is nothing to install or compile, but it is newer and its API is still settling. **better-sqlite3** is a native npm package that must match your Node version and platform, and it has years of production use, a `transaction()` helper, user-defined functions and good TypeScript types. For a production server today, better-sqlite3 is the safer default; for scripts and tools, `node:sqlite` is convenient.

Both libraries are **synchronous**: a query blocks the event loop until it finishes. For SQLite that is usually fine, because local queries take microseconds. Keep heavy queries short, or run them in a worker thread.

### Testing with SQLite

`:memory:` creates a fresh, private database in RAM that disappears when the connection closes. It is perfect for unit tests of SQL logic. Be careful, though: if production runs PostgreSQL, SQLite in tests will hide differences in types, functions and locking. For integration tests against PostgreSQL, use a real PostgreSQL container (Testcontainers, Chapter 38).

### Backups

Never copy a SQLite file with `cp` while the app is writing to it, and never copy only the `.db` file without its `-wal` file. Use one of these instead:

```bash
sqlite3 clinic.db ".backup 'backup-2026-12-01.db'"   # online backup API
sqlite3 clinic.db "VACUUM INTO 'backup-compact.db'"   # compacted copy
```

**Litestream** is an open-source tool that streams WAL changes from a server's SQLite file to S3-compatible storage continuously, so a single-server app can recover to within seconds of a crash.

### Running SQLite with Docker

SQLite has no server, so there is nothing to run. Install the command-line shell (`sudo apt install sqlite3` on Ubuntu, `brew install sqlite` on macOS), or use a throwaway container that mounts your current folder:

```bash
docker run --rm -it -v "$PWD":/data -w /data alpine:3 \
  sh -c "apk add --no-cache sqlite && sqlite3 clinic.db"
```

> **Real-world example:** A **hospital** outpatient clinic in a district with weak internet could give each doctor a tablet app that stores appointments, patient summaries and visit notes in SQLite. The doctor keeps working when the network drops. Each change is written to an `outbox` table in the same transaction as the visit itself, and a background task sends unsynced rows to the hospital's main PostgreSQL API whenever a connection is available, marking them `synced = 1` after the server confirms. Because medical data is sensitive, the app should encrypt the database file (for example with SQLCipher) and lock it behind the device's login.

> **From the past:** In December 2018 the **Tencent Blade Team** disclosed a group of bugs in SQLite that it named **Magellan**. Flaws in SQLite's full-text search code could be triggered by specially crafted SQL, and because Google Chrome exposed SQLite to web pages through the old **WebSQL** API, a malicious website could crash the browser and, in principle, run code. The SQLite team released the fixes in version 3.26.0, Chrome shipped a patched build, and Chrome later removed WebSQL entirely. The lesson: an embedded database is part of your app's code, so it is only updated when your app is updated. Track the SQLite version your app, runtime or mobile platform bundles, and never let untrusted users send raw SQL to it.

> **In one line:** SQLite is a full SQL database inside your process that stores everything in one file; turn on WAL, foreign keys and a busy timeout, and use it wherever one machine owns the data.

## 36.8 Turso and libSQL: SQLite at the edge

> **The problem it solved:** SQLite is perfect inside one process, but a website on several servers, or serverless functions running in many regions, cannot all open one file on one disk. SQLite also has no built-in replication. In 2022 the company **ChiselStrike**, later renamed **Turso**, forked SQLite as **libSQL**, an open-source version that accepts outside contributions and adds a network server (**sqld**), replication and other features. Its cloud service, also called Turso, hosts libSQL databases with copies close to users.

### What libSQL adds

- A **server mode**: clients send SQL over HTTP or WebSockets, so many app instances can share one database.
- **Replicas**: read copies in other regions, and **embedded replicas**, a local SQLite file inside your app that syncs from the remote primary. Reads hit the local file at local speed.
- The same SQL dialect and file format as SQLite, so your queries, schema and tools mostly carry over.

The company has since started a second project, also called **Turso**: a rewrite of SQLite in Rust that adds concurrent writers. Do not confuse it with libSQL, which remains the fork of the original C code.

### Running a libSQL server with Docker

```bash
# Local libSQL server (sqld) on port 8080; data persisted in a named volume
docker run -d --name libsql -p 8080:8080 -v libsql-data:/var/lib/sqld \
  ghcr.io/tursodatabase/libsql-server:latest

# Or, with the Turso CLI installed, a local dev server backed by a file
turso dev --db-file local.db
```

### Using it from Node.js

```bash
npm install @libsql/client
```

```typescript
// menu.ts
import { createClient } from '@libsql/client';

// Local dev: the Docker server. Production: libsql://<db>-<org>.turso.io plus a token
const db = createClient({
  url: process.env.TURSO_DATABASE_URL ?? 'http://127.0.0.1:8080',
  authToken: process.env.TURSO_AUTH_TOKEN,
});

await db.execute(`CREATE TABLE IF NOT EXISTS menu_items (
  id INTEGER PRIMARY KEY, restaurant_id TEXT NOT NULL, name TEXT NOT NULL,
  price INTEGER NOT NULL)`);

// batch() runs several statements in one transaction ('write' mode)
await db.batch([
  { sql: 'DELETE FROM menu_items WHERE restaurant_id = ?', args: ['r-55'] },
  { sql: 'INSERT INTO menu_items (restaurant_id, name, price) VALUES (?, ?, ?)',
    args: ['r-55', 'Chicken Karahi', 1800] },
  { sql: 'INSERT INTO menu_items (restaurant_id, name, price) VALUES (?, ?, ?)',
    args: ['r-55', 'Daal Mash', 650] },
], 'write');

const rs = await db.execute({
  sql: 'SELECT name, price FROM menu_items WHERE restaurant_id = ? ORDER BY price',
  args: ['r-55'],
});
console.log(rs.rows.map((r) => `${r.name}: Rs ${r.price}`));
db.close();
```

```text
[ 'Daal Mash: Rs 650', 'Chicken Karahi: Rs 1800' ]
```

The same client also opens a local file (`url: 'file:local.db'`), so you can develop without any server. For an embedded replica, you give it a local `url: 'file:replica.db'` together with a `syncUrl` pointing at the remote database and call `db.sync()` to pull changes.

> **Looking ahead:** SQLite is moving from "the phone database" to a serious choice for servers. Rails 8, released in late 2024, made SQLite a production-ready default for its new cache, queue and real-time components, and tools such as Litestream and libSQL make backups and replication easier. The biggest limit, one writer at a time, is the target of new work, such as Turso's Rust rewrite with concurrent writes. Expect more single-server apps and edge functions to ship with SQLite-style databases over the next few years. What to learn now: WAL mode, the pragmas in section 36.7, how to back up a live SQLite file, and how to measure whether your write load really needs a database server.

> **In one line:** libSQL is an open fork of SQLite with a network server and replicas, and Turso hosts it, so SQLite-style databases can serve many app instances and edge regions.

## 36.9 Cloud Firestore in depth

Section 21.4 showed Firestore from Flutter: collections and documents, CRUD, queries, real-time listeners, `withConverter`, transactions and a first set of security rules. This section goes deeper: how to model data, what queries can and cannot do, how indexes and rules really work, how offline sync behaves, and how to avoid surprise bills. It also shows the server side, from Node.js and Python with the **Admin SDK**.

> **The problem it solved:** Firebase began as a startup whose **Realtime Database** synced one large JSON tree to every connected app; Google bought the company in 2014. The single tree made deep queries hard and large apps hard to scale. In October 2017 Google announced **Cloud Firestore** as its successor: data split into documents and collections, every query served from an index, automatic scaling across Google's infrastructure, and the same live sync and offline support that made Firebase popular.

> **Difference:** **Firestore vs Realtime Database.** The **Realtime Database** stores one big JSON tree, syncs with very low latency, bills mostly for data downloaded and stored, and supports only simple sorting and filtering on one property. **Firestore** stores documents in collections, supports compound queries with indexes, scales automatically, and bills per document read, write and delete. Choose Firestore for new apps; the Realtime Database still fits tiny, very chatty data such as presence ("who is online").

### The data model, precisely

- A **document** is a set of fields (strings, numbers, booleans, maps, arrays, timestamps, geopoints, references, bytes, null). Its maximum size is **1 MiB**.
- A **collection** holds documents. It has no schema: two documents in one collection can have different fields.
- A document can own **subcollections**, so data forms a path: `courses/cs101/quizzes/week12/answers/s-1001`. Paths alternate collection, document, collection, document.
- Deleting a document does **not** delete its subcollections. You must delete them separately.
- Automatic IDs (`add()` or `doc()` with no ID) are random. Firestore spreads random IDs across servers. Sequential IDs such as `order-1`, `order-2` or timestamps create **hotspots** on one server.

### Modelling: embed, subcollection or root collection

The main decision is where each piece of data lives.

| Choice | Example | Good when | Watch out |
|---|---|---|---|
| Field or map inside the parent | `order.address` | Small, read with the parent, bounded | 1 MiB limit; every update rewrites the whole document |
| Array inside the parent | `post.tags` | Small, bounded lists you filter with `array-contains` | Arrays that grow without limit |
| Subcollection | `orders/{id}/events` | Many children per parent, read in pages | You query them per parent, or with a collection group query |
| Root collection with a reference field | `answers` with `quizId` | Children queried across all parents | You store and index the foreign field yourself |

> **Difference:** **Subcollection vs array field.** An **array field** lives inside the parent document, so one read returns the parent and the whole array, but the document grows with each item and hits the 1 MiB limit. A **subcollection** stores each child as its own document, so you can page through millions of children, secure each one with rules, and listen to only the newest ones, but each child read is billed as a separate document read. Use arrays for a handful of items; use subcollections for anything that grows.

Because there are no joins, Firestore data is usually **denormalised**: you copy the fields a screen needs into the document that screen reads. An order document stores the restaurant name and the customer's phone, not only their IDs. When the restaurant renames itself, a Cloud Function (or your backend) updates the copies.

### Queries: what works and what does not

Every Firestore query is served from an index, and its cost is the number of documents returned (with a minimum of one read). Firestore guarantees that query time depends on the size of the **result**, not the size of the collection.

| You can | You cannot |
|---|---|
| Filter with `==`, `!=`, `<`, `<=`, `>`, `>=` | Join two collections |
| Use range filters on several fields (with a composite index) | `GROUP BY`, or sum per group in one query |
| `in`, `not-in`, `array-contains-any` with up to 30 values | Full-text search ("contains this word") |
| Combine filters with `Filter.or` / `Filter.and` | Query across unrelated collections at once |
| `orderBy`, `limit`, cursors (`startAfter`) | Read efficiently with `offset` (skipped documents are still billed) |
| `count()`, `sum()`, `average()` aggregations | Ask "documents where field X is missing" |
| Collection group queries across all subcollections with one name | Use a field the rules do not allow (the whole query fails) |

For text search, sync documents to a search engine (Chapter 37) or use the Firestore vector search feature for semantic matching. For reports, export to BigQuery.

### Indexes

Firestore creates a **single-field index** for every field automatically, in ascending and descending order and for array membership. A query that combines filters and sorting on several fields needs a **composite index**, which you define in `firestore.indexes.json` and deploy with the Firebase CLI. The error message for a missing index contains a link that creates it.

```json
{
  "indexes": [
    {
      "collectionGroup": "orders",
      "queryScope": "COLLECTION",
      "fields": [
        { "fieldPath": "restaurantId", "order": "ASCENDING" },
        { "fieldPath": "status", "order": "ASCENDING" },
        { "fieldPath": "createdAt", "order": "DESCENDING" }
      ]
    }
  ],
  "fieldOverrides": [
    { "collectionGroup": "orders", "fieldPath": "riderNotes", "indexes": [] }
  ]
}
```

The `fieldOverrides` entry is an **index exemption**: `riderNotes` is long text you never query, so indexing it only adds cost and write latency. Every index entry is updated on every write, so a document with many indexed fields is slower and more expensive to write. Firestore's best-practice guide also warns that a collection whose documents have a sequentially increasing indexed field, such as a timestamp, is limited to about 500 writes per second. Exempt that field if you never query it.

```bash
firebase deploy --only firestore:indexes
```

### Security rules in depth

The client SDKs talk straight to Firestore, so **security rules** decide every read and write that comes from an app. The **Admin SDK** on your server bypasses rules completely; it is trusted like a database superuser.

```text
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {

    function signedIn() { return request.auth != null; }
    function isTeacher(courseId) {
      // One extra document read per evaluation, billed to you
      return get(/databases/$(database)/documents/courses/$(courseId))
               .data.teacherId == request.auth.uid;
    }

    match /courses/{courseId}/quizzes/{quizId} {
      allow read: if signedIn();
      allow create, delete: if isTeacher(courseId);
      // Teachers may only change these two fields
      allow update: if isTeacher(courseId)
        && request.resource.data.diff(resource.data).affectedKeys()
             .hasOnly(['status', 'closesAt']);

      match /answers/{studentId} {
        // A student creates exactly one answer: their own, with valid fields
        allow create: if signedIn()
          && request.auth.uid == studentId
          && request.resource.data.keys().hasOnly(['choice', 'at'])
          && request.resource.data.choice in ['A', 'B', 'C', 'D']
          && request.resource.data.at == request.time;
        allow read: if request.auth.uid == studentId || isTeacher(courseId);
        allow update, delete: if false;
      }
    }
  }
}
```

Key points in these rules:

- `request.resource.data` is the document **after** the write; `resource.data` is the document **before** it.
- `keys().hasOnly([...])` stops a client from adding extra fields, such as `grade: 100`.
- `diff(...).affectedKeys()` lists the fields an update changes.
- `request.time` forces the client to send `serverTimestamp()` instead of a time it made up.
- `get()` and `exists()` read other documents. Each call costs a document read, and a request may make at most 10 such calls (20 for batches and transactions).

> **Common mistake:** Treating rules as filters. Rules do not remove documents from a result; they check whether a whole query **could** return a forbidden document, and if so the whole query fails with "permission denied". With the rules above, a student's app that runs `collection('answers').get()` is rejected, because that query could return other students' answers. The app must read its own document, `answers/<uid>`, directly. Write each query so that it can only return documents the rules permit.

Test rules locally with the Emulator Suite and the `@firebase/rules-unit-testing` package before you deploy them.

### Offline behaviour

On Android and iOS, the Firestore SDK keeps a local cache and **queues writes** while the device is offline. The app sees its own writes at once; each snapshot has `metadata.hasPendingWrites` so the UI can show "sending...". When the network returns, queued writes are sent in order. On the web, offline persistence is opt-in (`persistentLocalCache` when you initialise Firestore). Transactions need the server, so they fail while offline.

### Pricing traps

Firestore bills for every document **read**, **write** and **delete**, for stored data and for network egress. Small mistakes multiply.

| Trap | Why it costs | Fix |
|---|---|---|
| A listener on a whole collection | Every document is a read, and every change re-sends reads | Always `limit()`; listen only to what is on screen |
| Listener created inside `build()` or a React render | A new listener, and new reads, on every rebuild | Create it once (section 21.4) |
| Using `offset` to paginate | Skipped documents are still billed | Use cursors (`startAfter`) |
| Counting by reading all documents | 50,000 reads to show "50,000 orders" | `count()` aggregation, or a counter field |
| A single counter document updated by thousands of users | Contention, errors and retries | **Distributed counter**: spread increments over N shard documents and sum them |
| `get()` in rules on every request | Each call is an extra read | Put the needed data in the auth token (custom claims) |
| A bug that loops writes, or a crawler that reads everything | Charges grow by the second | Budgets and alerts, App Check, rate limits, and test against the emulator |

> **From the past:** In December 2020 **Sudeep Chauhan**, founder of a small startup called **Milkie Way**, published a blog post titled "We Burnt $72K testing Firebase + Cloud Run and almost went Bankrupt". His team had tested a web crawler running on Cloud Run that read and wrote Firestore documents. A design mistake made the crawler call itself again and again, so the instances multiplied and generated an enormous number of Firestore operations within hours. The project had a small budget alert set, but a budget in Google Cloud only sends alerts; it does not stop spending, and billing data arrives with a delay. The bill came to about 72,000 US dollars before anyone noticed. The lesson: in a pay-per-request database, a loop is a financial risk as well as a bug. Test automated jobs against the emulator, put hard limits (maximum instances, rate limits, kill switches) on anything that can call itself, and remember that budget alerts are warnings, not caps.

### Server code with the Admin SDK

The **emulator** runs Firestore locally. Either install the Firebase CLI and Java and run `firebase emulators:start --only firestore`, or use Google's Cloud CLI image:

```bash
docker run -d --name firestore -p 8080:8080 \
  gcr.io/google.com/cloudsdktool/google-cloud-cli:emulators \
  gcloud emulators firestore start --host-port=0.0.0.0:8080

# Point the Admin SDKs at it (no credentials needed for the emulator)
export FIRESTORE_EMULATOR_HOST=localhost:8080
export GCLOUD_PROJECT=lms-dev
```

```bash
npm install firebase-admin
pip install firebase-admin
```

This Node.js script runs a live quiz for a school LMS: one document per quiz, one answer document per student, and a transaction that keeps a counter in step.

```typescript
// quiz.ts (firebase-admin)
import { initializeApp } from 'firebase-admin/app';
import { getFirestore, FieldValue, Timestamp } from 'firebase-admin/firestore';

// With FIRESTORE_EMULATOR_HOST set, the SDK uses the emulator.
// In production it uses the service account of the server it runs on.
initializeApp({ projectId: process.env.GCLOUD_PROJECT ?? 'lms-dev' });
const db = getFirestore();

const quizRef = db.collection('courses').doc('cs101').collection('quizzes').doc('week12');
await quizRef.set({
  title: 'Week 12: Hashing',
  status: 'open',
  answerCount: 0,
  closesAt: Timestamp.fromDate(new Date(Date.now() + 15 * 60 * 1000)),
});

// Document ID = student ID, so each student has at most one answer
async function submitAnswer(studentId: string, choice: string) {
  const answerRef = quizRef.collection('answers').doc(studentId);
  await db.runTransaction(async (tx) => {
    const quiz = await tx.get(quizRef);           // reads must come before writes
    if (quiz.get('status') !== 'open') throw new Error('Quiz closed');
    tx.create(answerRef, { choice, at: FieldValue.serverTimestamp() }); // fails if it exists
    tx.update(quizRef, { answerCount: FieldValue.increment(1) });
  });
}

await submitAnswer('s-1001', 'B');
await submitAnswer('s-1002', 'C');
try {
  await submitAnswer('s-1001', 'A');              // same student again
} catch (err) {
  console.log('rejected:', (err as { code?: number }).code);  // 6 = ALREADY_EXISTS
}

// Aggregation: count without downloading the documents
const agg = await quizRef.collection('answers').where('choice', '==', 'B').count().get();
console.log('chose B:', agg.data().count);

// Collection group query: every open quiz in every course
const open = await db.collectionGroup('quizzes').where('status', '==', 'open').get();
console.log(open.docs.map((d) => d.ref.path));
console.log((await quizRef.get()).get('answerCount'));
```

Against a fresh emulator it prints:

```text
rejected: 6
chose B: 1
[ 'courses/cs101/quizzes/week12' ]
2
```

The Python Admin SDK works the same way: `firebase_admin.initialize_app()`, then `db = firestore.client()`, `db.collection('courses').document('cs101')`, `firestore.Increment(1)` and `@firestore.transactional` functions. Server code is where you put anything the client must not be trusted with, such as grading the quiz or closing it at `closesAt`.

> **Real-world example:** A **school or university LMS** could use Firestore for its live parts: the question on screen during an online class, students' answers arriving in real time, a class chat, and "who has joined". Students' apps listen to one quiz document and write one answer document each, guarded by rules like the ones above, and the teacher's screen updates the moment answers arrive. Grades, enrolments and transcripts would stay in PostgreSQL behind the LMS API, because they need joins, reports and strict auditing, and a Cloud Function or backend job copies final quiz results there when the quiz closes.

> **Looking ahead:** Firestore is growing beyond simple queries. Google now offers a Firestore **Enterprise edition** with a pipeline query language that can join collections with subqueries, run text and geospatial search, and a mode that is **compatible with MongoDB drivers**. Expect the line between Firestore and other document databases to blur, with more server-side query power and more ways to move data in and out. What to learn now: model data around screens and access patterns, write and test security rules with the emulator, and watch the read counts in the usage dashboard from the first day, because the billing model is the same whichever features you use.

> **In one line:** Firestore is a serverless document database that syncs live to apps; model documents around screens, serve every query from an index, secure client access with tested rules, and design every read with its bill in mind.

## 36.10 Amazon DynamoDB

DynamoDB is AWS's fully managed key-value and document database. You never install, patch or size a server. You create a table, choose its keys, and send requests over HTTPS. Many AWS-heavy companies use it for carts, sessions, orders, device state and anything else that is read by key at large scale.

> **The problem it solved:** In 2007 Amazon engineers published the **Dynamo** paper (mentioned in section 27.2). It described the internal key-value store they built so that the shopping cart kept accepting writes even when servers or network links failed, because a cart that refuses "add to cart" loses sales. Dynamo was powerful but each team had to run its own copy, which was hard work. In January 2012 AWS launched **Amazon DynamoDB**, a managed service built on those lessons: the same "always answer by key, at any size" promise, with no servers to operate.

### The data model

```text
 Table: Delivery
 ┌──────────────────────┬─────────────────────────────┬────────────────────┐
 │ PK (partition key)   │ SK (sort key)               │ other attributes   │
 ├──────────────────────┼─────────────────────────────┼────────────────────┤
 │ CUSTOMER#c-88        │ PROFILE                     │ name, phone        │
 │ CUSTOMER#c-88        │ ORDER#2026-12-01T10:02#o-1  │ status, totalRs    │
 │ CUSTOMER#c-88        │ ORDER#2026-12-01T19:40#o-2  │ status, totalRs    │
 ├──────────────────────┼─────────────────────────────┼────────────────────┤
 │ ORDER#o-1            │ ITEM#1                      │ name, qty          │
 │ ORDER#o-1            │ ITEM#2                      │ name, qty          │
 └──────────────────────┴─────────────────────────────┴────────────────────┘
   same PK = one "item collection", stored together and sorted by SK
```

- A **table** holds **items** (like rows). Each item is a set of **attributes** (like columns) and can be up to **400 KB**.
- Every item has a **primary key**. It is either a **partition key** alone, or a **partition key plus a sort key**.
- DynamoDB hashes the partition key to decide which **partition** (a slice of storage on some servers) holds the item. All items with the same partition key form an **item collection**, stored together and ordered by the sort key.
- Apart from the key, items in one table can have completely different attributes.

> **Analogy:** Back in the hospital records room, the **partition key** is the shelf number and the **sort key** is the position on that shelf. Give the clerk both and she returns one folder at once. Give her only the shelf and a range ("shelf CUSTOMER#c-88, folders starting ORDER#2026-12") and she returns that run of folders in order. Ask her for "every folder with a red sticker" and she must walk the whole room, which is slow and costs you for every folder she touches.

### The operations

| Operation | What it does | Cost |
|---|---|---|
| `GetItem` | One item by its full primary key | Reads one item |
| `Query` | Items with one partition key, optionally filtered by sort key (`=`, `<`, `>`, `BETWEEN`, `begins_with`) | Reads only matching items |
| `Scan` | Every item in the table or index | Reads **everything**, then filters |
| `PutItem` / `UpdateItem` / `DeleteItem` | Write one item, optionally only if a condition holds | One write per item |
| `BatchGetItem` / `BatchWriteItem` | Up to 100 reads or 25 writes in one call, not atomic | Same as the single calls |
| `TransactWriteItems` / `TransactGetItems` | Up to 100 items, all or nothing | Twice the normal cost |

`Query` and `Scan` return at most 1 MB per call. If there is more, the response includes `LastEvaluatedKey`, which you pass back as `ExclusiveStartKey` to get the next page.

> **Difference:** **Query vs Scan.** A **Query** jumps straight to one partition key and reads a range of sort keys, so its cost and speed depend only on how many items it returns. A **Scan** reads every item in the table (or index) and applies your filter afterwards, so its cost grows with the whole table even if it returns one item. Design keys so that every frequent access pattern is a `Query` or `GetItem`; keep `Scan` for one-off exports and migrations.

> **Common mistake:** Using a `FilterExpression` as if it were a `WHERE` clause. A filter runs **after** items are read, so `Scan` with `FilterExpression: 'status = :open'` still reads, and bills, the whole table, and `Query` with a filter still bills every item in the partition. If you often need "open orders of this restaurant", put that into a key: for example a GSI whose partition key is `RESTAURANT#r-55#OPEN`.

### Consistency

Reads are **eventually consistent** by default: a read straight after a write may, for a very short time, return the old value. Set `ConsistentRead: true` on `GetItem` or `Query` for a **strongly consistent** read of the base table, at twice the read cost. Global secondary indexes (section 36.11) only support eventually consistent reads.

### Capacity modes

| | On-demand | Provisioned |
|---|---|---|
| You choose | Nothing; pay per request | Read and write capacity units per second, optionally with auto scaling |
| Billing | Per million read and write request units | Per capacity unit per hour, used or not |
| Good for | New apps, spiky or unknown traffic, low traffic | Steady, predictable traffic at large scale |
| Risk | A traffic spike or a bug costs money directly | Requests above capacity are **throttled** |

A **read capacity unit** (RCU) is one strongly consistent read per second of an item up to 4 KB (or two eventually consistent reads). A **write capacity unit** (WCU) is one write per second of an item up to 1 KB. Larger items use more units. Each partition can serve at most about 3,000 RCU and 1,000 WCU, so traffic must be spread over many partition keys.

> **Difference:** **On-demand vs provisioned capacity.** **On-demand** scales instantly and bills each request, so it suits new products and spiky traffic, and you never plan capacity. **Provisioned** asks you to reserve reads and writes per second, which is cheaper for steady high traffic, but requests above the reserved rate are throttled unless auto scaling catches up. Start with on-demand; switch a table to provisioned once its traffic is predictable and the saving is worth the planning.

> **Common mistake:** Choosing a partition key with few values, such as `status` or today's date. Every write for "today" then lands on one partition and hits its per-partition limit, a **hot partition**, while the rest of the table sits idle. Choose keys with many distinct, evenly used values (customer ID, order ID, device ID), and if one key is still too hot, add a suffix (`DATE#2026-12-01#3`) to spread it over several partitions.

### Conditions, counters and optimistic locking

A **condition expression** makes a write succeed only if the item is in an expected state. If not, DynamoDB rejects it with `ConditionalCheckFailedException`.

- `attribute_not_exists(PK)`: create only, never overwrite.
- `#s = :old`: change the status only if it is still the old one.
- `version = :v` together with `SET version = version + 1`: **optimistic locking**; a writer that read an old version fails and retries.
- `ADD viewCount :one` or `SET n = n + :one`: atomic counters without reading first.

### TTL and Streams

**TTL** deletes items automatically after a time you store in a number attribute (epoch seconds). Deletion is not instant; AWS says it typically happens within a few days. Your queries should therefore also skip items whose expiry time has passed.

**DynamoDB Streams** is a log of every change to a table, kept for 24 hours. A Lambda function can read it to update a search index, send notifications or copy data to analytics. This is how many teams add "joins" and reports to DynamoDB: they build them elsewhere from the stream.

### Running DynamoDB Local with Docker

AWS publishes **DynamoDB Local**, a version you can run on your machine for development and tests. It accepts the same API, with any credentials.

```bash
# In-memory (data is lost when the container stops)
docker run -d --name dynamodb -p 8000:8000 amazon/dynamodb-local

# List tables with the AWS CLI
aws dynamodb list-tables --endpoint-url http://localhost:8000 --region us-east-1
```

### Idempotent payments from Python with boto3

```bash
pip install boto3
```

A payments app must never charge twice because a phone retried a request on a bad network. The client sends an **idempotency key** with each payment, and the server records the key with a conditional write before doing any work.

```python
# payments.py
import os
import time
import boto3
from boto3.dynamodb.conditions import Key
from botocore.exceptions import ClientError

dynamodb = boto3.resource(
    "dynamodb",
    region_name="us-east-1",
    endpoint_url=os.environ.get("DYNAMODB_ENDPOINT", "http://localhost:8000"),
    aws_access_key_id="local",          # DynamoDB Local accepts any values
    aws_secret_access_key="local",
)
table = dynamodb.Table("Delivery")       # created in section 36.11

def record_payment_once(idempotency_key: str, wallet_id: str, amount_rs: int) -> bool:
    """Store a payment request once. A retry with the same key is ignored."""
    try:
        table.put_item(
            Item={
                "PK": f"IDEMP#{idempotency_key}",
                "SK": "IDEMP",
                "walletId": wallet_id,
                "amountRs": amount_rs,
                "expiresAt": int(time.time()) + 24 * 3600,  # TTL attribute (epoch seconds)
            },
            ConditionExpression="attribute_not_exists(PK)",
        )
        return True
    except ClientError as e:
        if e.response["Error"]["Code"] == "ConditionalCheckFailedException":
            return False      # already seen: do not charge again
        raise

print(record_payment_once("8c1f-22", "w-301", 1500))
print(record_payment_once("8c1f-22", "w-301", 1500))

# Query: a customer's orders, newest first (items written in section 36.11)
resp = table.query(
    KeyConditionExpression=Key("PK").eq("CUSTOMER#c-88") & Key("SK").begins_with("ORDER#"),
    ScanIndexForward=False,
)
print([(i["orderId"], i["status"]) for i in resp["Items"]])
```

After the Node.js script in section 36.11 has run, it prints:

```text
True
False
[('o-1002', 'PLACED'), ('o-1001', 'ACCEPTED')]
```

In production, remove `endpoint_url` and the fake keys. boto3 then finds real credentials from the environment or the IAM role of the server, which is the safe way to give an app access.

> **Real-world example:** A mobile wallet like **JazzCash** or **Easypaisa** could store an idempotency record like this for every "send money" request, keyed by a UUID that the app generates before the first attempt. The money movement itself would be a `TransactWriteItems` call that debits one wallet, credits the other and writes a ledger entry, all with conditions such as `balance >= :amount`, so either every part happens or none does. Because the idempotency record carries a TTL, old keys disappear by themselves after a day.

> **From the past:** Late on 19 October 2025 (US Pacific time) a large part of AWS's **us-east-1** region in Northern Virginia stopped working, and many popular apps and websites around the world failed with it. AWS's summary explained that a latent **race condition** in the automation that manages DNS records for DynamoDB had left the regional DynamoDB endpoint with an empty DNS record, so no client could find it. DynamoDB itself recovered within hours, but other AWS systems that depend on DynamoDB, including parts of EC2 and Network Load Balancer, took much longer to catch up, and effects lasted most of 20 October. The lesson: a managed database removes server work, not failure. Know which region your data lives in, use retries with backoff and timeouts, decide in advance what your app shows when the database is unreachable, and consider multi-region designs for the parts that must never stop.

> **In one line:** DynamoDB is a serverless key-value and document store where every item lives at a partition key plus an optional sort key, and every fast operation is a lookup or range read on those keys.

## 36.11 Single-table design in DynamoDB

In a relational database each entity gets its own table, and joins bring them together at read time. DynamoDB has no joins. **Single-table design** stores several entity types in **one table**, with generic key names (`PK`, `SK`), so that items you read together share a partition key and come back in **one Query**. The approach was popularised in AWS re:Invent talks by **Rick Houlihan**.

### From access patterns to keys

Start from the access-pattern table (section 36.1) for a food delivery app, then design a key for each pattern.

| Access pattern | Table or index | Key condition |
|---|---|---|
| Get a customer's profile | Table | `PK = CUSTOMER#c-88`, `SK = PROFILE` |
| A customer's orders, newest first | Table | `PK = CUSTOMER#c-88`, `SK begins_with ORDER#`, descending |
| An order's line items | Table | `PK = ORDER#o-1001`, `SK begins_with ITEM#` |
| A restaurant's orders, newest first | GSI1 | `GSI1PK = RESTAURANT#r-55`, `GSI1SK begins_with ORDER#` |
| A rider's active deliveries | GSI2 (sparse) | `GSI2PK = RIDER#r-7` |
| Payment request seen before? | Table | `PK = IDEMP#<key>`, `SK = IDEMP` |

Two ideas make this work:

- The **sort key carries the time**: `ORDER#2026-12-01T10:02:11Z#o-1001`. ISO 8601 strings sort in time order, so `ScanIndexForward: false` returns the newest first.
- **Key overloading**: the same attribute (`PK`, `GSI1PK`) holds different kinds of IDs for different item types. A prefix (`CUSTOMER#`, `ORDER#`) tells them apart.

### Secondary indexes

A **global secondary index** (GSI) is a second copy of selected items, organised by different keys. DynamoDB keeps it up to date in the background. An item only appears in a GSI if it has the GSI's key attributes, so a GSI on `GSI2PK` that you set only while a delivery is active is a **sparse index**: it holds only active deliveries, and it stays small and cheap.

> **Difference:** **GSI vs LSI.** A **global secondary index** has its own partition and sort key, can be added at any time, has its own capacity, and is always eventually consistent. A **local secondary index** keeps the table's partition key with a different sort key, must be created together with the table, supports strongly consistent reads, and limits each item collection to 10 GB. Use GSIs for almost everything; use an LSI only when you need a second sort order within a partition with strong consistency.

### Creating the table from Node.js

```bash
npm install @aws-sdk/client-dynamodb @aws-sdk/lib-dynamodb
```

```typescript
// create-table.ts
import { DynamoDBClient, CreateTableCommand, waitUntilTableExists } from '@aws-sdk/client-dynamodb';

const client = new DynamoDBClient({
  region: 'us-east-1',
  endpoint: process.env.DYNAMODB_ENDPOINT ?? 'http://localhost:8000', // DynamoDB Local
  credentials: { accessKeyId: 'local', secretAccessKey: 'local' },    // any value locally
});

await client.send(new CreateTableCommand({
  TableName: 'Delivery',
  BillingMode: 'PAY_PER_REQUEST',              // on-demand capacity
  AttributeDefinitions: [                      // only key attributes are declared
    { AttributeName: 'PK', AttributeType: 'S' },
    { AttributeName: 'SK', AttributeType: 'S' },
    { AttributeName: 'GSI1PK', AttributeType: 'S' },
    { AttributeName: 'GSI1SK', AttributeType: 'S' },
  ],
  KeySchema: [
    { AttributeName: 'PK', KeyType: 'HASH' },   // partition key
    { AttributeName: 'SK', KeyType: 'RANGE' },  // sort key
  ],
  GlobalSecondaryIndexes: [{
    IndexName: 'GSI1',
    KeySchema: [
      { AttributeName: 'GSI1PK', KeyType: 'HASH' },
      { AttributeName: 'GSI1SK', KeyType: 'RANGE' },
    ],
    Projection: { ProjectionType: 'ALL' },     // copy every attribute into the index
  }],
}));
await waitUntilTableExists({ client, maxWaitTime: 30 }, { TableName: 'Delivery' });
console.log('table ready');
```

### Writing and reading orders

The **Document client** (`@aws-sdk/lib-dynamodb`) converts plain JavaScript values to DynamoDB's typed format (`{ S: 'abc' }`, `{ N: '42' }`) and back, so your code works with normal objects.

```typescript
// orders.ts
import { DynamoDBClient } from '@aws-sdk/client-dynamodb';
import {
  DynamoDBDocumentClient, GetCommand, QueryCommand, UpdateCommand, TransactWriteCommand,
} from '@aws-sdk/lib-dynamodb';

const base = new DynamoDBClient({
  region: 'us-east-1',
  endpoint: process.env.DYNAMODB_ENDPOINT ?? 'http://localhost:8000',
  credentials: { accessKeyId: 'local', secretAccessKey: 'local' },
});
const ddb = DynamoDBDocumentClient.from(base, {
  marshallOptions: { removeUndefinedValues: true },
});
const TableName = 'Delivery';

// 1. Place an order: the order item and its line items in one transaction
async function placeOrder(customerId: string, orderId: string, restaurantId: string) {
  const now = new Date().toISOString();
  await ddb.send(new TransactWriteCommand({
    TransactItems: [
      { Put: {
          TableName,
          Item: {
            PK: `CUSTOMER#${customerId}`, SK: `ORDER#${now}#${orderId}`,
            GSI1PK: `RESTAURANT#${restaurantId}`, GSI1SK: `ORDER#${now}`,
            orderId, status: 'PLACED', totalRs: 2450,
          },
          ConditionExpression: 'attribute_not_exists(PK)',  // never overwrite
      } },
      { Put: { TableName,
          Item: { PK: `ORDER#${orderId}`, SK: 'ITEM#1', name: 'Chicken Karahi', qty: 1 } } },
      { Put: { TableName,
          Item: { PK: `ORDER#${orderId}`, SK: 'ITEM#2', name: 'Naan', qty: 4 } } },
    ],
  }));
  return now;
}

const t1 = await placeOrder('c-88', 'o-1001', 'r-55');
await new Promise((r) => setTimeout(r, 5));
await placeOrder('c-88', 'o-1002', 'r-55');

// 2. A customer's orders, newest first: one Query on the table
const mine = await ddb.send(new QueryCommand({
  TableName,
  KeyConditionExpression: 'PK = :pk AND begins_with(SK, :prefix)',
  ExpressionAttributeValues: { ':pk': 'CUSTOMER#c-88', ':prefix': 'ORDER#' },
  ScanIndexForward: false,   // descending by sort key
  Limit: 20,
}));
console.log(mine.Items?.map((i) => `${i.orderId} ${i.status}`));

// 3. A restaurant's incoming orders: the same items, through the GSI
const incoming = await ddb.send(new QueryCommand({
  TableName,
  IndexName: 'GSI1',
  KeyConditionExpression: 'GSI1PK = :r',
  ExpressionAttributeValues: { ':r': 'RESTAURANT#r-55' },
}));
console.log(incoming.Count);

// 4. Accept the order only if it is still PLACED
const key = { PK: 'CUSTOMER#c-88', SK: `ORDER#${t1}#o-1001` };
const accept = new UpdateCommand({
  TableName,
  Key: key,
  UpdateExpression: 'SET #s = :new',
  ConditionExpression: '#s = :old',
  ExpressionAttributeNames: { '#s': 'status' },  // "status" is a reserved word
  ExpressionAttributeValues: { ':new': 'ACCEPTED', ':old': 'PLACED' },
});
await ddb.send(accept);

const one = await ddb.send(new GetCommand({ TableName, Key: key, ConsistentRead: true }));
console.log(one.Item?.status);

// 5. A second "accept" fails: the condition no longer holds
try {
  await ddb.send(accept);
} catch (err) {
  console.log((err as Error).name);
}
```

```text
[ 'o-1002 PLACED', 'o-1001 PLACED' ]
2
ACCEPTED
ConditionalCheckFailedException
```

> **Real-world example:** A food delivery app like **foodpanda** could keep its live order data in one DynamoDB table designed exactly like this. The customer app's "My orders" screen is one `Query` on `CUSTOMER#<id>`. The restaurant tablet's incoming list is one `Query` on GSI1. The rider app reads a sparse GSI of active deliveries. Every status change is a conditional `UpdateItem`, so a rider and a restaurant cannot both move the same order into conflicting states. A DynamoDB Stream sends each change to a Lambda function that pushes a notification and copies the order into an analytics store for the nightly revenue report, which DynamoDB itself is not built to answer.

> **Common mistake:** Adopting single-table design for an app whose questions are still changing. Single-table design is excellent when access patterns are known and stable, because each one becomes a cheap lookup. It is painful when product managers keep asking new questions: each new pattern can mean a new GSI or a migration that rewrites keys. For an early product, or an internal tool full of reports, PostgreSQL is usually the better choice, and using several simple DynamoDB tables is also acceptable.

> **Looking ahead:** DynamoDB keeps moving towards stronger guarantees across regions. In June 2025 AWS made **multi-Region strong consistency** generally available for global tables, so a read in one region can return the latest write made in another, at the price of higher write latency. Expect more services, including DynamoDB, to offer this kind of regional choice, and expect more teams to plan for a whole region going down after outages like the one in October 2025. What to learn now: access-pattern-first key design, conditional writes and transactions, and how replication between regions changes latency and consistency (section 27.13).

> **In one line:** Single-table design puts every entity that is read together under one partition key and uses prefixed sort keys and GSIs, so each planned access pattern is one Query.

## 36.12 Apache Cassandra and ScyllaDB

Cassandra is the database you reach for when the main problem is a **huge, never-ending stream of writes**: chat messages, GPS points, sensor readings, activity feeds, audit events. It spreads data over many machines, often in several data centres, with no single primary server that can fail.

> **The problem it solved:** Around 2007 Facebook needed to search the messages in every user's inbox, a workload with enormous numbers of writes that had to stay available even when servers failed. **Avinash Lakshman**, one of the authors of Amazon's Dynamo paper, and **Prashant Malik** built **Cassandra** for it. They combined Dynamo's way of spreading and copying data across machines with the row-and-column data model of Google's **Bigtable**. Facebook released it as open source in 2008, and it became a top-level **Apache** project in 2010.

### The ring, tokens and replicas

A Cassandra **cluster** is a group of equal **nodes**. There is no primary: any node can accept any request and act as the **coordinator** for it.

Each row belongs to a **partition**, identified by its **partition key**. Cassandra hashes the partition key into a number called a **token**. Every node owns some ranges of tokens, so the token decides where a partition lives. The **replication factor** (RF) says how many nodes hold a copy, and `NetworkTopologyStrategy` sets it per data centre.

```text
   Replication factor 3, one data centre, 6 nodes

                  token = hash(partition key)
                            │
                 ┌──────────┴──────────┐
                 ▼                     │
         ┌──── node A ────┐            │
     node F              node B  ◄── replica 1 (owns the token range)
       │                    │
     node E              node C  ◄── replica 2 (next node on the ring)
         └──── node D ────┘     ◄── replica 3 (next again)

   client ──► any node (coordinator) ──► sends the write to B, C and D
```

### Consistency levels

For every read and write, the client chooses a **consistency level**: how many replicas must answer before the coordinator replies.

| Level | Replicas that must answer (RF = 3) | Trade-off |
|---|---|---|
| `ONE` | 1 | Fastest, most available, may read stale data |
| `QUORUM` | 2 (a majority across all data centres) | Balanced |
| `LOCAL_QUORUM` | 2 in the coordinator's data centre | The usual choice for multi-region apps |
| `EACH_QUORUM` | A majority in every data centre (writes) | Strong across regions, slow |
| `ALL` | 3 | Fails if any replica is down |

The rule to remember: if **R + W > RF**, every read overlaps with the latest write on at least one replica, so reads see the newest data. With RF = 3, writing and reading at `QUORUM` gives 2 + 2 > 3.

> **Difference:** **Consistency `ONE` vs `QUORUM`.** At **`ONE`** a write is acknowledged as soon as one replica stores it, and a read returns whatever one replica has. This is fast and keeps working when two of three replicas are down, but a read may miss a recent write. At **`QUORUM`** a majority must answer, so reads that also use `QUORUM` always see acknowledged writes, at the cost of some latency and lower tolerance for failed nodes. Use `LOCAL_QUORUM` for data users must see straight away, and `ONE` for high-volume data where a second of staleness is fine, such as metrics.

When a replica is down, the coordinator stores a **hint** and replays the write when the node returns. **Read repair** fixes stale replicas noticed during reads, and a regular **repair** job (`nodetool repair`) compares replicas in the background.

### The write path: why writes are cheap

```text
  write ──► commit log (append to disk, for crash recovery)
        └─► memtable (sorted, in memory) ── when full ──► SSTable on disk
                                                         (immutable file)

  read  ──► memtable + several SSTables, merged; bloom filters skip files
            that cannot contain the key

  compaction (background): merge SSTables, keep newest values, drop old ones
```

Cassandra never updates data in place. A write appends to a log and to memory, then later becomes a new immutable file called an **SSTable**. This design, a **log-structured merge tree** (LSM tree), makes writes very fast. The cost moves to reads, which may need to merge several files, and to **compaction**, the background work that merges files. You choose a compaction strategy per table: for example `TimeWindowCompactionStrategy` for time-series data that expires.

A delete is also a write: it stores a marker called a **tombstone**. Tombstones are kept for `gc_grace_seconds` (10 days by default) so every replica learns about the delete, and only then can compaction remove them.

> **Common mistake:** Using Cassandra as a work queue: insert a job, read it, delete it. Every delete leaves a tombstone, and a read of "the oldest jobs" must step over thousands of tombstones before it finds a live row, which makes queries slow and can make them fail. Use Redis streams, a message broker or a database table with `SKIP LOCKED` (Chapter 29) for queues; use Cassandra for data you append and mostly keep.

### Data modelling in CQL

**CQL** (Cassandra Query Language) looks like SQL, but the rules are different. You design **one table per query**, and the primary key decides what you can ask.

```sql
CREATE KEYSPACE IF NOT EXISTS delivery
  WITH replication = {'class': 'NetworkTopologyStrategy', 'datacenter1': 1};

-- Chat between rider and customer: "latest messages of one order"
CREATE TABLE IF NOT EXISTS delivery.order_messages (
  order_id   text,
  sent_at    timeuuid,         -- time-based UUID: unique and ordered by time
  sender     text,
  body       text,
  PRIMARY KEY ((order_id), sent_at)
) WITH CLUSTERING ORDER BY (sent_at DESC)
  AND default_time_to_live = 2592000;   -- 30 days, then rows expire
```

In `PRIMARY KEY ((order_id), sent_at)`:

- `order_id` in the inner brackets is the **partition key**. All messages of one order live in one partition, on the same replicas.
- `sent_at` is a **clustering column**. Inside the partition, rows are stored sorted by it, newest first here.

> **Difference:** **Partition key vs clustering column.** The **partition key** decides **which nodes** store a row, and every efficient query must give it with `=`. A **clustering column** decides the **order of rows inside** a partition, and queries may use ranges on it (`sent_at > ...`) and read it in either direction. Choose the partition key from "what do I always know when I query", and clustering columns from "how do I want the results sorted and sliced".

Partitions must not grow forever. A chat partition per order is naturally small. A GPS table for a tracking app is not, so you add a **time bucket** to the partition key:

```sql
-- One partition per device per day keeps every partition bounded
CREATE TABLE IF NOT EXISTS nox.positions_by_device_day (
  device_id   text,
  day         date,
  recorded_at timestamp,
  lat         double,
  lng         double,
  speed_kmh   float,
  PRIMARY KEY ((device_id, day), recorded_at)
) WITH CLUSTERING ORDER BY (recorded_at DESC)
  AND compaction = {'class': 'TimeWindowCompactionStrategy',
                    'compaction_window_unit': 'DAYS', 'compaction_window_size': 1}
  AND default_time_to_live = 7776000;   -- keep 90 days

SELECT recorded_at, lat, lng FROM nox.positions_by_device_day
WHERE device_id = 'dev-551' AND day = '2026-12-01'
  AND recorded_at >= '2026-12-01 08:00:00+0000'
LIMIT 100;
```

> **Real-world example:** **NOX** receives a GPS point from every device every few seconds, all day, across the country. In PostgreSQL that is one ever-growing table (Chapter 29 used partitioning to cope). If NOX grew to hundreds of thousands of devices, the raw points could move to Cassandra or ScyllaDB in the table above: each device-day is one bounded partition, a supervisor's "route of device 551 today" is a single-partition read, writes spread evenly over the cluster because device IDs are many, and the 90-day TTL plus time-window compaction drop old data cheaply. Users, organisations and alerts stay in PostgreSQL, where joins and constraints matter.

Queries that do not give the full partition key are rejected:

```text
cqlsh> SELECT body FROM delivery.order_messages WHERE sender = 'rider:7';
InvalidRequest: Error from server: code=2200 [Invalid query] message="Cannot
execute this query as it might involve data filtering and thus may have
unpredictable performance. If you want to execute this query despite the
performance unpredictability, use ALLOW FILTERING"
```

> **Common mistake:** Adding `ALLOW FILTERING` to make that error go away. It tells Cassandra to read many partitions, possibly on every node, and throw most rows away. It works on your laptop with ten rows and collapses in production. If you need messages by sender, create a second table, `messages_by_sender`, and write to both tables (Cassandra's batches can keep the two writes together). Cassandra 5.0 added **Storage-Attached Indexes** (SAI), which make secondary indexes far more practical, but a query that names the partition key is still the fast path.

Two more CQL features to know:

- **Lightweight transactions**: `INSERT ... IF NOT EXISTS` or `UPDATE ... IF status = 'PLACED'` run a consensus round (Paxos) between replicas, so they are correct but several times slower than normal writes. Use them rarely, for example to claim a unique username.
- **Counters**: a `counter` column type for distributed increments, with its own limitations (no TTL, cannot mix with normal columns).

### Running Cassandra and ScyllaDB with Docker

```bash
# Cassandra 5 (needs about 2 GB of RAM; the first start takes a minute)
docker run -d --name cassandra -p 9042:9042 \
  -e MAX_HEAP_SIZE=512M -e HEAP_NEWSIZE=128M cassandra:5
docker exec -it cassandra nodetool status    # wait for "UN" (Up, Normal)
docker exec -it cassandra cqlsh

# ScyllaDB, CQL-compatible, limited to one CPU core for a laptop
docker run -d --name scylla -p 9043:9042 scylladb/scylla \
  --smp 1 --memory 750M --overprovisioned 1
docker exec -it scylla cqlsh
```

### Using it from Node.js

```bash
npm install cassandra-driver
```

```typescript
// order-chat.ts
import cassandra from 'cassandra-driver';

const client = new cassandra.Client({
  contactPoints: [process.env.CASSANDRA_HOST ?? '127.0.0.1:9042'],
  localDataCenter: 'datacenter1',      // must match the data centre name of the cluster
  keyspace: 'delivery',
});
await client.connect();

const { TimeUuid } = cassandra.types;
const { localQuorum } = cassandra.types.consistencies;
const insert = 'INSERT INTO order_messages (order_id, sent_at, sender, body) VALUES (?, ?, ?, ?)';

// prepare: true sends the query once, then only the values, with type checking
await client.execute(insert, ['o-1001', TimeUuid.now(), 'rider:7', 'Reached the gate'],
  { prepare: true, consistency: localQuorum });
await client.execute(insert, ['o-1001', TimeUuid.now(), 'customer:c-88', 'Coming down'],
  { prepare: true, consistency: localQuorum });

// One partition, newest first (the clustering order), at most 20 rows
const rs = await client.execute(
  'SELECT sender, body FROM order_messages WHERE order_id = ? LIMIT 20',
  ['o-1001'],
  { prepare: true, consistency: localQuorum },
);
for (const row of rs.rows) console.log(row.sender, '-', row.body);
await client.shutdown();
```

```text
customer:c-88 - Coming down
rider:7 - Reached the gate
```

Always use `prepare: true` with `?` placeholders. Like parameterised SQL, it prevents CQL injection, and the driver can route each request straight to a replica that owns the partition.

### ScyllaDB

**ScyllaDB** is a reimplementation of Cassandra in C++. It speaks CQL and uses the same drivers and data modelling, but it splits each server into one independent shard per CPU core and has no Java garbage collector, which gives it lower and steadier latency on the same hardware. It also offers an API compatible with DynamoDB.

> **Difference:** **Cassandra vs ScyllaDB.** **Apache Cassandra** is written in Java, run by the Apache Software Foundation, and has the largest community and tooling. **ScyllaDB** is written in C++, is developed mainly by the company ScyllaDB, keeps CQL and driver compatibility, and is designed to use every CPU core with less tuning and fewer pauses. Data models and queries move between them almost unchanged. Choose by operations: the team's experience, the hosting or managed service you can get, and measured latency for your workload.

> **From the past:** In March 2023 **Discord** published an engineering post called "How Discord Stores Trillions of Messages". Years earlier it had moved its messages from MongoDB to Cassandra, as a 2017 post described. By 2022 the Cassandra cluster had grown to 177 nodes holding trillions of messages, and on-call engineers were fighting unpredictable latency. Partitions were keyed by channel and a time bucket, so a very busy channel became a **hot partition** that slowed down every query touching its nodes, and Java garbage-collection pauses added more delay. Discord moved to **ScyllaDB**, ending with 72 nodes, and placed new data services written in Rust in front of the database. These services combined identical requests for the same channel into one database query. The lesson: a partition key that is fine on average can still create hot spots when a few keys are far more popular than the rest, so measure the busiest keys, not only the average.

> **Looking ahead:** Cassandra 5.0, released in 2024, added Storage-Attached Indexes, a vector type with similarity search, and a new unified compaction strategy, which brings it closer to general-purpose use. The project is also working on general **ACID transactions** across partitions, based on a protocol called **Accord**, planned for a future major release. Expect wide-column stores to keep adding indexing, vector search and transactions, while keeping their main strength of huge, cheap, multi-region writes. What to learn now: partition-key design, consistency levels and the R + W > RF rule, and the LSM write path, which you will also find in ScyllaDB, RocksDB, many time-series databases and parts of DynamoDB-style systems.

> **In one line:** Cassandra and ScyllaDB spread partitions over a leaderless ring of replicas, write cheaply through an LSM tree, let each query choose its consistency level, and demand one table per query with bounded partitions.

## 36.13 Comparing the databases

| | Redis / Valkey | SQLite / libSQL | Firestore | DynamoDB | Cassandra / ScyllaDB |
|---|---|---|---|---|---|
| Model | Key to data structure | Relational tables | Documents in collections | Items by partition + sort key | Rows in partitions, sorted by clustering columns |
| Where it runs | Your server or managed | Inside your process; libSQL also as a server | Google Cloud, serverless | AWS, serverless | Your cluster or managed |
| Query style | Commands per type | Full SQL | Indexed filters, no joins | Get, Query by key, Scan | CQL by partition key |
| Consistency | Single node strong; replicas async | Strong (one writer) | Strong | Eventual by default, strong per read | Tunable per query |
| Transactions | MULTI/EXEC, Lua | Full ACID | Yes, limited in size | Up to 100 items | Lightweight transactions only |
| Scale | RAM of one node, or Cluster | One machine | Automatic | Automatic | Add nodes, many regions |
| Cost model | Server memory | Free | Per document read, write and delete | Per request or per capacity unit | Servers and operations staff |
| Local Docker | `redis:8`, `valkey/valkey:9` | none needed; `libsql-server` | Cloud CLI emulator image | `amazon/dynamodb-local` | `cassandra:5`, `scylladb/scylla` |
| Typical uses | Cache, sessions, rate limits, leaderboards, queues | Mobile, desktop, tests, small servers, edge | Live mobile and web apps | Carts, orders, device state on AWS | Messages, feeds, time series, IoT |

### A decision guide

```text
 Is the data the system of record, with relations, reports or money?
   └─ yes ─► PostgreSQL (Chapters 27-31). Add other stores beside it.
   └─ no / it is extra:
        Small, hot, short-lived, read by key (sessions, OTPs, counters)?
          └─► Redis or Valkey
        Must live inside one app or device, or work offline?
          └─► SQLite (libSQL/Turso if many instances need it)
        A mobile or web app that needs live sync and you accept Google?
          └─► Firestore
        On AWS, huge scale, access patterns known and stable?
          └─► DynamoDB
        Endless writes (messages, events, GPS), many nodes or regions?
          └─► Cassandra or ScyllaDB
```

> **Key idea:** Most real systems use more than one store, a design called **polyglot persistence**. Each extra database is another thing to run, back up, secure, monitor and keep consistent. Add one only for an access pattern your main database handles badly, and decide in advance which store holds the truth for each piece of data.

## 36.14 Putting it all together: a food delivery backend with four stores

Here is how a food delivery app could combine the databases from this chapter. PostgreSQL stays the system of record. Each other store does one job.

```text
 Customer app      Restaurant tablet       Rider app (Flutter)
      │                   │               ┌──────────────────────┐
      │                   │               │ SQLite: outbox of    │
      │                   │               │ status updates and   │
      │                   │               │ GPS while offline    │
      ▼                   ▼               └──────────┬───────────┘
 ┌──────────────────────────────────────────────────▼─────────────┐
 │              NestJS API  +  Socket.IO  +  workers              │
 └───┬────────────────┬──────────────────────┬────────────────────┘
     ▼                ▼                      ▼
 PostgreSQL        Redis                  Cassandra
 orders, menus,    rider GEO set,         order chat,
 payments,         rate limits, OTPs,     GPS points per
 restaurants       sessions, order        rider per day
 (truth)           events stream
```

| Step | What happens | Store |
|---|---|---|
| 1 | Customer logs in; OTP stored for 5 minutes; OTP requests rate-limited | Redis |
| 2 | Customer places an order in one SQL transaction with its payment record | PostgreSQL |
| 3 | The API adds `order placed` to a Redis stream; a worker finds the nearest free riders with `GEOSEARCH` | Redis |
| 4 | The rider accepts; a conditional `UPDATE ... WHERE status = 'PLACED'` makes sure only one rider wins | PostgreSQL |
| 5 | Rider and customer chat about the gate number | Cassandra (`order_messages`) |
| 6 | The rider app records GPS every few seconds and status changes in SQLite, then sends them in batches | SQLite on the phone |
| 7 | The server stores raw GPS points and updates the rider's position in the GEO set | Cassandra and Redis |
| 8 | Delivery confirmed; the order is closed in PostgreSQL and the stream entry is acknowledged | PostgreSQL and Redis |

The local development setup runs all of them with Docker Compose (Chapter 33):

```yaml
# docker-compose.yml
services:
  postgres:
    image: postgres:17
    environment:
      POSTGRES_USER: app
      POSTGRES_PASSWORD: ${POSTGRES_PASSWORD:?set it in .env}   # never commit it
      POSTGRES_DB: delivery
    ports: ["5432:5432"]
    volumes: [pg-data:/var/lib/postgresql/data]

  redis:
    image: redis:8
    # AOF on, and never evict: Redis holds streams and rate limits here
    command: ["redis-server", "--appendonly", "yes", "--maxmemory-policy", "noeviction"]
    ports: ["6379:6379"]
    volumes: [redis-data:/data]

  cassandra:
    image: cassandra:5
    environment:
      MAX_HEAP_SIZE: 512M      # keep the JVM small on a laptop
      HEAP_NEWSIZE: 128M
    ports: ["9042:9042"]
    volumes: [cassandra-data:/var/lib/cassandra]
    healthcheck:               # the API waits until cqlsh can connect
      test: ["CMD", "cqlsh", "-e", "DESCRIBE KEYSPACES"]
      interval: 15s
      retries: 10

volumes:
  pg-data:
  redis-data:
  cassandra-data:
```

Put `POSTGRES_PASSWORD` in a `.env` file, run `docker compose up -d`, wait until `docker compose ps` shows Cassandra as healthy, then load the CQL schema with `docker compose exec cassandra cqlsh -f <file>`.

On AWS, the same design could swap PostgreSQL's live order rows for the DynamoDB single-table model of section 36.11, keep payments in a relational database, and replace self-run Cassandra with a managed Cassandra-compatible service. The rules do not change: write down the access patterns, give each store one clear job, and know which store holds the truth.

> **Common mistake:** Writing to two databases in a row and assuming both writes happened. If the API saves the order in PostgreSQL and then crashes before adding the stream entry to Redis, no rider is ever notified. The standard fix is the **outbox pattern**: write the event to an `outbox` table **in the same PostgreSQL transaction** as the order, and let a worker copy outbox rows to Redis and mark them sent. The rider app's SQLite outbox in step 6 uses the same idea on the phone.

## Chapter summary

- Choose a database by writing down access patterns first: the key you look up by, how often, how correct the answer must be, and how much data there is.
- Redis and Valkey keep data structures in memory. Strings, hashes, lists, sets, sorted sets, streams and geo sets each make one kind of operation fast, and every command is atomic.
- TTLs, the `maxmemory-policy` and RDB/AOF persistence decide whether Redis acts as a disposable cache or a trustworthy store. Queues and sessions need `noeviction` and persistence.
- Pub/sub broadcasts without storing; streams with consumer groups store events until they are acknowledged. Lua scripts make "check, then change" atomic. Redis locks speed things up but do not guarantee correctness.
- SQLite is a full SQL database inside your process. Use WAL mode, `foreign_keys=ON`, a busy timeout and STRICT tables; never put it on a network file system; back it up with `.backup` or `VACUUM INTO`.
- libSQL is an open fork of SQLite with a server and replicas, and Turso hosts it, so SQLite-style data can serve many instances and edge regions.
- Firestore stores documents in collections and syncs them live to apps. Every query uses an index, there are no joins, security rules protect client access, the Admin SDK bypasses them, and billing per document read rewards careful listeners and pagination.
- DynamoDB stores items under a partition key and optional sort key. `GetItem` and `Query` are cheap, `Scan` reads everything, conditions and transactions protect correctness, and single-table design with GSIs answers each planned access pattern with one query.
- Cassandra and ScyllaDB spread partitions over a leaderless ring, write cheaply through an LSM tree, and let each query choose a consistency level. Design one table per query, keep partitions bounded with time buckets, and avoid `ALLOW FILTERING` and queue-like deletes.
- Real systems combine stores. Keep PostgreSQL or another clear system of record, give every other store one job, and use the outbox pattern when one action must reach two stores.

## Key terms

| Term | Simple meaning |
|---|---|
| Access pattern | One specific way the app reads or writes data, such as "a customer's last 20 orders" |
| System of record | The store that holds the true, authoritative copy of some data |
| Key-value store | A database that stores values under keys and finds them by exact key |
| Redis | An in-memory server of data structures such as hashes, lists and sorted sets |
| TTL | Time to live: how long until a key or item deletes itself |
| Eviction policy | The rule Redis uses to delete keys when memory is full |
| RDB | A periodic binary snapshot of all Redis data |
| AOF | Append-only file: a log of every Redis write, replayed on restart |
| Stream | An append-only Redis log whose entries consumer groups read and acknowledge |
| Pub/sub | Publish/subscribe messaging that delivers only to current listeners and stores nothing |
| Lua script | Code that runs inside Redis as one atomic command |
| Embedded database | A database that runs as a library inside your program, such as SQLite |
| WAL mode | SQLite journaling where changes are appended to a log so readers and a writer work together |
| STRICT table | A SQLite table that rejects values of the wrong type |
| libSQL | An open-source fork of SQLite with a network server and replication |
| Security rules | Firestore's server-side checks on every read and write from client apps |
| Partition key | The key that decides which partition (and servers) store an item or row |
| GSI | Global secondary index: a copy of items organised by different keys |
| Condition expression | A rule that a DynamoDB write must satisfy, or it is rejected |
| Single-table design | Storing several entity types in one DynamoDB table so related items share a partition |
| Hot partition | One partition that receives far more traffic than the others |
| Clustering column | A Cassandra key column that orders rows inside a partition |
| Consistency level | How many Cassandra replicas must answer a read or write |
| Tombstone | A marker that records a delete in Cassandra until compaction removes it |
| Outbox pattern | Writing an event in the same transaction as the data, then sending it later |
| Polyglot persistence | Using several kinds of databases in one system, each for what it does best |

## Exercises

1. Write an access-pattern table (pattern, read or write, frequency, lookup key) for the appointments part of a hospital app. Decide which patterns PostgreSQL should serve and which, if any, suit Redis.
2. Run Redis 8 in Docker. In `redis-cli`, build a "recently viewed products" list that keeps only the last 5 items per user, and a sorted set of the 3 most viewed products. Write down every command you used.
3. Start Redis with `--appendonly yes`, write ten keys, stop the container with `docker kill` and start it again. Are the keys there? Repeat without AOF and with a fresh volume, and explain the difference.
4. Build a stream `orders:events` with two consumer groups, `notifier` and `analytics`, in Python. Show that each group receives every event, and that within one group two workers share the events.
5. Change the sliding-window limiter in section 36.6 so that it returns how many requests are left and how many milliseconds until the next one is allowed.
6. Create a SQLite database for a rider's offline outbox. Insert 10,000 rows first in autocommit mode, then inside one transaction, and time both. Explain the result.
7. Open the same SQLite file from two Python processes, one writing in a loop and one reading in a loop. Try it with the default journal and then with WAL mode, and with and without `busy_timeout`. Record which errors appear.
8. Run the Firestore emulator. Model a school LMS course with announcements, assignments and submissions. Write security rules that let students read announcements, create only their own submissions and never edit grades, and test them with `@firebase/rules-unit-testing`.
9. In DynamoDB Local, extend the `Delivery` table with a sparse GSI of active deliveries per rider. Write the Node.js code that assigns a rider (sets `GSI2PK`) and removes it on delivery, and a query that lists a rider's active orders.
10. Add optimistic locking to the order item in exercise 9 with a `version` attribute. Start two scripts that update the same order at the same time and show that one of them gets `ConditionalCheckFailedException` and retries.
11. In Cassandra, design a table for a ride-hailing app's trip chat and a second table for "all chats of a driver this week". Write both inserts as a logged batch, and explain why you did not use `ALLOW FILTERING`.
12. Using the Compose file from section 36.14, implement the outbox pattern: an order and its outbox row in one PostgreSQL transaction, and a worker that moves outbox rows into a Redis stream and marks them sent. Kill the worker mid-way and show that no event is lost. Explain why an event can still reach the stream twice, and how the consumer should handle duplicates.

## Interview questions

> **Interview:** When would you use Redis as a primary database, and what would you configure differently from a cache?

I would use Redis as the primary store only for data that is small, accessed by key, and either short-lived or easy to rebuild, such as sessions, rate-limit counters, OTP codes, live leaderboards and queues. For a cache, I set `allkeys-lru` or `allkeys-lfu`, give every key a TTL, and accept that losing everything only makes the app slower. As a primary store I would set `maxmemory-policy noeviction` so nothing is silently deleted, turn on AOF with `appendfsync everysec` plus RDB snapshots copied off the server, run a replica with Sentinel or a managed service for failover, and remember that replication is asynchronous, so a failover can lose the last writes. For anything involving money or legal records, the truth would still live in PostgreSQL.

> **Interview:** How would you implement a rate limiter with Redis, and what is the difference between a fixed and a sliding window?

A fixed window keeps one counter per user per time window, for example `rl:<user>:<minute>`, increments it with `INCR`, sets `EXPIRE` on it, and rejects the request when the count passes the limit. It uses very little memory but allows a burst of up to twice the limit around the boundary between two windows. A sliding window stores each request's timestamp in a sorted set, removes entries older than the window with `ZREMRANGEBYSCORE`, counts the rest with `ZCARD`, and adds the new request only if the count is below the limit. Those steps must run atomically, so I put them in a Lua script. It is smoother and fairer but uses memory per request. For OTP or login endpoints I would combine limits per phone number and per IP address.

> **Interview:** What is the difference between Redis pub/sub and Redis streams?

Pub/sub delivers each message to the clients subscribed at that moment and stores nothing, so an offline subscriber or a crashed worker simply misses it. Streams are an append-only log: entries stay until trimmed, consumers can read from any ID, and consumer groups share entries among workers and keep a pending list until each entry is acknowledged with `XACK`, so another worker can claim unfinished entries with `XAUTOCLAIM`. I use pub/sub for live fan-out where loss is acceptable, such as the Socket.IO adapter or a "refresh" signal, and streams or a job library like BullMQ when every message must be processed.

> **Interview:** When is SQLite a good choice for a production backend, and what settings would you use?

SQLite is a good choice when one machine owns the data and the write rate is moderate: a single-server web app or API, an internal tool, an edge function with libSQL, and of course mobile and desktop apps. It has no network latency and no server to operate. I would enable WAL mode so readers and the writer do not block each other, set `synchronous=NORMAL`, turn on `foreign_keys` on every connection, set a `busy_timeout`, and use STRICT tables. I would keep transactions short, because there is only one writer at a time, keep the file on a local disk, never a network file system, and back it up with the online backup API or a tool like Litestream. If several servers need to write to the same data, I would move to PostgreSQL or libSQL.

> **Interview:** A Firestore bill has suddenly grown. How would you find the cause, and what are common reasons?

I would start with the usage dashboard and Cloud Monitoring to see whether reads, writes or deletes grew, and when, and then match that time to releases or traffic. Common causes are listeners on whole collections without `limit()`, listeners created inside a widget's `build()` or a React render so they are recreated many times, pagination with `offset`, counting documents by reading them all, security rules that call `get()` on every request, admin dashboards that load entire collections, and loops in Cloud Functions or crawlers that trigger themselves. The fixes are limited, stable listeners, cursors, `count()` aggregations or counter fields, custom claims instead of rule lookups, and hard limits on automated jobs. I would also add budget alerts, knowing they warn but do not stop spending.

> **Interview:** Explain partition keys and sort keys in DynamoDB, and how you would model "a customer's orders, newest first".

The partition key is hashed to choose the partition that stores an item, and all items with the same partition key form an item collection stored together and ordered by the sort key. `GetItem` needs the full key, and `Query` needs one partition key value plus optional conditions on the sort key, such as `begins_with` or `BETWEEN`. For a customer's orders I would use `PK = CUSTOMER#<id>` and `SK = ORDER#<ISO timestamp>#<orderId>`, then query with `begins_with(SK, 'ORDER#')` and `ScanIndexForward: false` to get the newest first, with a `Limit` and `LastEvaluatedKey` for pages. To show a restaurant's orders as well, I would write `GSI1PK = RESTAURANT#<id>` and `GSI1SK = ORDER#<timestamp>` on the same item and query the GSI.

> **Interview:** What is single-table design, and when would you avoid it?

Single-table design stores several entity types in one DynamoDB table with generic keys such as `PK` and `SK`, so that items the app reads together share a partition key and come back in one `Query`, and it uses overloaded GSIs for other access patterns. It removes the need for joins, keeps latency predictable at any scale, and often lowers cost. Its price is that you must know your access patterns in advance; a new question can need a new GSI or a migration that rewrites keys, and the data is harder to explore by hand. I would avoid it for early products whose requirements are still changing, for reporting-heavy or admin tools, and for teams new to DynamoDB, where PostgreSQL or a few simple tables are easier.

> **Interview:** In Cassandra, what does QUORUM mean, and how do you get reads that always see the latest write?

QUORUM means a majority of the replicas for that partition must respond: with a replication factor of 3, two replicas. A write at QUORUM is acknowledged once two replicas have stored it, and a read at QUORUM returns once two replicas answered, using the newest value by timestamp. If the number of replicas read (R) plus the number written (W) is greater than the replication factor, every read overlaps with every acknowledged write on at least one replica, so QUORUM for both reads and writes gives read-your-writes behaviour. In multi-region clusters I would usually use `LOCAL_QUORUM`, which gives the same guarantee within one data centre without waiting for other regions.

> **Interview:** How would you design a Cassandra table for chat messages, and what problems do you need to avoid?

I would design it from the query "latest messages in a conversation": partition key `conversation_id`, plus a time bucket such as the month if conversations can be very long, and a clustering column `message_id` as a timeuuid in descending order, so reading the latest page is one sequential slice of one partition. The main problems are unbounded partitions, which I prevent with buckets; hot partitions from very busy conversations, which I watch and may handle with request coalescing or caching, as Discord did; tombstones from frequent deletes or edits; and queries on other columns, which need their own tables written at the same time, not `ALLOW FILTERING`. I would use prepared statements and `LOCAL_QUORUM` for both reads and writes.
