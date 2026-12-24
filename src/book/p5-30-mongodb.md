# Chapter 30: MongoDB

Not every piece of data fits neatly into rows and columns. A scam message analysed by ScamShield AI carries the original text, a detected language, a list of suspicious phrases, a model verdict, a confidence score and sometimes a list of links, each with its own extra details. A NOX device sends thousands of GPS points a day. A product catalogue has phones with screen sizes and shirts with collar types. You can store all of this in PostgreSQL, and often you should. But there is a second family of databases built around a different idea: store each record as a self-contained **document**, shaped like the JSON your API already sends and receives.

**MongoDB** is the most widely used database in that family. Many job adverts for Node.js developers ask for it, many tutorials and starter kits use it (the "MERN" stack is MongoDB, Express, React and Node), and MongoDB Atlas is one of the quickest ways to get a free cloud database. Even if PostgreSQL remains your main database, you will meet MongoDB in client projects, in legacy code, in interviews and in AI work, where Atlas Vector Search is a common choice for storing embeddings.

This chapter takes you from the first document to production design. You will install MongoDB, talk to it in `mongosh`, write every kind of query, build indexes (including the geospatial index that powers a BloodBridge-style "donors within 10 km" search), master the aggregation pipeline, design schemas the MongoDB way, and connect it to NestJS with Mongoose and to Prisma. We finish with an honest comparison with PostgreSQL so you can choose the right tool for each project.

**What you will learn in this chapter**

- What problem NoSQL databases solved, and where MongoDB came from
- The document model: databases, collections and documents
- BSON, its data types, and how an `ObjectId` is built
- Installing MongoDB (Docker, Linux, Atlas) and using `mongosh`
- CRUD in depth: `insertOne`, `insertMany`, `find`, projections, update operators (`$set`, `$inc`, `$push`, `$pull`, and more), upserts and deletes
- Query operators for comparisons, logic, arrays and nested fields
- Indexes: single-field, compound, multikey, text, `2dsphere` geospatial and TTL, and how to read `explain()`
- The aggregation pipeline in depth: `$match`, `$group`, `$project`, `$lookup`, `$unwind`, `$sort`, `$facet` and friends
- Schema design: embedding vs referencing, one-to-many patterns, the bucket pattern and other patterns
- Schema validation with `$jsonSchema`
- Multi-document transactions, write concern and read concern
- Replica sets and sharding concepts
- The official Node.js driver, Mongoose, and MongoDB in NestJS with `@nestjs/mongoose`
- MongoDB with Prisma
- MongoDB Atlas, security (including NoSQL injection), backups
- MongoDB vs PostgreSQL, and when to choose each

> **Analogy:** Think of a relational database as a set of strict spreadsheets: every row in a sheet has exactly the same columns, and to describe one customer you may need to look across five sheets joined by ID numbers. MongoDB is a filing cabinet. The **cabinet** is a database, each **drawer** is a collection, and each **folder** in a drawer is a document. A folder holds everything about one thing: the customer's details, their addresses and their recent orders, all clipped together. Folders in the same drawer usually look alike, but one folder can contain an extra page without changing the others. We will come back to this cabinet throughout the chapter.

## 30.1 The problem NoSQL solved

> **The problem it solved:** From the 1970s onwards, relational databases built on E. F. Codd's model (Chapter 27, Database Fundamentals and Design) became the default for almost all software. In the 2000s, web companies hit three pains. First, **scale**: a single database server could only grow so big, and splitting relational data across many machines was hard. Second, **change**: products changed every week, and every new field meant a schema migration on a huge table. Third, **mismatch**: developers worked with nested objects in code but had to break them into many tables and join them back together on every request. Google's Bigtable paper (2006) and Amazon's Dynamo paper (2007) showed other ways to store data at scale, and a wave of "NoSQL" databases followed. MongoDB was created by the company 10gen, founded in 2007 by Dwight Merriman, Eliot Horowitz and Kevin Ryan, who had built the advertising platform DoubleClick and felt these pains first hand. MongoDB was released as open source in 2009. The name comes from "humongous". 10gen renamed itself MongoDB Inc. in 2013.

"NoSQL" is a loose label. It originally meant "no SQL" but is now usually read as "not only SQL". It covers four main kinds of database:

| Kind | How data is stored | Examples | Typical use |
|---|---|---|---|
| **Document** | JSON-like documents grouped in collections | MongoDB, Firestore, CouchDB | General app data with nested, varied shapes |
| **Key-value** | A value looked up by a single key | Redis, DynamoDB (also document-like), Memcached | Caches, sessions, counters, queues |
| **Wide-column** | Rows with flexible, very many columns, partitioned by key | Cassandra, ScyllaDB, HBase | Huge write-heavy data such as event logs |
| **Graph** | Nodes and the edges between them | Neo4j, Amazon Neptune | Social networks, recommendations, fraud rings |

MongoDB is a **document database**. It answers the three pains like this:

- **Change:** a collection does not force one shape on its documents. Adding a field to new documents needs no migration.
- **Mismatch:** a document can contain nested objects and arrays, so one API object can be stored and loaded as one document, without joins.
- **Scale:** MongoDB was designed from the start to copy data across servers (**replica sets**) and to split data across servers (**sharding**).

> **Common mistake:** Believing that "schemaless" means "no schema". Your data always has a schema; the only question is where it is enforced. In PostgreSQL the database enforces it. In MongoDB you enforce it in your application (Mongoose schemas, DTOs, Zod) and, optionally, in the database with schema validation (section 30.14). Teams that enforce it nowhere end up with fields called `phone`, `phoneNumber` and `mobile` in the same collection.

> **Note:** MongoDB is not "the opposite" of PostgreSQL any more. MongoDB gained multi-document ACID transactions, joins (`$lookup`) and schema validation. PostgreSQL gained `JSONB` columns that store and index documents. The two now overlap a lot, which is why section 30.25 compares them carefully.

> **In one line:** NoSQL databases traded some of the strictness of relational databases for flexible shapes and easier horizontal scaling, and MongoDB is the leading document database in that family.

> **Looking ahead:** The line between document and relational databases keeps getting thinner. PostgreSQL handles JSON well, and MongoDB has added multi-document transactions, schema validation and joins with `$lookup`. Projects that speak the MongoDB protocol on top of PostgreSQL, such as FerretDB, add to the overlap. Expect the choice between them to depend less on features and more on the shape of your queries, your team's skills and how you will run the database in production. What to learn now: learn both models well enough to explain, for a given app, which one fits and why.

## 30.2 The document model

### Databases, collections and documents

MongoDB organises data in three levels:

```text
MongoDB server (mongod)
│
├── database: bloodbridge                 <- the filing cabinet
│   ├── collection: donors                <- a drawer
│   │   ├── document { _id, name, bloodGroup, location, ... }   <- a folder
│   │   ├── document { _id, name, bloodGroup, phone, ... }
│   │   └── ...
│   ├── collection: requests
│   └── collection: hospitals
│
├── database: scamshield
│   └── collection: scans
│
└── database: admin                       <- built in: users and roles
```

Here is one document in the `donors` collection:

```json
{
  "_id": { "$oid": "6650f1c2a4b9e3d1c8a1b234" },
  "name": "Ayesha Khan",
  "bloodGroup": "O-",
  "phone": "+923001234567",
  "available": true,
  "lastDonatedAt": { "$date": "2026-07-14T09:30:00Z" },
  "location": { "type": "Point", "coordinates": [74.3587, 31.5204] },
  "address": { "city": "Lahore", "area": "Gulberg" },
  "donations": [
    { "at": { "$date": "2026-07-14T09:30:00Z" }, "hospital": "Services Hospital" },
    { "at": { "$date": "2026-03-02T11:00:00Z" }, "hospital": "Jinnah Hospital" }
  ],
  "tags": ["verified", "rare-group"]
}
```

Notice four things:

- Every document has an `_id` field. It is the primary key. If you do not give one, MongoDB creates an `ObjectId` for you.
- `address` is a **nested document** (an object inside the document).
- `donations` is an **array of nested documents**. There is no separate donations table.
- The `{ "$oid": ... }` and `{ "$date": ... }` wrappers are **Extended JSON**, a way of writing BSON types that plain JSON cannot express. You will see them in exports and in Atlas. In `mongosh` you will see `ObjectId("...")` and `ISODate("...")` instead.

### SQL words and MongoDB words

| Relational (PostgreSQL) | MongoDB | Note |
|---|---|---|
| Database | Database | Same idea |
| Table | Collection | A collection does not force columns |
| Row | Document | A document can nest objects and arrays |
| Column | Field | Fields can differ between documents |
| Primary key | `_id` | Always present, always unique |
| Index | Index | Mostly B-tree based, as in PostgreSQL |
| `JOIN` | Embedding, or `$lookup` | You usually embed instead of joining |
| Foreign key | A stored `_id` reference | Not enforced by the database |
| `GROUP BY` | `$group` stage | Part of the aggregation pipeline |
| Transaction | Transaction | Multi-document transactions need a replica set |

> **Difference:** **document vs row.** A row is flat: one value per column, and anything repeating (a donor's donations) must live in another table. A document is a tree: it can hold objects and arrays inside it, so related data that is always read together can live in one place. The price is that data shared by many documents (a hospital's address) may be copied, and copies can drift apart.

> **Analogy:** In the filing cabinet, a donor's folder contains a page for each donation. In the spreadsheet world, donations live in a separate sheet and you match them by donor ID every time you want to see them.

### Limits you should know

- The maximum size of one document is **16 MB**. That is a lot of text, but an array that keeps growing forever (every GPS point a device ever sent) will hit it. Section 30.13 shows how to avoid this.
- Field names cannot start with `$` in normal use, and `.` in names causes confusion with dot notation. Use plain camelCase names.
- Documents can nest up to 100 levels deep. You should never get near that.

> **In one line:** A MongoDB database holds collections, a collection holds documents, and a document is a JSON-like tree with a unique `_id`.

## 30.3 BSON, data types and ObjectId

### What BSON is

MongoDB does not store text JSON. It stores **BSON** ("Binary JSON"), a binary format that looks like JSON to you but adds two things:

1. **More types.** JSON only has strings, numbers, booleans, null, arrays and objects. BSON adds dates, 32-bit and 64-bit integers, high-precision decimals, binary data, `ObjectId` and more.
2. **Speed.** Each value is stored with its type and length, so the server can skip over fields without parsing all the text.

Your driver converts automatically: you write JavaScript objects, the driver sends BSON, and results come back as JavaScript objects.

### The BSON types you will use

| BSON type | `mongosh` example | JavaScript / TypeScript in Node | Use for |
|---|---|---|---|
| String | `"Lahore"` | `string` | Text (UTF-8, so Urdu works) |
| Int32 / Int64 | `5`, `Int32(5)`, `Long("5")` | `number` / `Long` | Whole numbers (`mongosh` stores a whole number that fits in 32 bits as Int32) |
| Double | `3.14`, `Double(1)` | `number` | Numbers with a fraction, or too big for Int32 |
| Decimal128 | `NumberDecimal("19.99")` | `Decimal128` | Money and exact decimals |
| Boolean | `true` | `boolean` | Flags |
| Date | `ISODate("2026-07-14T09:30:00Z")`, `new Date()` | `Date` | Timestamps (stored as UTC milliseconds) |
| ObjectId | `ObjectId("6650...")` | `ObjectId` | IDs |
| Array | `["a", "b"]` | `Array` | Lists |
| Object (embedded document) | `{ city: "Lahore" }` | `object` | Nested data |
| Null | `null` | `null` | Explicitly empty |
| Binary data | `BinData(0, "...")` | `Binary` / `Buffer` | Small files, hashes |

> **Warning:** Never store money as a double. `0.1 + 0.2` is `0.30000000000000004` in binary floating point. Store money as an integer number of the smallest unit (paisa, cents) or as `Decimal128`. This applies to Pillpoint prices just as much as to any shop.

> **Common mistake:** Storing dates as strings such as `"14/07/2026"`. Strings sort alphabetically, so `"02/08/2026"` comes before `"14/07/2026"`, and you cannot use date operators on them. Always store real BSON dates (`new Date()` in Node). Send ISO strings over HTTP, then convert them to `Date` before saving.

### How an ObjectId is built

An `ObjectId` is a 12-byte value, usually shown as 24 hexadecimal characters:

```text
  6650f1c2   a4b9e3d1c8   a1b234
  └──┬───┘   └────┬───┘   └──┬─┘
  4 bytes     5 bytes      3 bytes
  seconds     random       counter
  since 1970  value per    starting at a
  (Unix time) process      random number
```

Because of this design:

- **Any machine can create one without asking the server.** Drivers generate IDs on the client, so there is no central counter and no clash between servers.
- **IDs are roughly ordered by creation time.** Sorting by `_id` is approximately sorting by insertion time.
- **You can read the creation time from the ID.**

```javascript
// In mongosh
const id = ObjectId()            // create a new one
id.getTimestamp()                // ISODate('2026-11-07T16:42:33.000Z')
id.toString()                    // '67...' as a 24-character hex string
ObjectId.isValid("not-an-id")    // false (useful before querying)
```

> **Difference:** **ObjectId vs auto-increment integer vs UUID.** A PostgreSQL `SERIAL`/identity column gives 1, 2, 3 from one central counter: short, but it reveals how many records you have and needs the database to hand it out. A UUID is 16 random bytes: globally unique and unguessable, but not ordered (UUIDv7 fixes that). An ObjectId is 12 bytes, created anywhere, roughly time-ordered, and reveals its creation second. None is a secret: never rely on an ID being hard to guess as a security measure (see IDOR in Chapter 24, NestJS in Production).

> **Common mistake:** Comparing an `ObjectId` with a string. In the shell and the Node driver, `{ _id: "6650f1c2a4b9e3d1c8a1b234" }` finds **nothing**, because a string is not an ObjectId. Convert first: `{ _id: new ObjectId(id) }`. Mongoose converts for you when the schema says the field is an ObjectId, which is one reason people like it.

> **In one line:** BSON is binary JSON with extra types such as dates, decimals and ObjectId, and an ObjectId is a 12-byte, time-ordered ID that any client can generate.

## 30.4 Installing MongoDB and using mongosh

You have three good options. For development, Docker is the cleanest.

### Option 1: Docker (recommended for development)

```bash
# Start MongoDB 8 in the background, with data kept in a named volume
docker run -d --name mongo \
  -p 27017:27017 \
  -e MONGO_INITDB_ROOT_USERNAME=root \
  -e MONGO_INITDB_ROOT_PASSWORD=devpassword \
  -v mongo-data:/data/db \
  mongo:8

docker ps                          # check it is running
docker logs -f mongo               # follow the server log (Ctrl+C to stop following)

# Open the shell inside the container
docker exec -it mongo mongosh -u root -p devpassword
```

The `MONGO_INITDB_ROOT_*` variables create an administrator user the first time the volume is empty. Port `27017` is MongoDB's default port. Chapter 33 (Docker and Docker Compose) explains every flag.

### Option 2: Install on Ubuntu

MongoDB is not in Ubuntu's default `apt` repositories. You add MongoDB's own repository and install the `mongodb-org` package. The exact commands change with each release and Ubuntu version, so copy them from the official "Install MongoDB Community Edition on Ubuntu" page. After installing:

```bash
sudo systemctl start mongod        # start the server (the service is called mongod)
sudo systemctl enable mongod       # start it on every boot
systemctl status mongod            # is it running?
journalctl -u mongod -f            # follow its logs
mongosh                            # connect to localhost:27017
```

On macOS, MongoDB provides a Homebrew tap (`brew tap mongodb/brew`, then `brew install mongodb-community`). On Windows, use the installer or Docker inside WSL 2.

### Option 3: MongoDB Atlas (the cloud)

Atlas is MongoDB's hosted service. It has a free tier that is enough for learning and small projects. Section 30.23 walks through creating a cluster. Atlas gives you a connection string such as:

```text
mongodb+srv://appuser:<password>@cluster0.abcd123.mongodb.net/bloodbridge
```

You can connect to it with `mongosh "<connection string>"`, from Compass, or from your app.

### The pieces of MongoDB

| Program | What it is |
|---|---|
| `mongod` | The database server process (the "d" means daemon) |
| `mongosh` | The MongoDB Shell, an interactive JavaScript shell for talking to the server |
| `mongos` | The router used in sharded clusters (section 30.16) |
| MongoDB Compass | A free desktop GUI for browsing data, building queries and viewing indexes |
| Database Tools | `mongodump`, `mongorestore`, `mongoexport`, `mongoimport` for backups and data moves |

> **Difference:** **`mongod` vs `mongosh`.** `mongod` is the server: it owns the data files and listens on port 27017. `mongosh` is a client, like `psql` is for PostgreSQL. Stopping `mongosh` does nothing to your data; stopping `mongod` takes the database offline. The old shell was called `mongo`; it was replaced by `mongosh`, so ignore tutorials that type `mongo`.

### The connection string

```text
mongodb://root:devpassword@localhost:27017/bloodbridge?authSource=admin
└──┬───┘  └─┬┘ └────┬────┘ └───┬───┘ └─┬─┘ └────┬────┘ └──────┬──────┘
 scheme   user  password     host    port  default db     options

mongodb+srv://appuser:pw@cluster0.abcd123.mongodb.net/bloodbridge
└────┬─────┘
 +srv: look up the real host list in DNS (used by Atlas); no port
```

`authSource=admin` says "the user was created in the `admin` database". The root user from Docker lives there, so you need this option when connecting to another database with it.

> **Common mistake:** A password containing `@`, `:` or `/` breaks the connection string, because those characters have meaning in a URL. Percent-encode them (`@` becomes `%40`) or choose a long password made of letters and digits only.

### Your first mongosh session

`mongosh` is a full JavaScript environment. You can use variables, loops and functions.

```javascript
show dbs                          // list databases (empty ones are hidden)
use bloodbridge                   // switch to (and lazily create) a database
db                                // print the current database name
show collections                  // list collections in the current database

db.donors.insertOne({ name: "Ayesha Khan", bloodGroup: "O-" })
// The database and collection now exist, because they hold data.

db.donors.find()                  // show documents
db.donors.countDocuments()        // how many documents
db.stats()                        // size information for the database
db.donors.drop()                  // delete the whole collection (careful!)

help                              // general help
db.donors.help()                  // help for collection methods
exit                              // leave the shell
```

> **Key idea:** Databases and collections are created **lazily**. `use shop` does not create anything; the database appears the first time you insert a document into one of its collections. This also means a typo such as `db.donrs.insertOne(...)` silently creates a new collection called `donrs`.

> **Try it:** Start MongoDB with Docker, open `mongosh`, run `use practice`, insert one document with your name, then run `show dbs`. Now run `db.dropDatabase()` and `show dbs` again to see it disappear.

> **In one line:** Run the `mongod` server (Docker is easiest), connect with `mongosh` using a `mongodb://` or `mongodb+srv://` connection string, and remember that databases and collections appear when you first write to them.

## 30.5 Create: insertOne and insertMany

CRUD means **C**reate, **R**ead, **U**pdate and **D**elete. In MongoDB each is a method on a collection. We start with creating.

### insertOne

```javascript
use bloodbridge

db.donors.insertOne({
  name: "Ayesha Khan",
  bloodGroup: "O-",
  phone: "+923001234567",
  available: true,
  lastDonatedAt: ISODate("2026-07-14T09:30:00Z"),
  location: { type: "Point", coordinates: [74.3587, 31.5204] }, // [longitude, latitude]
  address: { city: "Lahore", area: "Gulberg" },
  tags: ["verified"],
  createdAt: new Date()
})
// { acknowledged: true, insertedId: ObjectId('6650f1c2a4b9e3d1c8a1b234') }
```

The result tells you the server acknowledged the write and gives you the new `_id`.

### insertMany

```javascript
db.donors.insertMany([
  {
    name: "Bilal Ahmed", bloodGroup: "A+", available: true,
    location: { type: "Point", coordinates: [74.3436, 31.5497] },
    address: { city: "Lahore", area: "Model Town" }, tags: [], createdAt: new Date()
  },
  {
    name: "Sana Malik", bloodGroup: "O-", available: false,
    location: { type: "Point", coordinates: [73.0479, 33.6844] },
    address: { city: "Islamabad", area: "F-7" }, tags: ["verified"], createdAt: new Date()
  },
  {
    name: "Usman Tariq", bloodGroup: "B+", available: true,
    location: { type: "Point", coordinates: [67.0011, 24.8607] },
    address: { city: "Karachi", area: "Clifton" }, tags: ["new"], createdAt: new Date()
  }
])
// { acknowledged: true, insertedIds: { '0': ObjectId('...'), '1': ..., '2': ... } }
```

By default `insertMany` is **ordered**: it stops at the first error (for example a duplicate `_id`), and documents after that point are not inserted. Pass `{ ordered: false }` to keep going and report all errors at the end. This is useful for importing large files where a few bad rows should not stop the rest.

```javascript
db.donors.insertMany(bigArray, { ordered: false })
```

> **Warning:** GeoJSON coordinates are **[longitude, latitude]**, the opposite of how Google Maps shows them ("31.52, 74.35" is latitude first). Swapping them puts Lahore somewhere in the Indian Ocean, and your 10 km radius search silently returns nothing. Write a comment next to every coordinate array, and convert once at the API boundary.

> **In one line:** `insertOne` adds one document and returns its new `_id`; `insertMany` adds many and stops at the first error unless you pass `ordered: false`.

## 30.6 Read: find, filters, projection and cursors

### find and findOne

```javascript
db.donors.find()                              // every document (the shell shows 20 at a time)
db.donors.find({ bloodGroup: "O-" })          // filter: equality match
db.donors.findOne({ name: "Ayesha Khan" })    // first match, or null
db.donors.find({ bloodGroup: "O-", available: true })  // several fields = AND
```

The first argument is the **filter** (also called the query document). A filter `{ field: value }` matches documents where the field equals the value. Several fields in one filter are combined with AND.

### Nested fields: dot notation

To filter on a field inside a nested document, use **dot notation** with quotes:

```javascript
db.donors.find({ "address.city": "Lahore" })        // correct
db.donors.find({ address: { city: "Lahore" } })     // usually WRONG, see below
```

> **Common mistake:** Writing `{ address: { city: "Lahore" } }`. This asks for documents whose `address` is **exactly** the object `{ city: "Lahore" }`, with no other fields and in that order. A donor with `{ city: "Lahore", area: "Gulberg" }` does not match. Use dot notation, `"address.city"`, to match one field inside a nested document.

### Arrays match element by element

When a field is an array, a plain equality filter matches if **any element** equals the value:

```javascript
db.donors.find({ tags: "verified" })            // tags contains "verified"
db.donors.find({ "donations.hospital": "Services Hospital" }) // any donation there
```

### Projection: choose the fields you get back

The second argument is the **projection**. `1` includes a field, `0` excludes it. `_id` is included unless you exclude it.

```javascript
// Only name and bloodGroup (plus _id)
db.donors.find({ available: true }, { name: 1, bloodGroup: 1 })

// Everything except phone and donations
db.donors.find({}, { phone: 0, donations: 0 })

// Only name, without _id
db.donors.find({}, { name: 1, _id: 0 })

// A nested field
db.donors.find({}, { name: 1, "address.city": 1 })

// The last 2 donations only, using $slice on an array
db.donors.find({}, { name: 1, donations: { $slice: -2 } })
```

You cannot mix inclusion and exclusion in one projection (except for `_id`). Projection reduces how much data crosses the network, so use it in APIs, especially for list screens.

> **Difference:** **filter vs projection.** The filter decides **which documents** come back (the rows, in SQL terms: `WHERE`). The projection decides **which fields** of those documents come back (the columns: `SELECT name, blood_group`). `find(filter, projection)` is roughly `SELECT projection FROM collection WHERE filter`.

### Sorting, limiting and skipping

```javascript
db.donors.find({ available: true })
  .sort({ createdAt: -1 })     // -1 = newest first, 1 = oldest first
  .skip(20)                    // skip the first 20 results
  .limit(10)                   // return at most 10
```

The server always applies these in the order sort, then skip, then limit, whatever order you chain them in.

### Cursors

`find()` does not return an array. It returns a **cursor**, a pointer to the result set on the server that fetches documents in batches as you read them. This lets you walk through millions of documents without loading them all into memory.

```javascript
const cursor = db.donors.find({ "address.city": "Lahore" })
while (cursor.hasNext()) {
  const donor = cursor.next()
  print(donor.name)
}

db.donors.find().toArray()                  // load everything into an array (small results only)
db.donors.find().forEach(d => print(d.name))
```

In Node, a cursor is also an async iterable, so `for await (const doc of cursor)` works.

### Counting and distinct values

```javascript
db.donors.countDocuments({ bloodGroup: "O-" })     // exact count for a filter
db.donors.estimatedDocumentCount()                 // fast estimate of the whole collection
db.donors.distinct("address.city")                 // [ 'Islamabad', 'Karachi', 'Lahore' ]
```

> **Difference:** **countDocuments vs estimatedDocumentCount.** `countDocuments(filter)` actually runs the query and counts matches: exact, but it costs as much as the query. `estimatedDocumentCount()` reads collection metadata: instant, but it takes no filter and can be slightly off. Use the estimate for "about 1.2 million scans" on a dashboard, and the exact count for pagination totals on filtered lists.

### Pagination: skip vs range (keyset) pagination

`skip(n)` must walk past `n` documents every time, so page 5,000 is slow. For long lists and infinite scroll, use **range pagination** (also called keyset or cursor pagination): remember the last `_id` (or the last sort value) and ask for the next ones after it.

```javascript
// Page 1
const page = db.scans.find({ userId: uid }).sort({ _id: -1 }).limit(20).toArray()
const lastId = page[page.length - 1]._id

// Page 2: everything older than the last one we saw
db.scans.find({ userId: uid, _id: { $lt: lastId } }).sort({ _id: -1 }).limit(20)
```

This uses an index on `{ userId: 1, _id: -1 }` and is equally fast on page 2 and page 2,000. Chapter 28 (SQL in Depth) shows the same technique in SQL.

> **In one line:** `find(filter, projection)` returns a cursor over matching documents; use dot notation for nested fields, projection to trim fields, and range pagination instead of large `skip` values.

## 30.7 Query operators

Equality is not enough. MongoDB has **query operators**, field names that start with `$`, for every other kind of condition.

### Comparison operators

| Operator | Meaning | Example |
|---|---|---|
| `$eq` | Equal (the default) | `{ bloodGroup: { $eq: "O-" } }` |
| `$ne` | Not equal | `{ status: { $ne: "blocked" } }` |
| `$gt` / `$gte` | Greater than / or equal | `{ age: { $gte: 18 } }` |
| `$lt` / `$lte` | Less than / or equal | `{ lastDonatedAt: { $lte: cutoff } }` |
| `$in` | Equal to any value in a list | `{ bloodGroup: { $in: ["O-", "O+"] } }` |
| `$nin` | Not equal to any value in a list | `{ city: { $nin: ["Quetta"] } }` |

```javascript
// BloodBridge's 90-day cooldown: donors who last donated at least 90 days ago
const cutoff = new Date(Date.now() - 90 * 24 * 60 * 60 * 1000)

db.donors.find({
  bloodGroup: { $in: ["O-", "O+"] },
  available: true,
  age: { $gte: 18, $lte: 60 },          // two conditions on one field = a range
  lastDonatedAt: { $lte: cutoff }
})
```

### Logical operators

```javascript
// $or: at least one condition is true
db.donors.find({ $or: [{ "address.city": "Lahore" }, { tags: "rare-group" }] })

// $and: needed only when you repeat the same field or the same operator
db.donors.find({
  $and: [
    { $or: [{ bloodGroup: "O-" }, { bloodGroup: "O+" }] },
    { $or: [{ available: true }, { tags: "on-call" }] }
  ]
})

// $not: negates an operator expression
db.donors.find({ phone: { $not: /^\+92/ } })   // phone does not start with +92

// $nor: none of the conditions is true
db.donors.find({ $nor: [{ available: false }, { tags: "blocked" }] })
```

> **Common mistake:** Expecting a donor with **no** `lastDonatedAt` field to fail `{ lastDonatedAt: { $lte: cutoff } }`. It does fail, which is right for this query, but `$ne` and `$nin` **do** match documents where the field is missing. `{ status: { $ne: "blocked" } }` returns documents that have no `status` at all. Decide whether missing means "allowed" and write the filter on purpose, for example `{ $or: [{ lastDonatedAt: { $lte: cutoff } }, { lastDonatedAt: { $exists: false } }] }` for first-time donors.

### Element operators

```javascript
db.donors.find({ phone: { $exists: true } })        // the field is present
db.donors.find({ phone: { $exists: false } })       // the field is missing
db.donors.find({ phone: null })                     // field is null OR missing
db.donors.find({ age: { $type: "string" } })        // find bad data: age stored as text
```

### Array operators

```javascript
// $all: the array contains every listed value (in any order)
db.donors.find({ tags: { $all: ["verified", "rare-group"] } })

// $size: the array has exactly this many elements
db.donors.find({ donations: { $size: 0 } })

// $elemMatch: ONE element must satisfy ALL the conditions
db.donors.find({
  donations: { $elemMatch: { hospital: "Services Hospital", at: { $gte: ISODate("2026-01-01") } } }
})
```

> **Difference:** **`$elemMatch` vs dot notation on arrays.** `{ "donations.hospital": "Services Hospital", "donations.at": { $gte: d } }` matches if **some** donation is at Services Hospital and **some** (possibly different) donation is after `d`. `{ donations: { $elemMatch: { hospital: "Services Hospital", at: { $gte: d } } } }` matches only if **one single** donation meets both conditions. When conditions must apply to the same array element, use `$elemMatch`.

### Regular expressions

```javascript
db.donors.find({ name: /^ay/i })                     // starts with "ay", case-insensitive
db.donors.find({ name: { $regex: "khan", $options: "i" } })
```

A regex that starts with `^` and is case-sensitive can use an index. Others scan every value. For real search, use a text index (section 30.10) or Atlas Search (section 30.23).

> **Warning:** Never put raw user input straight into `$regex`. A user could send `.*` to match everything, or a pathological pattern that takes seconds to evaluate (a "ReDoS" attack). Escape special characters first, for example with `input.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")`.

### $expr: compare fields with each other

Normal filters compare a field with a constant. `$expr` lets you use aggregation expressions, so you can compare two fields in the same document:

```javascript
// Blood banks where units in stock are below the minimum level
db.stock.find({ $expr: { $lt: ["$units", "$minUnits"] } })
```

Inside `$expr`, `"$units"` with a dollar sign means "the value of the field `units`".

> **In one line:** Query operators (`$gt`, `$in`, `$or`, `$exists`, `$elemMatch`, `$regex`, `$expr`) are `$`-prefixed keys inside the filter that express conditions beyond simple equality.

## 30.8 Update: operators, arrays and upsert

### The update methods

| Method | What it does |
|---|---|
| `updateOne(filter, update)` | Changes the **first** matching document |
| `updateMany(filter, update)` | Changes **every** matching document |
| `replaceOne(filter, doc)` | Replaces the whole document (except `_id`) |
| `findOneAndUpdate(filter, update, options)` | Changes one document and **returns** it (before or after) |

The second argument of `updateOne` and `updateMany` must use **update operators**. Without them, older shells replaced the whole document; modern drivers refuse.

### Field operators

```javascript
const id = ObjectId("6650f1c2a4b9e3d1c8a1b234")

// $set: set one or more fields (creates them if missing, works on nested paths)
db.donors.updateOne({ _id: id }, { $set: { available: false, "address.area": "DHA" } })

// $unset: remove a field entirely
db.donors.updateOne({ _id: id }, { $unset: { phone: "" } })

// $inc: add to a number (use a negative value to subtract); atomic
db.donors.updateOne({ _id: id }, { $inc: { donationCount: 1 } })

// $mul, $min, $max
db.stock.updateOne({ _id: sid }, { $min: { lowestUnitsSeen: 3 } })  // keep the smaller value

// $rename a field
db.donors.updateMany({}, { $rename: { mobile: "phone" } })

// $currentDate: set a field to the server's current time
db.donors.updateOne({ _id: id }, { $currentDate: { updatedAt: true } })
```

The result tells you what happened:

```javascript
// { acknowledged: true, matchedCount: 1, modifiedCount: 1, upsertedId: null, ... }
```

`matchedCount: 1, modifiedCount: 0` means the document was found but already had those values.

> **Key idea:** Every single-document update in MongoDB is **atomic**. `$inc: { units: -1 }` from 100 concurrent requests subtracts exactly 100, with no lost updates. Never read a value into your code, change it, and write it back (`units = doc.units - 1; $set: { units }`): two requests can read the same value and one change is lost. Let the database do the arithmetic.

### Array operators

```javascript
// $push: append to an array
db.donors.updateOne(
  { _id: id },
  { $push: { donations: { at: new Date(), hospital: "Mayo Hospital" } } }
)

// $push with $each, $sort and $slice: add many, keep only the latest 10
db.donors.updateOne(
  { _id: id },
  {
    $push: {
      donations: {
        $each: [{ at: new Date(), hospital: "Mayo Hospital" }],
        $sort: { at: -1 },   // newest first
        $slice: 10           // keep at most 10 elements: a capped array
      }
    }
  }
)

// $addToSet: add only if not already present (a set, no duplicates)
db.donors.updateOne({ _id: id }, { $addToSet: { tags: "verified" } })
db.donors.updateOne({ _id: id }, { $addToSet: { tags: { $each: ["a", "b"] } } })

// $pull: remove every element that matches a value or a condition
db.donors.updateOne({ _id: id }, { $pull: { tags: "new" } })
db.donors.updateOne({ _id: id }, { $pull: { donations: { at: { $lt: ISODate("2020-01-01") } } } })

// $pop: remove the last (1) or first (-1) element
db.donors.updateOne({ _id: id }, { $pop: { donations: 1 } })
```

> **Difference:** **`$push` vs `$addToSet`.** `$push` always appends, so calling it twice adds the same value twice. `$addToSet` appends only if an identical value is not already in the array. Use `$addToSet` for tags, roles and device tokens (an FCM token registered twice should not be stored twice). Use `$push` for events and history, where repeats are real.

### Updating elements inside arrays

```javascript
// $ (positional): update the FIRST element that matched the filter
db.orders.updateOne(
  { _id: orderId, "items.sku": "PARA-500" },
  { $set: { "items.$.qty": 3 } }
)

// $[] (all positional): update EVERY element
db.orders.updateOne({ _id: orderId }, { $set: { "items.$[].reserved": false } })

// $[name] with arrayFilters: update elements that match a condition
db.orders.updateOne(
  { _id: orderId },
  { $set: { "items.$[low].flag": "check" } },
  { arrayFilters: [{ "low.qty": { $lt: 2 } }] }
)
```

### Upsert: update, or insert if missing

**Upsert** means "update if a match exists, otherwise insert". It is ideal for "save the latest value for this key".

```javascript
// NOX: store each device's last known location. One document per device.
db.lastLocations.updateOne(
  { deviceId: "NOX-1042" },                       // the key
  {
    $set: {
      location: { type: "Point", coordinates: [74.3587, 31.5204] },
      speedKmh: 42,
      at: new Date()
    },
    $setOnInsert: { firstSeenAt: new Date() }      // only written when inserting
  },
  { upsert: true }
)
```

If no document has `deviceId: "NOX-1042"`, MongoDB creates one with `deviceId` from the filter plus the `$set` and `$setOnInsert` fields. Next time, it updates the existing one and leaves `firstSeenAt` alone.

> **Common mistake:** Using upsert without a unique index on the key. Two requests that arrive at the same moment can both find "no match" and both insert, leaving two documents for one device. Create a unique index (`db.lastLocations.createIndex({ deviceId: 1 }, { unique: true })`); then one insert wins and the other gets a duplicate-key error that you can retry as an update.

### findOneAndUpdate: change and return in one step

```javascript
// Reserve one unit of O- blood and get the updated stock back
db.stock.findOneAndUpdate(
  { bankId: bankId, bloodGroup: "O-", units: { $gt: 0 } },  // only if stock is available
  { $inc: { units: -1 } },
  { returnDocument: "after" }                                 // "before" is the default
)
// returns the updated document, or null if no stock was left
```

The condition `units: { $gt: 0 }` and the `$inc` happen atomically, so stock can never go below zero, even under heavy load. This is how you build counters, ticket systems and job queues safely.

### Updates with an aggregation pipeline

If the update is an **array** of stages, you can compute new values from existing fields:

```javascript
// Store a computed full name from two fields
db.users.updateMany({}, [
  { $set: { fullName: { $concat: ["$firstName", " ", "$lastName"] } } }
])
```

> **In one line:** Updates use operators such as `$set`, `$inc`, `$push`, `$addToSet` and `$pull`; each single-document update is atomic, and `upsert: true` inserts when nothing matches.

> **From the past:** MongoDB's first storage engine, **MMAPv1**, used memory-mapped files and coarse locks: the earliest versions locked the whole server during a write, and later ones locked a whole database. Write-heavy apps hit this limit quickly. In December 2014 MongoDB bought **WiredTiger**, a storage engine company founded by Keith Bostic and Michael Cahill, who had earlier worked on Berkeley DB. WiredTiger brought document-level concurrency and compression, and it became the default engine in MongoDB 3.2. MMAPv1 was later removed. The lesson for you: the storage engine under a database decides how it behaves under load, so check how it locks before you trust it with heavy writes.

## 30.9 Delete

```javascript
db.donors.deleteOne({ _id: id })                     // first match
db.donors.deleteMany({ tags: "spam" })               // every match
db.donors.findOneAndDelete({ _id: id })              // delete and return it

db.donors.deleteMany({})                             // EVERY document (keeps indexes)
db.donors.drop()                                     // the collection and its indexes
db.dropDatabase()                                    // the current database
```

> **Warning:** `deleteMany({})` with an empty filter deletes everything, and there is no undo. A bug that builds the filter from a missing variable (`{ userId: undefined }`) can behave like an empty filter in some code paths. Before running any `deleteMany` by hand, run the same filter with `countDocuments` first and check the number. In production, keep backups (section 30.24).

### Soft delete

Many apps never truly delete user data straight away. They set a flag and filter it out:

```javascript
db.donors.updateOne({ _id: id }, { $set: { deletedAt: new Date() } })
db.donors.find({ deletedAt: { $exists: false } })      // normal queries ignore deleted ones
```

Combine this with a partial index (section 30.10) so queries for live documents stay fast, and with a TTL index if deleted data must disappear after a fixed time.

### bulkWrite: many different writes in one round trip

```javascript
db.stock.bulkWrite([
  { updateOne: { filter: { sku: "PARA-500" }, update: { $inc: { qty: -2 } } } },
  { insertOne: { document: { sku: "ORS-01", qty: 50 } } },
  { deleteOne: { filter: { sku: "OLD-1" } } }
], { ordered: false })
```

`bulkWrite` sends everything in one request. Pillpoint can use it to sync a pharmacy's whole stock sheet at once. It is **not** a transaction: some operations can succeed while others fail.

> **In one line:** `deleteOne`, `deleteMany` and `findOneAndDelete` remove documents permanently, so count first, prefer soft deletes for user data, and use `bulkWrite` for many writes in one round trip.

## 30.10 Indexes

> **The problem it solved:** Without an index, `find({ phone: "+923001234567" })` must open every document in the collection and check its phone. This is a **collection scan** (`COLLSCAN`). With 500 donors it is instant; with 5 million it takes seconds and burns CPU on every request. An index is a separate, sorted structure (a B-tree, see Chapter 6, Data Structures) that maps field values to document locations, so the server can jump straight to the matches.

> **Analogy:** In the filing cabinet, an index is the card box on top: cards sorted by phone number, each saying which folder to open. Finding a donor by phone means flicking through sorted cards instead of opening every folder. But every new folder also needs a new card written, which is why too many card boxes slow down filing.

Every collection automatically has a unique index on `_id`. You add the rest.

### Creating, listing and dropping indexes

```javascript
db.donors.createIndex({ phone: 1 }, { unique: true })   // 1 = ascending, -1 = descending
db.donors.getIndexes()                                   // list indexes
db.donors.dropIndex("phone_1")                           // drop by name
```

The default index name is the field names and directions joined by underscores, such as `phone_1` or `bloodGroup_1_lastDonatedAt_-1`.

### Single-field indexes

```javascript
db.scans.createIndex({ createdAt: -1 })
```

For a single field, the direction does not matter much: the B-tree can be walked in either direction.

### Compound indexes and the ESR rule

A **compound index** covers several fields in a fixed order:

```javascript
db.donors.createIndex({ bloodGroup: 1, available: 1, lastDonatedAt: -1 })
```

It works like a phone book sorted by surname, then first name. It helps queries that use a **prefix** of its fields:

| Query filters on | Can use `{ bloodGroup, available, lastDonatedAt }`? |
|---|---|
| `bloodGroup` | Yes (prefix) |
| `bloodGroup` + `available` | Yes (prefix) |
| `bloodGroup` + `available` + `lastDonatedAt` | Yes (all fields) |
| `available` only | No (it skips the first field) |
| `lastDonatedAt` only | No |

To choose the field order, follow the **ESR rule**:

1. **E**quality fields first (fields you match exactly: `bloodGroup: "O-"`, `available: true`).
2. **S**ort fields next (fields in `.sort()`).
3. **R**ange fields last (fields with `$gt`, `$lt`, `$in` over many values, regex).

```javascript
// Query: O- donors in a status, sorted by newest first, created after a date
db.requests.find({ bloodGroup: "O-", status: "open", createdAt: { $gte: d } })
           .sort({ urgency: -1 })

// ESR index: equality (bloodGroup, status), sort (urgency), range (createdAt)
db.requests.createIndex({ bloodGroup: 1, status: 1, urgency: -1, createdAt: 1 })
```

> **Common mistake:** Creating one single-field index per field (`{ bloodGroup: 1 }`, `{ available: 1 }`, `{ lastDonatedAt: 1 }`) and expecting MongoDB to combine them. It usually picks just one and scans the rest. One well-ordered compound index for your main query beats three separate ones.

### Multikey indexes (arrays)

If you index a field that holds an array, MongoDB creates a **multikey index** automatically: one index entry per array element.

```javascript
db.donors.createIndex({ tags: 1 })        // multikey, because tags is an array
db.donors.find({ tags: "rare-group" })    // uses the index
```

A compound index can contain at most one array field per document.

### Unique, partial and sparse indexes

```javascript
// Unique: no two documents may share an email
db.users.createIndex({ email: 1 }, { unique: true })

// Unique only among documents that have the field
db.users.createIndex(
  { cnic: 1 },
  { unique: true, partialFilterExpression: { cnic: { $exists: true } } }
)

// Partial: index only live (not soft-deleted) donors; smaller and faster
db.donors.createIndex(
  { bloodGroup: 1, lastDonatedAt: -1 },
  { partialFilterExpression: { deletedAt: { $exists: false } } }
)
```

> **Difference:** **partial vs sparse index.** A **sparse** index skips documents that do not have the indexed field at all. A **partial** index skips documents that do not match any filter you choose, so it can express "field exists", "status is active" or "not deleted". Partial indexes are newer and more flexible; prefer them. A query can only use a partial index if its filter implies the index's filter.

### Text indexes

A **text index** splits strings into words, removes common words, reduces words to their stem ("donating" and "donated" become "donat") and lets you search with `$text`:

```javascript
db.hospitals.createIndex({ name: "text", description: "text" })

db.hospitals.find(
  { $text: { $search: "children heart" } },           // either word
  { score: { $meta: "textScore" }, name: 1 }           // include the relevance score
).sort({ score: { $meta: "textScore" } })

db.hospitals.find({ $text: { $search: "\"blood bank\"" } })   // an exact phrase
```

A collection can have only **one** text index (it may cover several fields). Stemming works for languages such as English; it has no special support for Urdu, so Urdu words are matched as whole tokens. For typo tolerance, autocomplete and better relevance, use Atlas Search, which is built on Apache Lucene (section 30.23).

### TTL indexes: documents that expire

A **TTL** (time to live) index deletes documents automatically once a date field is older than a number of seconds:

```javascript
// Password reset tokens vanish one hour after createdAt
db.resetTokens.createIndex({ createdAt: 1 }, { expireAfterSeconds: 3600 })

// Expire at an exact time stored in the document: use 0 and store the deadline
db.otpCodes.createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 })
db.otpCodes.insertOne({ phone: "+923001234567", code: "482913",
                       expiresAt: new Date(Date.now() + 5 * 60 * 1000) })
```

A background task checks TTL indexes about every 60 seconds, so documents can live a little past their deadline. Your code should still check `expiresAt` when it reads a token. The indexed field must be a BSON date (or an array of dates); documents where it is missing or not a date are never deleted.

> **Real-world example:** BloodBridge sends one-time codes by SMS when a donor signs up, and stores urgent blood requests that are useless after 48 hours. A TTL index on `otpCodes.expiresAt` cleans codes away, and a TTL index on `requests.closedAt` with `expireAfterSeconds: 2592000` (30 days) removes closed requests after a month, with no cron job to write or forget.

### Geospatial indexes (2dsphere)

A **2dsphere** index understands points, lines and polygons on the Earth's surface, stored as GeoJSON. It is what makes "donors near me" fast. Section 30.11 uses it in depth.

```javascript
db.donors.createIndex({ location: "2dsphere" })
```

### Hashed and wildcard indexes (briefly)

- A **hashed** index stores a hash of the value. It supports equality only, and is mostly used as a shard key (section 30.16).
- A **wildcard** index (`{ "attributes.$**": 1 }`) indexes every field under a path. It helps when documents have unpredictable keys, such as product attributes that differ per category.

### Reading explain()

`explain` shows how MongoDB ran a query. Always check it for your important queries.

```javascript
db.donors.find({ bloodGroup: "O-", available: true })
         .sort({ lastDonatedAt: -1 })
         .explain("executionStats")
```

Look at these parts of the output:

```text
winningPlan.stage       IXSCAN  = used an index (good)
                        COLLSCAN = read every document (bad on big data)
                        FETCH    = loaded documents after the index scan
                        SORT     = sorted in memory (an index could avoid it)
executionStats
  nReturned             documents returned to you, e.g. 20
  totalKeysExamined     index entries read, e.g. 20
  totalDocsExamined     documents read, e.g. 20
  executionTimeMillis   time on the server
```

The ideal is `nReturned ≈ totalKeysExamined ≈ totalDocsExamined`. If you return 20 documents but examined 400,000, you need a better index.

> **Tip:** A **covered query** is one the index can answer alone, without opening any document. If you query `{ phone }` and project only `{ phone: 1, name: 1, _id: 0 }`, an index on `{ phone: 1, name: 1 }` covers it, and `totalDocsExamined` is `0`. Covered queries are the fastest kind.

### The cost of indexes

Every index:

- takes disk space and, ideally, fits in RAM;
- must be updated on every insert, update and delete of the indexed fields, so writes get slower.

> **Common mistake:** Indexing "everything, just in case". A collection with fifteen indexes does fifteen extra writes for every insert. Index for your real queries. In Atlas, the Performance Advisor suggests indexes based on slow queries, and `db.collection.aggregate([{ $indexStats: {} }])` shows which indexes are actually used so you can drop the dead ones.

> **In one line:** Indexes are sorted lookup structures that turn collection scans into index scans; design compound indexes with the ESR rule, use special types (multikey, text, 2dsphere, TTL, partial) where they fit, and confirm with `explain("executionStats")`.

## 30.11 Geospatial queries: the 10 km donor search

BloodBridge needs to answer: "Which available O- donors are within 10 km of this hospital, nearest first?" MongoDB does this natively.

### Storing locations as GeoJSON

```javascript
// A GeoJSON Point: type + coordinates [longitude, latitude]
{ location: { type: "Point", coordinates: [74.3587, 31.5204] } }

db.donors.createIndex({ location: "2dsphere" })
// A compound version for the real query: equality fields, then the location
db.donors.createIndex({ bloodGroup: 1, available: 1, location: "2dsphere" })
```

### $near: nearest first, within a distance

```javascript
const hospital = [74.3290, 31.5546]   // [lng, lat] of a hospital in Lahore

db.donors.find({
  bloodGroup: "O-",
  available: true,
  location: {
    $near: {
      $geometry: { type: "Point", coordinates: hospital },
      $maxDistance: 10000                // metres: 10 km
    }
  }
}).limit(50)
```

Results come back **sorted by distance**, nearest first. `$near` needs a geospatial index, and you cannot combine it with another `.sort()`.

### $geoWithin with $centerSphere: inside a circle, no sorting

```javascript
// The radius is in RADIANS: distance divided by the Earth's radius (about 6378.1 km)
db.donors.find({
  location: { $geoWithin: { $centerSphere: [hospital, 10 / 6378.1] } }
})

db.donors.countDocuments({
  bloodGroup: "O-",
  location: { $geoWithin: { $centerSphere: [hospital, 10 / 6378.1] } }
})
```

> **Difference:** **`$near` vs `$geoWithin`.** `$near` returns documents **sorted by distance** and needs a geospatial index. `$geoWithin` just tests "inside this shape?" with no ordering; it works without an index (slowly) and can be used in `countDocuments`, which `$near` cannot. Use `$near` (or `$geoNear` in a pipeline) for "nearest donors"; use `$geoWithin` for "how many donors are in this area" or "which devices are inside this geofence polygon".

### $geoNear: distance as a field

To show "2.4 km away" in the app, use the `$geoNear` aggregation stage. It must be the **first** stage of the pipeline.

```javascript
db.donors.aggregate([
  {
    $geoNear: {
      near: { type: "Point", coordinates: hospital },
      distanceField: "distanceMeters",       // the computed distance goes here
      maxDistance: 10000,                    // metres
      spherical: true,
      query: { bloodGroup: "O-", available: true, lastDonatedAt: { $lte: cutoff } }
    }
  },
  { $limit: 50 },
  { $project: {
      name: 1, phone: 1,
      distanceKm: { $round: [{ $divide: ["$distanceMeters", 1000] }, 1] }
  } }
])
```

### Geofences with polygons

```javascript
// NOX: is this device inside the allowed zone? Polygons must close (first = last point).
db.zones.insertOne({
  name: "Gulberg office",
  area: {
    type: "Polygon",
    coordinates: [[[74.33, 31.51], [74.36, 31.51], [74.36, 31.53], [74.33, 31.53], [74.33, 31.51]]]
  }
})
db.zones.createIndex({ area: "2dsphere" })

// Which zones contain this point?
db.zones.find({
  area: { $geoIntersects: { $geometry: { type: "Point", coordinates: [74.35, 31.52] } } }
})
```

> **Real-world example:** In BloodBridge, the PostgreSQL version uses PostGIS (Chapter 29, PostgreSQL in Production) for the 10 km radius. A MongoDB version needs no extension at all: a `2dsphere` index on `donors.location` and one `$geoNear` stage with `query` for blood group, availability and the 90-day cooldown. Both work well. The deciding factor is the rest of the system, not geospatial support.

> **In one line:** Store points as GeoJSON `[longitude, latitude]`, add a `2dsphere` index, and use `$near` or `$geoNear` for nearest-first results and `$geoWithin` or `$geoIntersects` for shapes.

## 30.12 The aggregation pipeline

> **The problem it solved:** `find` can filter, project and sort, but it cannot answer "how many scans per day were marked as scams, split by language?" or "which hospital received the most donations this month?". Early MongoDB used MapReduce for this: you wrote JavaScript functions that the server ran, which was slow and awkward. The **aggregation framework**, added in MongoDB 2.2, replaced it with a **pipeline** of declarative stages that the server can optimise and run in native code. Today it is the main tool for reports, analytics, joins and data reshaping, and MapReduce is deprecated.

> **Analogy:** A pipeline is a factory conveyor belt. Documents enter at one end. Each station does one job: the first throws away folders you do not need, the next groups the rest into piles, the next counts each pile, the last sorts the piles. What comes out the far end is your report. The order of the stations matters: throwing folders away first means every later station has less work.

```text
 collection: scans
       │
       ▼
 ┌──────────────┐  keep only last 7 days, verdict = "scam"
 │   $match     │
 └──────┬───────┘
        ▼
 ┌──────────────┐  one group per (day, language), count each
 │   $group     │
 └──────┬───────┘
        ▼
 ┌──────────────┐  rename fields, drop _id
 │   $project   │
 └──────┬───────┘
        ▼
 ┌──────────────┐  oldest day first
 │   $sort      │
 └──────┬───────┘
        ▼
   result documents
```

### Sample data

We use ScamShield AI scan records for most examples:

```javascript
use scamshield

db.scans.insertMany([
  { userId: "u1", text: "Your account is blocked, send OTP", language: "en",
    verdict: "scam", confidence: 0.97, category: "bank", links: [],
    createdAt: ISODate("2026-11-01T08:00:00Z") },
  { userId: "u2", text: "آپ کا انعام نکلا ہے، فیس بھیجیں", language: "ur",
    verdict: "scam", confidence: 0.91, category: "prize", links: ["http://bit.ly/x"],
    createdAt: ISODate("2026-11-01T10:30:00Z") },
  { userId: "u1", text: "Meeting moved to 3pm", language: "en",
    verdict: "safe", confidence: 0.88, category: null, links: [],
    createdAt: ISODate("2026-11-02T09:15:00Z") },
  { userId: "u3", text: "Jazzcash: verify now at link", language: "en",
    verdict: "scam", confidence: 0.79, category: "wallet",
    links: ["http://jazz-verify.example", "http://short.example/a"],
    createdAt: ISODate("2026-11-02T18:45:00Z") }
])
```

### $match: filter early

`$match` takes the same filter syntax as `find`.

```javascript
db.scans.aggregate([
  { $match: { verdict: "scam", createdAt: { $gte: ISODate("2026-11-01") } } }
])
```

> **Tip:** Put `$match` (and `$sort` + `$limit` where possible) at the **start** of the pipeline. A `$match` at the start can use indexes; a `$match` after `$group` or `$project` runs on computed documents and cannot. MongoDB's optimiser moves some stages for you, but write them in the right order anyway.

### $group: group and accumulate

`$group` collects documents with the same `_id` expression into one output document and computes **accumulators** for each group.

```javascript
db.scans.aggregate([
  { $match: { verdict: "scam" } },
  {
    $group: {
      _id: "$category",                       // group key: the value of category
      count: { $sum: 1 },                     // add 1 per document = count
      avgConfidence: { $avg: "$confidence" },
      maxConfidence: { $max: "$confidence" },
      users: { $addToSet: "$userId" },        // distinct users in this group
      firstSeen: { $min: "$createdAt" }
    }
  },
  { $sort: { count: -1 } }
])
// [ { _id: 'bank', count: 1, avgConfidence: 0.97, ... }, { _id: 'prize', ... }, ... ]
```

| Accumulator | Result |
|---|---|
| `$sum: 1` | Count of documents |
| `$sum: "$field"` | Total of a numeric field |
| `$avg`, `$min`, `$max` | Average, smallest, largest |
| `$first`, `$last` | Value from the first / last document in the group (sort first) |
| `$push` | Array of all values (may contain duplicates) |
| `$addToSet` | Array of distinct values |
| `$count` | Count (newer form of `$sum: 1`) |

Group by several fields with an object as `_id`, and group everything into one result with `_id: null`:

```javascript
// Scams per day per language
db.scans.aggregate([
  { $match: { verdict: "scam" } },
  {
    $group: {
      _id: {
        day: {
          $dateToString: { format: "%Y-%m-%d", date: "$createdAt", timezone: "Asia/Karachi" }
        },
        language: "$language"
      },
      count: { $sum: 1 }
    }
  },
  { $sort: { "_id.day": 1, "_id.language": 1 } }
])

// One summary for the whole collection
db.scans.aggregate([
  { $group: { _id: null, total: { $sum: 1 },
              scams: { $sum: { $cond: [{ $eq: ["$verdict", "scam"] }, 1, 0] } } } }
])
```

> **Common mistake:** Grouping dates by day in UTC when your users are in Pakistan (UTC+5). A scan at 02:00 on 2 November in Karachi is 21:00 on 1 November in UTC, so it lands on the wrong day in your chart. Pass `timezone: "Asia/Karachi"` to `$dateToString`, `$dateTrunc` and similar operators.

### $project, $addFields and $set: reshape documents

```javascript
db.scans.aggregate([
  {
    $project: {
      _id: 0,
      userId: 1,                                          // keep
      verdict: 1,
      confidencePct: { $multiply: ["$confidence", 100] }, // computed
      linkCount: { $size: "$links" },                     // computed
      preview: { $substrCP: ["$text", 0, 20] }            // first 20 characters (Unicode-safe)
    }
  }
])

// $addFields (alias $set) keeps all existing fields and adds new ones
db.scans.aggregate([
  { $addFields: { isHighRisk: { $gte: ["$confidence", 0.9] } } }
])
```

> **Difference:** **`$project` vs `$addFields`.** `$project` builds a new shape: only the fields you list survive (plus `_id`). `$addFields` (also spelled `$set`) keeps everything and adds or overwrites the fields you list. Use `$project` near the end to shape the API response; use `$addFields` in the middle to compute helper values.

### $unwind: one document per array element

`$unwind` turns one document with an array of `n` elements into `n` documents, each with one element.

```javascript
// Which link domains appear most often in scam messages?
db.scans.aggregate([
  { $match: { verdict: "scam" } },
  { $unwind: "$links" },                         // one document per link
  { $group: { _id: "$links", times: { $sum: 1 } } },
  { $sort: { times: -1 } },
  { $limit: 10 }
])
```

```text
before $unwind:
{ _id: 4, links: ["http://jazz-verify.example", "http://short.example/a"] }

after $unwind:
{ _id: 4, links: "http://jazz-verify.example" }
{ _id: 4, links: "http://short.example/a" }
```

Documents with an empty or missing array **disappear** after `$unwind`. Keep them with `{ $unwind: { path: "$links", preserveNullAndEmptyArrays: true } }`.

### $lookup: joining collections

`$lookup` is a left outer join. For each input document, it finds matching documents in another collection and puts them in an array.

```javascript
use bloodbridge

// Each request, with the hospital that made it
db.requests.aggregate([
  { $match: { status: "open" } },
  {
    $lookup: {
      from: "hospitals",          // the other collection
      localField: "hospitalId",   // field in requests
      foreignField: "_id",        // field in hospitals
      as: "hospital"              // output array field
    }
  },
  { $unwind: "$hospital" },       // turn the 1-element array into an object
  { $project: { bloodGroup: 1, unitsNeeded: 1, "hospital.name": 1, "hospital.city": 1 } }
])
```

For more control, `$lookup` accepts a sub-pipeline:

```javascript
// Each hospital with only its 5 newest OPEN requests
db.hospitals.aggregate([
  {
    $lookup: {
      from: "requests",
      localField: "_id",
      foreignField: "hospitalId",
      pipeline: [
        { $match: { status: "open" } },
        { $sort: { createdAt: -1 } },
        { $limit: 5 },
        { $project: { bloodGroup: 1, unitsNeeded: 1, createdAt: 1 } }
      ],
      as: "openRequests"
    }
  }
])
```

> **Warning:** `$lookup` runs a query on the other collection **for every input document**. Always index the `foreignField` (here `requests.hospitalId`), `$match` before the `$lookup` to shrink the input, and do not rely on `$lookup` as the core of every request. If you join on every API call, your data is probably better embedded, or better suited to PostgreSQL.

### $sort, $limit, $skip, $count, $sample

```javascript
db.scans.aggregate([
  { $match: { userId: "u1" } },
  { $sort: { createdAt: -1 } },
  { $skip: 0 },
  { $limit: 20 }
])

db.scans.aggregate([{ $match: { verdict: "scam" } }, { $count: "scamCount" }])
// [ { scamCount: 3 } ]

db.scans.aggregate([{ $sample: { size: 100 } }])   // 100 random documents, e.g. for review
```

A `$sort` that comes before `$limit` is optimised into a "top-k" sort that only keeps `k` documents in memory. Each stage has a 100 MB memory limit; large sorts and groups spill to disk automatically in recent versions, and you can pass `{ allowDiskUse: true }` to be explicit.

### $facet: several pipelines in one pass

`$facet` runs several sub-pipelines on the same input and returns all results in one document. It is perfect for a search page that needs results **and** totals **and** filter counts.

```javascript
// Pillpoint-style search page: results + total + counts per city, in one query
db.stock.aggregate([
  { $match: { medicine: "Panadol", qty: { $gt: 0 } } },
  {
    $facet: {
      results: [
        { $sort: { price: 1 } },
        { $skip: 0 },
        { $limit: 20 },
        { $project: { pharmacyName: 1, city: 1, price: 1, qty: 1 } }
      ],
      total: [{ $count: "value" }],
      byCity: [{ $group: { _id: "$city", n: { $sum: 1 } } }, { $sort: { n: -1 } }]
    }
  }
])
// [ { results: [ ...20 docs ], total: [ { value: 137 } ],
//     byCity: [ { _id: 'Lahore', n: 64 }, ... ] } ]
```

### $bucket: ranges

```javascript
// How many scans fall into each confidence range?
db.scans.aggregate([
  {
    $bucket: {
      groupBy: "$confidence",
      boundaries: [0, 0.5, 0.8, 0.9, 1.01],    // [0,0.5) [0.5,0.8) [0.8,0.9) [0.9,1.01)
      default: "unknown",
      output: { count: { $sum: 1 } }
    }
  }
])
```

### Writing results: $out and $merge

```javascript
// Rebuild a daily report collection (replaces it completely)
db.scans.aggregate([ /* ...stages... */ { $out: "dailyScamReport" } ])

// Insert or update into an existing collection, keyed on _id
db.scans.aggregate([
  /* ...group per day... */
  { $merge: { into: "dailyScamReport", on: "_id",
              whenMatched: "replace", whenNotMatched: "insert" } }
])
```

This is how you build **materialised views**: run a heavy pipeline every hour from a scheduled job and let the dashboard read the small result collection.

### Useful expression operators

| Area | Operators |
|---|---|
| Arithmetic | `$add`, `$subtract`, `$multiply`, `$divide`, `$round`, `$abs` |
| Comparison | `$eq`, `$ne`, `$gt`, `$gte`, `$lt`, `$lte`, `$cmp` |
| Conditions | `$cond`, `$ifNull`, `$switch` |
| Strings | `$concat`, `$toLower`, `$toUpper`, `$substrCP`, `$split`, `$regexMatch` |
| Arrays | `$size`, `$filter`, `$map`, `$reduce`, `$in`, `$arrayElemAt`, `$slice` |
| Dates | `$dateToString`, `$dateTrunc`, `$dateDiff`, `$year`, `$dayOfWeek` |
| Types | `$toString`, `$toObjectId`, `$toDate`, `$toInt`, `$type` |

```javascript
// Keep only high-risk links inside each document with $filter
db.scans.aggregate([
  { $project: {
      risky: { $filter: {
        input: "$links", as: "l",
        cond: { $regexMatch: { input: "$$l", regex: /bit\.ly|short/ } }
      } }
  } }
])
```

Inside `$filter` and `$map`, `"$$l"` (two dollar signs) refers to a **variable** you named with `as`, while `"$links"` (one dollar sign) refers to a field.

> **Difference:** **`find` vs `aggregate`.** `find` filters documents and returns them, perhaps with fewer fields. `aggregate` can also group, join, compute, reshape, unwind arrays and write results. If you only need matching documents, use `find`: it is simpler and every ORM supports it well. Reach for `aggregate` when the output is a different shape from the stored documents.

> **Tip:** Build pipelines one stage at a time. Run the first stage, look at the output, add the next stage, look again. MongoDB Compass has an aggregation builder that shows the output after each stage and can export the pipeline as Node.js or Python code.

> **In one line:** The aggregation pipeline passes documents through stages such as `$match`, `$group`, `$project`, `$unwind`, `$lookup`, `$sort` and `$facet` to produce reports, joins and reshaped results; filter first, and index what you match and join on.

## 30.13 Schema design

In PostgreSQL you design tables by **normalising** the data: each fact lives in exactly one place, and you join at query time (Chapter 27, Database Fundamentals and Design). In MongoDB you design around **how the application reads and writes**. The guiding rule is:

> **Key idea:** **Data that is accessed together should be stored together.** Start from your screens and API endpoints, list the queries they run and how often, then shape documents so the most frequent queries read one document (or a few) without joins.

### Embedding vs referencing

There are two ways to relate data:

```text
EMBEDDING: the related data lives inside the parent document

donors
{ _id: d1, name: "Ayesha",
  address: { city: "Lahore", area: "Gulberg" },          <- one-to-one
  donations: [ { at: ..., hospital: "Services" },         <- one-to-few
               { at: ..., hospital: "Jinnah" } ] }

REFERENCING: the related data lives in another collection, linked by _id

hospitals                         requests
{ _id: h1, name: "Services" }     { _id: r1, hospitalId: h1, bloodGroup: "O-" }
                                  { _id: r2, hospitalId: h1, bloodGroup: "A+" }
```

| Choose **embedding** when | Choose **referencing** when |
|---|---|
| The child is read with the parent almost every time | The child is often read on its own |
| The child has no meaning without the parent (an address, an order line) | The child is shared by many parents (a hospital, a product) |
| The number of children is small and bounded | The number of children can grow without limit |
| You want one atomic write for parent and children | The children change often and independently |

> **Difference:** **embedding vs referencing.** Embedding gives fast reads (one document, no join) and atomic updates, at the cost of bigger documents and duplicated data. Referencing avoids duplication and keeps documents small, at the cost of a second query or a `$lookup`. Neither is "the MongoDB way"; good designs mix both.

### One-to-many: the three sizes

How many is "many"? MongoDB's own guidance splits it into three cases:

| Relationship | Example | Design |
|---|---|---|
| **One-to-few** (up to tens) | A donor's addresses, a user's phone numbers | Embed an array of sub-documents |
| **One-to-many** (up to a few thousand) | A product's parts, a pharmacy's medicines | Array of references in the parent, or a reference in each child |
| **One-to-squillions** (unbounded) | A device's GPS points, a server's log lines | Reference the parent in each child; never an array in the parent |

```javascript
// One-to-few: embed
{ _id: userId, name: "Ayesha", phones: [{ label: "home", number: "..." }] }

// One-to-many: reference from the child (most common, easy to page through)
// requests: { _id, hospitalId: ObjectId("h1"), ... } with an index on hospitalId

// One-to-squillions: the child points to the parent
// locations: { deviceId: "NOX-1042", at: ISODate(...), location: {...} }
```

> **Common mistake:** The **unbounded array**. Storing every GPS point of a NOX device inside the device document (`$push: { points: ... }`) works in testing and fails in production: the document grows on every update, every read loads megabytes, and after enough months it hits the 16 MB limit and every write fails. If an array can grow forever, it belongs in its own collection.

### Many-to-many

```javascript
// Students and courses: arrays of references on one or both sides
{ _id: "s1", name: "Ali", courseIds: [ObjectId("c1"), ObjectId("c2")] }
{ _id: "c1", title: "Databases" }     // optionally studentIds on this side too

db.students.find({ courseIds: ObjectId("c1") })   // students in a course (multikey index)
```

If the relationship has its own data (a grade, an enrolment date), store it in a separate `enrolments` collection, just like a join table in SQL.

### Duplication and the extended reference pattern

Duplicating a few fields is normal in MongoDB. The **extended reference** pattern copies the fields you display most often next to the reference:

```javascript
// requests: store the hospital id AND the fields every list screen shows
{
  _id: r1,
  bloodGroup: "O-",
  hospital: { _id: ObjectId("h1"), name: "Services Hospital", city: "Lahore" },
  createdAt: ISODate("2026-11-07T10:00:00Z")
}
```

The request list now needs no `$lookup`. If a hospital renames itself, you update the copies with one `updateMany({ "hospital._id": h1 }, { $set: { "hospital.name": newName } })`. Copy fields that rarely change; do not copy fields that change every minute.

### The bucket pattern

The **bucket pattern** groups many small, related items into one document per time window (or per count). It is ideal for time-based data such as sensor readings and GPS tracks.

```javascript
// Instead of one document per GPS point (86,400 a day per device at 1/second)...
{ deviceId: "NOX-1042", at: ISODate("2026-11-07T10:00:01Z"), lng: 74.35, lat: 31.52 }

// ...store one document per device per hour, with a bounded array of points
{
  deviceId: "NOX-1042",
  hour: ISODate("2026-11-07T10:00:00Z"),
  count: 3,
  points: [
    { at: ISODate("2026-11-07T10:00:01Z"), c: [74.3501, 31.5201], speed: 41 },
    { at: ISODate("2026-11-07T10:00:06Z"), c: [74.3504, 31.5203], speed: 43 },
    { at: ISODate("2026-11-07T10:00:11Z"), c: [74.3508, 31.5206], speed: 44 }
  ],
  maxSpeed: 44
}
```

Adding a point is a single upsert that creates the bucket when the hour starts:

```javascript
db.tracks.updateOne(
  { deviceId: "NOX-1042", hour: ISODate("2026-11-07T10:00:00Z"), count: { $lt: 3600 } },
  {
    $push: { points: { at: new Date(), c: [74.3511, 31.5209], speed: 45 } },
    $inc: { count: 1 },
    $max: { maxSpeed: 45 }        // keep a pre-computed summary up to date
  },
  { upsert: true }
)
```

Benefits: far fewer documents and index entries, one read loads an hour of history, and summaries such as `maxSpeed` are pre-computed. The `count: { $lt: 3600 }` condition caps the bucket size; when a bucket is full, the upsert creates a new one.

> **Note:** Since MongoDB 5.0 there are **time series collections**, which apply the bucket pattern for you internally. For new GPS and sensor data, prefer them (section 30.22). Learn the manual bucket pattern anyway: it appears in interviews and in older code, and the idea applies to other grouping problems (for example, "comments page 1, page 2" buckets).

### Other patterns worth knowing

| Pattern | Idea | Example |
|---|---|---|
| **Computed** | Store a value you would otherwise calculate on every read; update it on write | `donationCount`, `avgRating` updated with `$inc` |
| **Subset** | Embed only the most recent or most used part; keep the rest elsewhere | Last 10 donations embedded, full history in `donations` |
| **Outlier** | Handle the rare huge case differently, and flag it | A celebrity with millions of followers gets `hasOverflow: true` and overflow documents |
| **Polymorphic** | Different shapes in one collection, with a `type` field | `notifications` of type `sms`, `push` and `email` |
| **Attribute** | Turn many optional fields into an array of key-value pairs to index them all at once | Product specs: `attrs: [{ k: "ram", v: "8GB" }]` with index on `attrs.k, attrs.v` |
| **Schema versioning** | Store `schemaVersion` and migrate documents lazily when read | `schemaVersion: 2` after renaming `mobile` to `phone` |

> **Real-world example:** ScamShield AI stores each scan as one document: the text, language, verdict, confidence, the list of extracted links and the model's explanation. The app's history screen reads "my last 20 scans", and the admin dashboard aggregates scans by day and category. One document per scan, embedded links, a compound index on `{ userId: 1, createdAt: -1 }`, and a daily `$merge` report cover every screen without a single join. The shapes vary (some scans have links, some have a detected sender, newer ones have a `modelVersion`), which is exactly where a document database is comfortable.

> **In one line:** Design MongoDB schemas around your queries: embed what is read together and bounded, reference what is shared or unbounded, and use patterns such as extended reference, bucket and computed to keep reads to one document.

> **Looking ahead:** AI coding assistants are increasingly used to draft data models, and MongoDB is easy to start with because it accepts any shape. Expect more projects to begin with a schema suggested by an AI tool, and expect some of those designs to embed unbounded arrays or copy data without a plan to keep the copies in sync. Database tools are also likely to suggest more schema and index improvements on their own. What to learn now: the patterns in this section and the questions behind them, such as how big an array can grow and which reads happen together, so you can review a suggested schema before it reaches production.

## 30.14 Schema validation

MongoDB can enforce rules on a collection with **JSON Schema** (`$jsonSchema`). This is your safety net when several apps or scripts write to the same database, or when someone edits data by hand.

```javascript
db.createCollection("donors", {
  validator: {
    $jsonSchema: {
      bsonType: "object",
      required: ["name", "bloodGroup", "location", "createdAt"],
      properties: {
        name: { bsonType: "string", minLength: 2, maxLength: 100 },
        bloodGroup: { enum: ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"] },
        phone: { bsonType: "string", pattern: "^\\+[0-9]{10,15}$" },
        available: { bsonType: "bool" },
        age: { bsonType: "int", minimum: 18, maximum: 65 },
        location: {
          bsonType: "object",
          required: ["type", "coordinates"],
          properties: {
            type: { enum: ["Point"] },
            coordinates: {
              bsonType: "array", minItems: 2, maxItems: 2, items: { bsonType: "number" }
            }
          }
        },
        createdAt: { bsonType: "date" }
      }
    }
  },
  validationLevel: "strict",     // check every insert and update
  validationAction: "error"      // reject invalid writes ("warn" only logs them)
})
```

An invalid insert now fails with `Document failed validation` and details of which rule broke.

To add or change validation on an existing collection, use `collMod`:

```javascript
db.runCommand({
  collMod: "donors",
  validator: { $jsonSchema: { /* ...new rules... */ } },
  validationLevel: "moderate"    // only check documents that are already valid
})
```

| Setting | Values | Meaning |
|---|---|---|
| `validationLevel` | `strict` (default) | Validate every insert and update |
| | `moderate` | Validate inserts, and updates to documents that were already valid; old invalid documents can still be updated |
| | `off` | No validation |
| `validationAction` | `error` (default) | Reject invalid writes |
| | `warn` | Allow them but write a warning to the log |

> **Tip:** When you add validation to a collection that already has messy data, start with `validationAction: "warn"` and `validationLevel: "moderate"`, read the warnings in the log for a week, fix the data with `updateMany`, then switch to `strict` and `error`. Find invalid documents directly with `db.donors.find({ $nor: [{ $jsonSchema: rules }] })`.

> **Difference:** **database validation vs application validation (Mongoose, DTOs).** Application validation runs in your NestJS code: it gives friendly error messages, can check things the database cannot (does this hospital exist? is this OTP correct?), but only protects writes that go through that code. Database validation protects every write from every client, including scripts and other services, but its errors are less friendly. Use both: DTOs and Mongoose for the user, `$jsonSchema` as the last line of defence.

> **Common mistake:** Using `bsonType: "double"` (or `"int"`) for a field that holds ordinary JavaScript numbers. The Node driver and `mongosh` store a whole number that fits in 32 bits, such as a longitude of `74`, as `int`, and `74.35` as `double`. A rule that demands `double` then rejects some coordinates and accepts others. For general numbers use `bsonType: "number"`, which accepts int, long, double and decimal. Keep `"int"` for fields that are truly always whole, such as `age` above.

> **In one line:** `$jsonSchema` validators make MongoDB reject documents that break your rules, configured per collection with `validationLevel` and `validationAction`.

## 30.15 Transactions, write concern and read concern

### Single-document atomicity

Every write to **one document** is atomic, including all its nested fields and arrays. This is why embedding is powerful: a donor and their donation history, updated in one `updateOne`, can never be half-saved. Many MongoDB apps need no transactions at all because related data lives in one document.

### Multi-document transactions

When a change must touch several documents or collections all-or-nothing, use a **transaction**. MongoDB added multi-document ACID transactions in version 4.0 for replica sets and in 4.2 for sharded clusters.

> **Warning:** Transactions need a **replica set** (or a sharded cluster). A plain standalone `mongod`, which is what a simple `docker run mongo` gives you, rejects them. Atlas clusters are always replica sets. For local development, start a single-node replica set (shown in section 30.20).

In `mongosh`:

```javascript
const session = db.getMongo().startSession()
const bank = session.getDatabase("bloodbridge")

session.startTransaction()
try {
  // 1. Take one unit of O- from the blood bank (only if available)
  const res = bank.stock.updateOne(
    { bankId: "bank-7", bloodGroup: "O-", units: { $gt: 0 } },
    { $inc: { units: -1 } }
  )
  if (res.modifiedCount !== 1) throw new Error("No O- units left")

  // 2. Record the issue against the request
  bank.issues.insertOne({ requestId: "req-91", bloodGroup: "O-", at: new Date() })

  session.commitTransaction()       // both changes become visible together
} catch (e) {
  session.abortTransaction()        // neither change happens
  throw e
} finally {
  session.endSession()
}
```

In Node.js, the driver's `withTransaction` helper is better, because it also retries the whole transaction on temporary errors (for example a replica set election):

```typescript
import { MongoClient } from 'mongodb';

const client = new MongoClient(process.env.MONGODB_URI!);

export async function issueUnit(bankId: string, requestId: string) {
  const session = client.startSession();
  try {
    await session.withTransaction(async () => {
      const db = client.db('bloodbridge');
      const res = await db.collection('stock').updateOne(
        { bankId, bloodGroup: 'O-', units: { $gt: 0 } },
        { $inc: { units: -1 } },
        { session }, // every operation must receive the session
      );
      if (res.modifiedCount !== 1) throw new Error('No O- units left'); // aborts
      await db
        .collection('issues')
        .insertOne({ requestId, bloodGroup: 'O-', at: new Date() }, { session });
    });
  } finally {
    await session.endSession();
  }
}
```

> **Common mistake:** Forgetting to pass `{ session }` to one of the operations. That operation then runs **outside** the transaction: it commits immediately and is not rolled back if the transaction aborts. Every read and write inside the callback needs the session.

Transaction rules of thumb:

- Keep them short. By default a transaction is aborted if it runs longer than 60 seconds.
- Touch few documents. Large transactions hold locks and use memory.
- Do not call external APIs (FCM, OpenAI) inside the transaction callback; it may run more than once.
- If you need transactions on most requests, reconsider the schema (could the data be embedded?) or the database (PostgreSQL is built around them).

### Write concern: how sure is "saved"?

**Write concern** says how many replica set members must confirm a write before the driver reports success.

| Write concern | Meaning |
|---|---|
| `w: 1` | The primary has the write in memory (fast, can be lost if the primary crashes before replicating) |
| `w: "majority"` | A majority of members have the write; it survives the failure of a minority of servers. The default in modern versions |
| `j: true` | The write is also in the on-disk journal |

```typescript
await db.collection('payments').insertOne(doc, { writeConcern: { w: 'majority', j: true } });
```

### Read concern and read preference

- **Read concern** says how committed the data you read must be: `local` (whatever this server has, possibly rolled back later), `majority` (only data acknowledged by a majority), `snapshot` (a consistent snapshot, used in transactions).
- **Read preference** says **which** server to read from: `primary` (default), `primaryPreferred`, `secondary`, `secondaryPreferred`, `nearest`.

> **Difference:** **write concern vs read concern vs read preference.** Write concern answers "how many servers must have my write before I call it done?". Read concern answers "how durable must the data I read be?". Read preference answers "which server do I send my read to?". Reading from secondaries spreads the load but can return slightly old data, because replication takes time.

> **In one line:** One-document writes are always atomic; multi-document transactions (on replica sets) give all-or-nothing changes across documents, and write concern, read concern and read preference control durability, consistency and where reads go.

> **From the past:** In MongoDB's early years, the official drivers sent writes without waiting for any reply from the server by default. These were **unacknowledged** writes: fast in benchmarks, but if a write failed because of a duplicate key or a crashed server, the application never found out. After years of complaints, MongoDB changed the default in November 2012, when it introduced the `MongoClient` class in its drivers, which waits for the server to acknowledge each write. Later versions went further and made `w: "majority"` the default. The lesson for you: defaults reflect the trade-offs a vendor chose at the time. Check the write concern your driver uses, and set it on purpose for data you cannot lose.

## 30.16 Replica sets and sharding

### Replica sets: copies for safety and uptime

A **replica set** is a group of `mongod` servers that hold the same data. One is the **primary** and receives all writes. The others are **secondaries** that copy the primary's changes from its **oplog** (operations log), a special capped collection listing every change in order.

```text
              writes and (by default) reads
   app  ─────────────────────────────►  ┌──────────┐
                                        │ PRIMARY  │
                                        └────┬─────┘
                        oplog entries        │        oplog entries
                    ┌────────────────────────┴────────────────────┐
                    ▼                                             ▼
             ┌────────────┐                                ┌────────────┐
             │ SECONDARY  │◄────── heartbeats ────────────►│ SECONDARY  │
             └────────────┘                                └────────────┘

 If the primary stops answering, the secondaries hold an ELECTION and one
 of them becomes the new primary, usually within seconds. Drivers notice
 and send writes to the new primary.
```

Why use a replica set:

- **High availability:** the database survives a server crash or a planned upgrade.
- **Durability:** with `w: "majority"`, a confirmed write exists on several machines.
- **Features:** transactions and **change streams** (section 30.22) require a replica set.
- **Read scaling** (with care): analytics can read from a secondary.

A production replica set has at least **three** voting members, so a majority (two) can still elect a primary when one fails. Atlas creates a three-member replica set even on its free tier.

> **Difference:** **replication vs backup.** Replication copies every change to other servers within milliseconds, including mistakes: if you run `deleteMany({})`, every secondary deletes the data too. A backup is a point-in-time copy you can go back to. You need both. Replication protects you from server failure; backups protect you from human and software errors.

> **From the past:** In 2013 **Kyle Kingsbury** tested MongoDB replica sets with his **Jepsen** tool, which cuts the network between servers while clients keep writing. His results showed that during a network partition, MongoDB could lose writes it had already confirmed to the client. Two servers could briefly both act as primary, and when the network healed, the writes on one side were rolled back. MongoDB later redesigned parts of its replication protocol and worked with Jepsen to test the fixes. The lesson for you: "saved" means only what your write concern promises. Use `w: "majority"` for important data, and test how your app behaves during a failover.

### Sharding: splitting data across servers

When one replica set cannot hold all the data or handle all the writes, you **shard**: split a collection across several replica sets called **shards**.

```text
                       app (driver)
                           │
                           ▼
                    ┌─────────────┐        ┌───────────────────┐
                    │   mongos    │◄──────►│  config servers   │
                    │  (router)   │        │ (which chunk is   │
                    └──┬───┬───┬──┘        │  on which shard)  │
                       │   │   │           └───────────────────┘
          ┌────────────┘   │   └────────────┐
          ▼                ▼                ▼
   ┌─────────────┐  ┌─────────────┐  ┌─────────────┐
   │  shard A    │  │  shard B    │  │  shard C    │
   │ replica set │  │ replica set │  │ replica set │
   │ deviceId    │  │ deviceId    │  │ deviceId    │
   │ range 1     │  │ range 2     │  │ range 3     │
   └─────────────┘  └─────────────┘  └─────────────┘
```

- The **shard key** is a field (or fields) chosen to decide which shard each document belongs to.
- Data is divided into **chunks** (ranges of shard key values). A **balancer** moves chunks between shards to keep them even.
- **mongos** is a router. The app connects to it as if it were one database, and it sends each query to the right shards.
- **Config servers** store the map of chunks to shards.

```javascript
sh.enableSharding("nox")    // older versions needed this; newer ones do it automatically
sh.shardCollection("nox.locations", { deviceId: "hashed" })        // hashed sharding
sh.shardCollection("nox.events", { deviceId: 1, at: 1 })          // ranged, compound
```

Choosing a shard key is the most important sharding decision:

| A good shard key has | Why |
|---|---|
| **High cardinality** (many distinct values) | Data can be spread over many chunks |
| **Even frequency** | No single value gets most of the documents |
| **Non-monotonic writes** | If it always increases (a timestamp, an ObjectId), every new write goes to the same "last" shard: a **hot shard** |
| **Presence in common queries** | Queries that include the shard key go to one shard (**targeted**); others must ask every shard (**scatter-gather**) |

> **Difference:** **ranged vs hashed sharding.** Ranged sharding keeps nearby key values together, so range queries ("device 1042, last hour") hit one shard, but increasing keys create hot shards. Hashed sharding spreads writes evenly by hashing the key, but a range query must visit every shard. A compound key such as `{ deviceId: 1, at: 1 }` often gives both: writes spread across devices, and one device's history stays together.

> **Difference:** **replication vs sharding.** Replication **copies** the same data to several servers for safety and availability. Sharding **splits** different data across servers for capacity and write throughput. In a sharded cluster every shard is itself a replica set, so you get both.

> **Note:** Most apps never need sharding. A single well-indexed replica set handles a lot of data and traffic. Shard when you have measured that one replica set is not enough, not on day one. Atlas lets you move to a sharded cluster later, and resharding (changing the shard key) has been possible since MongoDB 5.0, though it is still a heavy operation.

> **In one line:** A replica set keeps copies of the data on several servers with automatic failover; sharding splits a collection across several replica sets by a shard key when one set is no longer enough.

> **From the past:** In October 2010 the location app **Foursquare** was down for most of a day. It stored check-ins in a sharded MongoDB cluster, and one shard had grown faster than the others until its data no longer fitted in memory. Requests then had to wait for the disk, and the shard slowed to a crawl. Adding a new shard did not help at once, because moving chunks took time and the old shard's data files stayed fragmented. The team at 10gen, MongoDB's company at the time, published a public account of what went wrong. The lesson for you: watch data size and memory on each shard, not just the cluster average, and add capacity before a shard is full.

## 30.17 MongoDB from Node.js: the official driver

Everything you typed in `mongosh` works almost the same from Node.js with the official driver, the `mongodb` package. Mongoose (next section) is built on top of it.

```bash
mkdir mongo-practice && cd mongo-practice
npm init -y
npm install mongodb dotenv
npm install -D typescript tsx @types/node
```

```ini
# .env (never commit this file)
MONGODB_URI=mongodb://root:devpassword@localhost:27017/bloodbridge?authSource=admin
```

```typescript
// src/db.ts: one shared client for the whole process
import 'dotenv/config';
import { MongoClient, ObjectId } from 'mongodb';

// Describe the document shape. _id is optional on insert; the driver adds it.
export interface Donor {
  _id?: ObjectId;
  name: string;
  bloodGroup: 'A+' | 'A-' | 'B+' | 'B-' | 'AB+' | 'AB-' | 'O+' | 'O-';
  available: boolean;
  location: { type: 'Point'; coordinates: [number, number] }; // [lng, lat]
  lastDonatedAt?: Date;
  createdAt: Date;
}

// The client manages a connection pool. Create it ONCE and reuse it.
export const client = new MongoClient(process.env.MONGODB_URI!, {
  maxPoolSize: 20,                // at most 20 sockets to the server
  serverSelectionTimeoutMS: 5000, // fail fast if the server is unreachable
});

export const db = client.db();                         // database from the URI path
export const donors = db.collection<Donor>('donors');  // typed collection
```

```typescript
// src/main.ts
import { ObjectId } from 'mongodb';
import { client, donors } from './db';

async function main() {
  await client.connect();

  // Indexes are idempotent: creating an existing identical index is a no-op
  await donors.createIndex({ location: '2dsphere' });
  await donors.createIndex({ bloodGroup: 1, available: 1, lastDonatedAt: -1 });

  // Create
  const { insertedId } = await donors.insertOne({
    name: 'Ayesha Khan',
    bloodGroup: 'O-',
    available: true,
    location: { type: 'Point', coordinates: [74.3587, 31.5204] },
    createdAt: new Date(),
  });

  // Read: the result type is WithId<Donor> | null
  const one = await donors.findOne({ _id: insertedId });
  console.log(one?.name);

  // Read many: find returns a cursor; toArray loads the results
  const list = await donors
    .find({ bloodGroup: 'O-', available: true }, { projection: { name: 1, bloodGroup: 1 } })
    .sort({ createdAt: -1 })
    .limit(10)
    .toArray();
  console.log(list);

  // Update
  await donors.updateOne({ _id: insertedId }, { $set: { available: false } });

  // A string id from a URL must be converted to an ObjectId
  const idFromUrl = insertedId.toHexString();
  if (ObjectId.isValid(idFromUrl)) {
    await donors.deleteOne({ _id: new ObjectId(idFromUrl) });
  }
}

main()
  .catch(console.error)
  .finally(() => client.close()); // close the pool so the script can exit
```

```bash
npx tsx src/main.ts
```

> **Common mistake:** Creating a new `MongoClient` inside every request handler. Each client opens its own pool of connections, so a busy API quickly runs out of connections and slows to a crawl. Create one client when the app starts, share it, and close it on shutdown. NestJS and Mongoose do this for you. In serverless functions (Vercel, Lambda), store the client in a module-level variable so warm invocations reuse it.

> **Difference:** **the native driver vs Mongoose.** The driver is a thin, fast, official layer: you get exactly MongoDB's API with TypeScript generics, but no validation, defaults, middleware or relationships. Mongoose adds schemas, casting (strings to ObjectIds and dates), validation, hooks, `populate` and document methods, at the cost of some overhead and its own concepts to learn. Use the driver for scripts, data jobs and performance-critical paths; use Mongoose (or Prisma) for most application code.

> **In one line:** The official `mongodb` driver gives you the same API as `mongosh` from Node.js, through a single shared `MongoClient` with a connection pool and typed collections.

## 30.18 Mongoose

> **The problem it solved:** The early MongoDB Node driver was low level and callback heavy, and "schemaless" collections filled up with inconsistent data. **Mongoose**, which appeared in 2010, early in MongoDB's life, added what Node developers missed from relational ORMs: a schema per collection, type casting, validation, default values, lifecycle hooks and references between collections. It became the most popular way to use MongoDB from Node.js and is what `@nestjs/mongoose` wraps.

Mongoose has four main ideas:

| Concept | What it is |
|---|---|
| **Schema** | The shape and rules of documents: field types, required, defaults, validators, indexes |
| **Model** | A class compiled from a schema, bound to one collection; you query through it (`Donor.find()`) |
| **Document** | One instance of a model, with methods such as `save()` |
| **Query** | What `Model.find()` returns: a chainable, thenable object that runs when awaited |

### A schema and a model

```bash
npm install mongoose
```

```typescript
// src/models/donor.model.ts
import { Schema, model, Types, InferSchemaType } from 'mongoose';

const BLOOD_GROUPS = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'] as const;

const donorSchema = new Schema(
  {
    name: { type: String, required: true, trim: true, minlength: 2, maxlength: 100 },
    phone: {
      type: String,
      required: true,
      unique: true,                                  // creates a unique index
      match: [/^\+\d{10,15}$/, 'Phone must be in international format'],
    },
    bloodGroup: { type: String, enum: BLOOD_GROUPS, required: true },
    available: { type: Boolean, default: true },
    lastDonatedAt: { type: Date },
    location: {
      type: { type: String, enum: ['Point'], default: 'Point' }, // a field named "type"
      coordinates: { type: [Number], required: true },           // [lng, lat]
    },
    hospital: { type: Schema.Types.ObjectId, ref: 'Hospital' },  // a reference
    tags: { type: [String], default: [] },
  },
  {
    timestamps: true,        // adds createdAt and updatedAt, managed automatically
  },
);

// Indexes declared on the schema
donorSchema.index({ location: '2dsphere' });
donorSchema.index({ bloodGroup: 1, available: 1, lastDonatedAt: -1 });

// A virtual: computed when read, not stored
donorSchema.virtual('canDonate').get(function () {
  if (!this.lastDonatedAt) return true;
  const days = (Date.now() - this.lastDonatedAt.getTime()) / 86_400_000;
  return days >= 90;
});

// Middleware (a hook): runs before save. In Mongoose 9, use async functions, not next().
donorSchema.pre('save', async function () {
  this.name = this.name.replace(/\s+/g, ' ');   // collapse repeated spaces
});

export type DonorDoc = InferSchemaType<typeof donorSchema> & { _id: Types.ObjectId };
export const Donor = model('Donor', donorSchema);  // collection name: "donors"
```

Mongoose turns the model name into the collection name by lower-casing and pluralising it: `Donor` becomes `donors`, `Hospital` becomes `hospitals`.

### Connecting and querying

```typescript
// src/app.ts
import 'dotenv/config';
import mongoose from 'mongoose';
import { Donor } from './models/donor.model';

async function main() {
  await mongoose.connect(process.env.MONGODB_URI!);

  // Create: validation runs before the insert
  const d = await Donor.create({
    name: 'Ayesha  Khan',
    phone: '+923001234567',
    bloodGroup: 'O-',
    location: { type: 'Point', coordinates: [74.3587, 31.5204] },
  });

  // Find by id: a string is cast to ObjectId automatically
  const same = await Donor.findById(d._id.toString());

  // Query builder
  const nearby = await Donor.find({
    bloodGroup: 'O-',
    available: true,
    location: {
      $near: { $geometry: { type: 'Point', coordinates: [74.329, 31.5546] }, $maxDistance: 10_000 },
    },
  })
    .select('name phone bloodGroup')   // projection
    .limit(20)
    .lean();                           // plain objects, faster, no document methods

  // Update and return the new version, with validators applied to the update
  const updated = await Donor.findByIdAndUpdate(
    d._id,
    { $set: { available: false } },
    { returnDocument: 'after', runValidators: true },
  );

  console.log(same?.name, nearby.length, updated?.available);
  await mongoose.disconnect();
}

main().catch(console.error);
```

### Documents vs lean objects

```typescript
const doc = await Donor.findById(id);          // a Mongoose document
doc!.available = false;
await doc!.save();                              // runs validation and save hooks

const plain = await Donor.findById(id).lean(); // a plain JavaScript object
// plain.save does not exist; plain is just data
```

> **Difference:** **Mongoose document vs `.lean()` result.** A document is a rich object: it tracks changes, has `save()`, virtuals, getters and casting, and costs more memory and CPU to build. `.lean()` returns plain objects straight from the driver: several times faster for big reads, but without virtuals (unless you add a plugin), defaults on read or `save()`. Use `.lean()` for read-only API responses and lists; use documents when you will modify and save.

### populate: following references

```typescript
// Load donors with the referenced hospital document instead of just its id
const withHospital = await Donor.find({ available: true })
  .populate('hospital', 'name city')   // only name and city of the hospital
  .lean();
```

`populate` runs a **second query** (`Hospital.find({ _id: { $in: [...] } })`) and stitches the results in your Node process. It is convenient, but it is not a database join.

> **Common mistake:** Using `populate` everywhere as if MongoDB were relational, sometimes several levels deep. Each level is another query, and big lists become slow. If you always show the hospital name with a request, use the extended reference pattern (copy the name into the request) or a single `$lookup` aggregation.

### Middleware, validation and other features

| Feature | Example | Use for |
|---|---|---|
| Built-in validators | `required`, `min`, `max`, `enum`, `match`, `minlength` | Basic rules |
| Custom validators | `validate: { validator: (v) => ..., message: '...' }` | Business rules |
| Document middleware | `schema.pre('save', async function () {...})` | Hashing passwords, normalising data |
| Query middleware | `schema.pre('find', function () { this.where({ deletedAt: null }) })` | Hide soft-deleted documents |
| Virtuals | `schema.virtual('canDonate').get(...)` | Computed fields |
| Methods / statics | `schema.methods.x`, `schema.statics.y` | Behaviour on documents / the model |
| Discriminators | `Notification.discriminator('Sms', smsSchema)` | Polymorphic collections |

> **Warning:** `updateOne`, `updateMany` and `findOneAndUpdate` do **not** run `save` middleware, and they skip validators unless you pass `runValidators: true`. If you hash passwords in a `pre('save')` hook and then update a password with `findByIdAndUpdate`, the password is saved in plain text. Hash in the service before updating, or use `doc.save()`.

> **Tip:** Turn on `mongoose.set('sanitizeFilter', true)` early in your app. It wraps any object that starts with `$` in user-supplied filters, which blocks the NoSQL injection attack described in section 30.24. Also keep `strictQuery` in mind: with it on, Mongoose drops filter fields that are not in the schema instead of sending them to MongoDB.

> **In one line:** Mongoose adds schemas, casting, validation, hooks and `populate` on top of the MongoDB driver, and its models are what NestJS injects into your services.

## 30.19 MongoDB in NestJS with @nestjs/mongoose

NestJS has an official integration package, `@nestjs/mongoose`. It lets you define schemas with decorators, registers models in modules, and injects them into services. If you know the NestJS structure from Chapter 23 (NestJS Fundamentals), this will feel familiar: Mongoose models play the role that `PrismaService` played there.

### Install

```bash
npx @nestjs/cli new bloodbridge-mongo-api
cd bloodbridge-mongo-api
npm install @nestjs/mongoose mongoose @nestjs/config class-validator class-transformer
npx nest generate resource donors --no-spec   # choose "REST API", generate CRUD: yes
```

### Project structure

```text
bloodbridge-mongo-api/
├── .env                          MONGODB_URI (not committed)
├── .env.example                  the same keys with fake values (committed)
├── docker-compose.yml            local MongoDB replica set
└── src/
    ├── main.ts                   bootstraps the app, global ValidationPipe
    ├── app.module.ts             ConfigModule + MongooseModule.forRootAsync
    ├── common/
    │   └── parse-object-id.pipe.ts   rejects invalid ids with 400
    └── donors/
        ├── donors.module.ts      registers the Donor model for this module
        ├── donors.controller.ts  HTTP routes
        ├── donors.service.ts     business logic, uses the injected model
        ├── dto/
        │   ├── create-donor.dto.ts
        │   └── nearby-query.dto.ts
        └── schemas/
            └── donor.schema.ts   @Schema class + SchemaFactory
```

### Connecting in the root module

```typescript
// src/app.module.ts
import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { MongooseModule } from '@nestjs/mongoose';
import { DonorsModule } from './donors/donors.module';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }), // loads .env into ConfigService
    MongooseModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        uri: config.getOrThrow<string>('MONGODB_URI'), // crash at startup if missing
        // autoIndex builds schema indexes on startup: handy in dev, often off in prod
        autoIndex: config.get('NODE_ENV') !== 'production',
      }),
    }),
    DonorsModule,
  ],
})
export class AppModule {}
```

`forRootAsync` waits for `ConfigService` before connecting, so the URI comes from the environment, not from code. This matches the configuration approach in Chapter 23.

### Defining the schema with decorators

```typescript
// src/donors/schemas/donor.schema.ts
import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Types } from 'mongoose';

export const BLOOD_GROUPS = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'] as const;
export type BloodGroup = (typeof BLOOD_GROUPS)[number];

// A GeoJSON point as an embedded sub-document without its own _id
@Schema({ _id: false })
export class GeoPoint {
  @Prop({ type: String, enum: ['Point'], default: 'Point' })
  type: 'Point';

  @Prop({ type: [Number], required: true }) // [longitude, latitude]
  coordinates: number[];
}
export const GeoPointSchema = SchemaFactory.createForClass(GeoPoint);

@Schema({ timestamps: true, collection: 'donors' })
export class Donor {
  @Prop({ required: true, trim: true })
  name: string;

  @Prop({ required: true, unique: true })
  phone: string;

  @Prop({ type: String, enum: BLOOD_GROUPS, required: true })
  bloodGroup: BloodGroup;

  @Prop({ default: true })
  available: boolean;

  @Prop()
  lastDonatedAt?: Date;

  @Prop({ type: GeoPointSchema, required: true })
  location: GeoPoint;

  @Prop({ type: Types.ObjectId, ref: 'Hospital' })
  hospital?: Types.ObjectId;

  @Prop({ type: [String], default: [] })
  fcmTokens: string[]; // device tokens for push notifications (Chapter 21)
}

export type DonorDocument = HydratedDocument<Donor>;
export const DonorSchema = SchemaFactory.createForClass(Donor);

// Indexes: add them to the generated schema
DonorSchema.index({ location: '2dsphere' });
DonorSchema.index({ bloodGroup: 1, available: 1, lastDonatedAt: -1 });
```

| Decorator / helper | What it does |
|---|---|
| `@Schema(options)` | Marks a class as a Mongoose schema; options are the normal schema options (`timestamps`, `collection`, `_id`) |
| `@Prop(options)` | Declares a field; options are the normal Mongoose field options (`required`, `default`, `enum`, `type`, `ref`) |
| `SchemaFactory.createForClass(C)` | Builds the real Mongoose `Schema` from the decorated class |
| `HydratedDocument<T>` | The TypeScript type of a full Mongoose document of `T` |

For simple types (`string`, `boolean`, `Date`), `@Prop()` infers the type from TypeScript metadata. For arrays, unions, enums of strings, ObjectIds and nested schemas, pass `type` explicitly, as above.

### Registering the model in a feature module

```typescript
// src/donors/donors.module.ts
import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { Donor, DonorSchema } from './schemas/donor.schema';
import { DonorsController } from './donors.controller';
import { DonorsService } from './donors.service';

@Module({
  imports: [MongooseModule.forFeature([{ name: Donor.name, schema: DonorSchema }])],
  controllers: [DonorsController],
  providers: [DonorsService],
  exports: [DonorsService],
})
export class DonorsModule {}
```

`forFeature` registers the `Donor` model in this module's dependency injection container under a token based on `Donor.name` (the string `"Donor"`).

### DTOs

```typescript
// src/donors/dto/create-donor.dto.ts
import { Type } from 'class-transformer';
import { IsIn, IsLatitude, IsLongitude, IsString, Length, Matches } from 'class-validator';
import { BLOOD_GROUPS, BloodGroup } from '../schemas/donor.schema';

export class CreateDonorDto {
  @IsString() @Length(2, 100)
  name: string;

  @Matches(/^\+\d{10,15}$/)
  phone: string;

  @IsIn(BLOOD_GROUPS)
  bloodGroup: BloodGroup;

  @Type(() => Number) @IsLatitude()
  lat: number;

  @Type(() => Number) @IsLongitude()
  lng: number;
}
```

```typescript
// src/donors/dto/nearby-query.dto.ts
import { Type } from 'class-transformer';
import { IsIn, IsInt, IsLatitude, IsLongitude, IsOptional, Max, Min } from 'class-validator';
import { BLOOD_GROUPS, BloodGroup } from '../schemas/donor.schema';

export class NearbyQueryDto {
  @Type(() => Number) @IsLatitude()
  lat: number;

  @Type(() => Number) @IsLongitude()
  lng: number;

  @IsIn(BLOOD_GROUPS)
  bloodGroup: BloodGroup;

  @IsOptional() @Type(() => Number) @IsInt() @Min(1) @Max(50)
  radiusKm: number = 10;
}
```

The DTO accepts `lat` and `lng` the way mobile apps and Google Maps think, and the service converts to GeoJSON `[lng, lat]` in exactly one place.

### The service: the injected model

```typescript
// src/donors/donors.service.ts
import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { Donor } from './schemas/donor.schema';
import { CreateDonorDto } from './dto/create-donor.dto';
import { NearbyQueryDto } from './dto/nearby-query.dto';

const COOLDOWN_DAYS = 90;

@Injectable()
export class DonorsService {
  constructor(@InjectModel(Donor.name) private readonly donorModel: Model<Donor>) {}

  async create(dto: CreateDonorDto) {
    try {
      return await this.donorModel.create({
        name: dto.name,
        phone: dto.phone,
        bloodGroup: dto.bloodGroup,
        location: { type: 'Point', coordinates: [dto.lng, dto.lat] }, // lng first!
      });
    } catch (err: any) {
      if (err?.code === 11000) throw new ConflictException('Phone already registered');
      throw err;
    }
  }

  async findOne(id: Types.ObjectId) {
    const donor = await this.donorModel.findById(id).lean();
    if (!donor) throw new NotFoundException('Donor not found');
    return donor;
  }

  // Available donors of a group within radiusKm, nearest first, past the 90-day cooldown
  findNearby(q: NearbyQueryDto) {
    const cutoff = new Date(Date.now() - COOLDOWN_DAYS * 86_400_000);
    return this.donorModel.aggregate([
      {
        $geoNear: {
          near: { type: 'Point', coordinates: [q.lng, q.lat] },
          distanceField: 'distanceMeters',
          maxDistance: q.radiusKm * 1000,
          spherical: true,
          query: {
            bloodGroup: q.bloodGroup,
            available: true,
            $or: [{ lastDonatedAt: { $lte: cutoff } }, { lastDonatedAt: { $exists: false } }],
          },
        },
      },
      { $limit: 50 },
      {
        $project: {
          name: 1,
          bloodGroup: 1,
          distanceKm: { $round: [{ $divide: ['$distanceMeters', 1000] }, 1] },
        },
      },
    ]);
  }

  async recordDonation(id: Types.ObjectId) {
    const donor = await this.donorModel
      .findByIdAndUpdate(id, { $set: { lastDonatedAt: new Date() } }, { returnDocument: 'after' })
      .lean();
    if (!donor) throw new NotFoundException('Donor not found');
    return donor;
  }
}
```

Error code `11000` is MongoDB's **duplicate key** error, raised by the unique index on `phone`. Turning it into a `409 Conflict` gives the app a clear message instead of a `500`.

> **Note:** The `$project` stage deliberately leaves out `phone`. A donor's phone number should only be revealed after the donor accepts a request. Shaping the output in the query is a privacy feature, not just an optimisation.

### Validating ids with a pipe

```typescript
// src/common/parse-object-id.pipe.ts
import { BadRequestException, Injectable, PipeTransform } from '@nestjs/common';
import { Types } from 'mongoose';

@Injectable()
export class ParseObjectIdPipe implements PipeTransform<string, Types.ObjectId> {
  transform(value: string): Types.ObjectId {
    // isValid alone accepts any 12-character string, so also check the hex form
    if (!Types.ObjectId.isValid(value) || String(new Types.ObjectId(value)) !== value) {
      throw new BadRequestException('Invalid id');
    }
    return new Types.ObjectId(value);
  }
}
```

### The controller

```typescript
// src/donors/donors.controller.ts
import { Body, Controller, Get, Param, Post, Query } from '@nestjs/common';
import { Types } from 'mongoose';
import { DonorsService } from './donors.service';
import { CreateDonorDto } from './dto/create-donor.dto';
import { NearbyQueryDto } from './dto/nearby-query.dto';
import { ParseObjectIdPipe } from '../common/parse-object-id.pipe';

@Controller('donors')
export class DonorsController {
  constructor(private readonly donors: DonorsService) {}

  @Post()
  create(@Body() dto: CreateDonorDto) {
    return this.donors.create(dto);
  }

  @Get('nearby') // must come before ':id', or "nearby" is treated as an id
  nearby(@Query() q: NearbyQueryDto) {
    return this.donors.findNearby(q);
  }

  @Get(':id')
  findOne(@Param('id', ParseObjectIdPipe) id: Types.ObjectId) {
    return this.donors.findOne(id);
  }

  @Post(':id/donations')
  recordDonation(@Param('id', ParseObjectIdPipe) id: Types.ObjectId) {
    return this.donors.recordDonation(id);
  }
}
```

```typescript
// src/main.ts
import { ValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  app.setGlobalPrefix('api');
  // whitelist strips unknown fields; forbidNonWhitelisted rejects them; transform runs @Type
  app.useGlobalPipes(
    new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true }),
  );
  app.enableShutdownHooks(); // close the Mongo connection cleanly on SIGTERM
  await app.listen(process.env.PORT ?? 3000);
}
bootstrap();
```

```bash
npm run start:dev

curl -X POST http://localhost:3000/api/donors \
  -H "Content-Type: application/json" \
  -d '{"name":"Ayesha Khan","phone":"+923001234567","bloodGroup":"O-","lat":31.5204,"lng":74.3587}'

curl "http://localhost:3000/api/donors/nearby?lat=31.5546&lng=74.329&bloodGroup=O-&radiusKm=10"
```

### Transactions in NestJS

Inject the connection and use Mongoose's `connection.transaction` helper, which wraps the driver's `withTransaction`:

```typescript
import { Injectable } from '@nestjs/common';
import { InjectConnection, InjectModel } from '@nestjs/mongoose';
import { Connection, Model } from 'mongoose';

@Injectable()
export class IssuesService {
  constructor(
    @InjectConnection() private readonly connection: Connection,
    @InjectModel('Stock') private readonly stock: Model<any>,
    @InjectModel('Issue') private readonly issues: Model<any>,
  ) {}

  issueUnit(bankId: string, requestId: string) {
    return this.connection.transaction(async (session) => {
      const res = await this.stock.updateOne(
        { bankId, bloodGroup: 'O-', units: { $gt: 0 } },
        { $inc: { units: -1 } },
        { session },
      );
      if (res.modifiedCount !== 1) throw new Error('No O- units left');
      await this.issues.create([{ requestId, bloodGroup: 'O-', at: new Date() }], { session });
    });
  }
}
```

`Model.create` with a session needs an **array** of documents as the first argument; that is a Mongoose rule.

### Testing services with a mocked model

```typescript
// src/donors/donors.service.spec.ts
import { Test } from '@nestjs/testing';
import { getModelToken } from '@nestjs/mongoose';
import { DonorsService } from './donors.service';
import { Donor } from './schemas/donor.schema';

describe('DonorsService', () => {
  it('builds a $geoNear pipeline with lng first', async () => {
    const aggregate = jest.fn().mockResolvedValue([]);
    const module = await Test.createTestingModule({
      providers: [DonorsService, { provide: getModelToken(Donor.name), useValue: { aggregate } }],
    }).compile();

    await module
      .get(DonorsService)
      .findNearby({ lat: 31.55, lng: 74.33, bloodGroup: 'O-', radiusKm: 10 });

    const stage = aggregate.mock.calls[0][0][0].$geoNear;
    expect(stage.near.coordinates).toEqual([74.33, 31.55]);
    expect(stage.maxDistance).toBe(10_000);
  });
});
```

`getModelToken(Donor.name)` gives the same token `@InjectModel(Donor.name)` uses, so you can replace the real model with a fake. For integration tests against a real database, use the `mongodb-memory-server` package or a disposable Docker container, as described for PostgreSQL in Chapter 24.

> **Real-world example:** NOX's main data (users, organisations, devices, permissions) is strongly relational and stays in PostgreSQL with Prisma. A second NestJS module could write the high-volume GPS history to MongoDB through `@nestjs/mongoose`, using a time series collection (section 30.22). One NestJS app can use both: `PrismaService` for relational data and injected Mongoose models for telemetry. This is called **polyglot persistence**: using more than one kind of database, each for what it does best.

> **In one line:** In NestJS, `MongooseModule.forRootAsync` connects, `@Schema`/`@Prop` and `SchemaFactory` define schemas, `MongooseModule.forFeature` registers models, and `@InjectModel` injects them into services.

## 30.20 MongoDB with Prisma

You meet Prisma in depth in Chapter 31 (Prisma ORM). Prisma also has a MongoDB connector, which gives you the same type-safe client (`prisma.donor.findMany(...)`) on top of MongoDB.

> **Warning:** Check versions before you start. At the time of writing, Prisma ORM 7 does **not** support MongoDB, and Prisma's documentation tells MongoDB users to stay on Prisma ORM 6. The next major version (Prisma ORM 8) brings MongoDB back through a new, early-access package with a different setup. The schema-file approach below is the stable Prisma 6 way. Read the current "MongoDB" page in the Prisma docs before choosing.

### A local replica set first

Prisma uses transactions internally for nested writes, so it **requires a replica set**. Here is a single-node replica set for development:

```yaml
# docker-compose.yml (development only: no auth, bound to this machine)
services:
  mongo:
    image: mongo:8
    command: ["--replSet", "rs0", "--bind_ip_all"]
    ports:
      - "127.0.0.1:27017:27017"   # reachable only from this computer
    volumes:
      - mongo-data:/data/db
    healthcheck:
      # Initiate the replica set on first start; afterwards just report its status
      test: >
        mongosh --quiet --eval "try { rs.status().ok } catch (e)
        { rs.initiate({ _id: 'rs0', members: [{ _id: 0, host: 'localhost:27017' }] }).ok }"
      interval: 5s
      timeout: 10s
      retries: 10

volumes:
  mongo-data:
```

```bash
docker compose up -d
docker compose ps                     # wait until the service shows "healthy"
mongosh "mongodb://localhost:27017/?replicaSet=rs0" --eval "rs.status().members[0].stateStr"
# PRIMARY
```

> **Note:** A replica set with authentication also needs a shared key file between members, which is why this development setup has no password. Never expose it to a network. Atlas gives you a secured replica set with no extra work.

### The schema file

```bash
npm install prisma@6 @prisma/client@6 --save-exact
npx prisma init --datasource-provider mongodb
```

```ini
# .env
DATABASE_URL="mongodb://localhost:27017/bloodbridge?replicaSet=rs0"
```

```text
// prisma/schema.prisma (Prisma 6, MongoDB connector)
generator client {
  provider = "prisma-client-js"
}

datasource db {
  provider = "mongodb"
  url      = env("DATABASE_URL")
}

// A composite type: an embedded document, not a separate collection
type GeoPoint {
  type        String  @default("Point")
  coordinates Float[]                     // [lng, lat]
}

model Hospital {
  id       String    @id @default(auto()) @map("_id") @db.ObjectId
  name     String
  city     String
  requests Request[]                      // one-to-many, by reference

  @@map("hospitals")
}

model Request {
  id          String   @id @default(auto()) @map("_id") @db.ObjectId
  bloodGroup  String
  unitsNeeded Int
  status      String   @default("open")
  hospitalId  String   @db.ObjectId
  hospital    Hospital @relation(fields: [hospitalId], references: [id])
  createdAt   DateTime @default(now())

  @@index([hospitalId])
  @@map("requests")
}

model Donor {
  id            String    @id @default(auto()) @map("_id") @db.ObjectId
  name          String
  phone         String    @unique
  bloodGroup    String
  available     Boolean   @default(true)
  lastDonatedAt DateTime?
  location      GeoPoint                    // embedded composite type
  tags          String[]

  @@map("donors")
}
```

| Piece | Meaning in MongoDB |
|---|---|
| `@id @default(auto()) @map("_id") @db.ObjectId` | The `_id` field, an ObjectId generated automatically, exposed as `id` in TypeScript |
| `@db.ObjectId` on `hospitalId` | Store the reference as an ObjectId, not a string |
| `type GeoPoint { ... }` | A **composite type**: an embedded document inside the parent |
| `@@map("donors")` | The collection name |
| `@@index`, `@unique` | Indexes that `prisma db push` creates |

### db push instead of migrations

MongoDB has no tables to alter, so Prisma's migration system (`prisma migrate`) does not apply. You use `db push`, which creates collections and indexes from the schema and regenerates the client:

```bash
npx prisma db push        # sync indexes and collections, then generate the client
npx prisma studio         # browse the data in a web UI
```

### Querying

```typescript
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  // A nested write: creates the hospital and a request in one call (uses a transaction)
  const hospital = await prisma.hospital.create({
    data: {
      name: 'Services Hospital',
      city: 'Lahore',
      requests: { create: [{ bloodGroup: 'O-', unitsNeeded: 2 }] },
    },
    include: { requests: true },
  });

  // Relation queries look exactly like PostgreSQL ones
  const open = await prisma.request.findMany({
    where: { status: 'open', hospital: { city: 'Lahore' } },
    include: { hospital: { select: { name: true } } },
    orderBy: { createdAt: 'desc' },
    take: 20,
  });

  // Geospatial queries are not in Prisma's API: use aggregateRaw with a pipeline
  const nearby = await prisma.donor.aggregateRaw({
    pipeline: [
      {
        $geoNear: {
          near: { type: 'Point', coordinates: [74.329, 31.5546] },
          distanceField: 'distanceMeters',
          maxDistance: 10000,
          spherical: true,
          query: { bloodGroup: 'O-', available: true },
        },
      },
      { $limit: 20 },
    ],
  });

  console.log(hospital.requests.length, open.length, nearby);
}

main().finally(() => prisma.$disconnect());
```

Prisma cannot declare a `2dsphere` index in the schema, so create it once yourself, for example with `prisma.$runCommandRaw({ createIndexes: 'donors', indexes: [{ key: { location: '2dsphere' }, name: 'location_2dsphere' }] })` in a setup script, or in `mongosh`.

> **Difference:** **Prisma vs Mongoose for MongoDB.** Prisma gives you the same type-safe API you use with PostgreSQL, generated types, and relation queries that read like SQL relations, which is great if your team already knows Prisma. But it hides much of MongoDB (geo queries, aggregation and special indexes go through raw methods), requires a replica set, and its MongoDB support is moving between major versions. Mongoose exposes the whole MongoDB feature set, has a large ecosystem and is the default in NestJS's official docs. For a MongoDB-centred project, Mongoose is usually the safer choice today.

> **In one line:** Prisma can model MongoDB collections with `@db.ObjectId`, composite types and relations, synced by `prisma db push` on a replica set, but check version support first and use raw methods for MongoDB-only features.

## 30.21 MongoDB from Python and FastAPI

ScamShield AI's backend is Python with FastAPI (Chapter 26). The official Python driver is **PyMongo**, which now includes an asynchronous API, `AsyncMongoClient`. MongoDB recommends it over the older separate async library, Motor, for new code.

```bash
pip install fastapi "uvicorn[standard]" pymongo
```

```python
# main.py
import os
from contextlib import asynccontextmanager
from datetime import datetime, timezone

from fastapi import FastAPI
from pydantic import BaseModel, Field
from pymongo import AsyncMongoClient, DESCENDING

client = AsyncMongoClient(os.environ["MONGODB_URI"])  # one client for the whole app
scans = client["scamshield"]["scans"]


@asynccontextmanager
async def lifespan(app: FastAPI):
    await scans.create_index([("userId", 1), ("createdAt", DESCENDING)])
    yield
    await client.close()  # close the pool on shutdown


app = FastAPI(lifespan=lifespan)


class ScanIn(BaseModel):
    user_id: str
    text: str = Field(min_length=1, max_length=5000)


@app.post("/scans")
async def create_scan(body: ScanIn):
    doc = {
        "userId": body.user_id,
        "text": body.text,
        "verdict": "pending",  # filled in later by the OpenAI classifier
        "createdAt": datetime.now(timezone.utc),
    }
    result = await scans.insert_one(doc)
    return {"id": str(result.inserted_id)}  # ObjectId is not JSON: convert to str


@app.get("/users/{user_id}/scans")
async def history(user_id: str):
    cursor = scans.find({"userId": user_id}, {"text": 1, "verdict": 1, "createdAt": 1})
    docs = await cursor.sort("createdAt", DESCENDING).limit(20).to_list()
    return [{**d, "_id": str(d["_id"])} for d in docs]
```

> **Common mistake:** Returning raw MongoDB documents from an API. `ObjectId` and `Decimal128` are not JSON types, so FastAPI fails to serialise them and NestJS sends odd shapes. Convert `_id` to a string (and usually rename it to `id`) at the edge, in a response model, DTO or `toJSON` transform.

> **In one line:** In FastAPI, use PyMongo's `AsyncMongoClient` as a single shared client, create indexes at startup, and convert ObjectIds to strings before returning JSON.

## 30.22 Time series collections and change streams

### Time series collections

A **time series collection** is a collection optimised for measurements over time: GPS points, sensor readings, prices. Internally MongoDB groups documents into buckets by the `metaField` and time (the bucket pattern from section 30.13, done for you), compresses them and indexes them well.

```javascript
use nox

db.createCollection("locations", {
  timeseries: {
    timeField: "at",            // required: a BSON date in every document
    metaField: "device",        // what the series is about; used for grouping
    granularity: "seconds"      // roughly how often a series receives data
  },
  expireAfterSeconds: 60 * 60 * 24 * 90   // keep 90 days of history automatically
})

// Insert like any collection: one document per measurement
db.locations.insertOne({
  at: new Date(),
  device: { id: "NOX-1042", orgId: "org-7" },
  location: { type: "Point", coordinates: [74.3511, 31.5209] },
  speedKmh: 45,
  battery: 81
})

// Query one device's last hour
db.locations.find({
  "device.id": "NOX-1042",
  at: { $gte: new Date(Date.now() - 60 * 60 * 1000) }
}).sort({ at: 1 })
```

> **Difference:** **time series collection vs manual bucket pattern.** A time series collection gives you bucketing, compression, automatic expiry and good default indexing with a normal insert API, but you choose `timeField` and `metaField` once at creation, and some update and delete operations are restricted. The manual bucket pattern gives full control (custom summaries such as `maxSpeed` inside each bucket) at the cost of writing and maintaining the logic yourself. Prefer time series collections for new telemetry.

### Change streams: react to changes

A **change stream** lets your app subscribe to inserts, updates and deletes on a collection, database or whole cluster, in real time. It reads from the oplog, so it **needs a replica set**.

```typescript
// Push every new urgent request to connected dashboards via Socket.IO (Chapter 25)
import { Server } from 'socket.io';
import { MongoClient } from 'mongodb';

export async function watchUrgentRequests(io: Server, client: MongoClient) {
  const requests = client.db('bloodbridge').collection('requests');

  const stream = requests.watch([
    { $match: { operationType: 'insert', 'fullDocument.urgency': 'critical' } },
  ]);

  for await (const change of stream) {
    if (change.operationType === 'insert') {
      const r = change.fullDocument;
      io.to(`city:${r.city}`).emit('request:critical', {
        id: r._id.toString(),
        bloodGroup: r.bloodGroup,
      });
    }
  }
}
```

Each change event has a **resume token** (`change._id`). Store the last one, and after a restart pass `{ resumeAfter: token }` to `watch` so you do not miss changes that happened while the app was down.

> **Difference:** **change streams vs polling vs emitting from the service.** Polling (`find` every 5 seconds) is simple but slow and wasteful. Emitting a Socket.IO event right after `insertOne` in your service is the simplest real-time option, but misses changes made by other services or scripts. A change stream catches every change from every writer, in order, and can resume after a crash, at the cost of needing a replica set and a long-running listener process.

> **In one line:** Time series collections store measurements efficiently with automatic bucketing and expiry, and change streams let your app react to database changes in real time.

> **Looking ahead:** More apps are being built around events: a change in the database triggers a notification, a search index update or an AI processing step. Change streams, and similar features such as logical replication in PostgreSQL, make the database itself a source of those events. Expect event-driven designs to become common even in small projects, often through managed services that turn database changes into triggers. What to learn now: how resume tokens work and how to write **idempotent** consumers, so a change processed twice after a restart does no harm.

## 30.23 MongoDB Atlas

**Atlas** is MongoDB's managed cloud service. It runs on AWS, Google Cloud or Azure, and handles servers, replica sets, upgrades, backups and monitoring for you.

### Creating a free cluster, step by step

1. Sign up at the MongoDB Atlas website and create a **project** (for example "BloodBridge").
2. Create a **cluster**. Choose the free tier for learning, a cloud provider and the region closest to your users and your API server (for Pakistan, a Middle East or Asia region such as Bahrain or Mumbai is usually closer than Europe or the USA).
3. Under **Database Access**, create a database user, for example `bloodbridge-api`, with a long generated password and the role "Read and write to any database" (or, better, a custom role limited to one database).
4. Under **Network Access**, add the IP addresses that may connect: your home IP for development and your server's IP for production.
5. Click **Connect**, choose "Drivers", and copy the `mongodb+srv://` connection string into your `.env` as `MONGODB_URI`, adding the database name after the host.

```ini
# retryWrites=true and w=majority are already the defaults, so no options are needed
MONGODB_URI=mongodb+srv://bloodbridge-api:LONG_PASSWORD@cluster0.abcd123.mongodb.net/bloodbridge
```

> **Warning:** Adding `0.0.0.0/0` ("allow access from anywhere") to the IP access list is the most common Atlas shortcut, often because a host like Vercel or Railway has changing IP addresses. It means the password is your only protection. If you must do it, use a long random password, a user limited to one database, and consider the provider's private networking or static outbound IP options for production.

### What Atlas adds beyond hosting

| Feature | What it gives you |
|---|---|
| Automated backups | Snapshots and point-in-time restore on paid tiers |
| Performance Advisor | Index suggestions based on slow queries |
| Real-time metrics and alerts | CPU, connections, slow operations, disk |
| Atlas Search | Full-text search with typo tolerance, autocomplete and relevance, via the `$search` stage |
| Atlas Vector Search | Similarity search over embeddings, via the `$vectorSearch` stage |
| Triggers | Run a function when data changes or on a schedule |
| Online Archive / tiering | Move old data to cheaper storage |

### Atlas Vector Search, briefly

In Volume 2 you will turn text into **embeddings** (lists of numbers that capture meaning) with the OpenAI API and search for similar items, the basis of retrieval-augmented generation (RAG). Atlas can store embeddings next to normal fields and search them:

```javascript
// Find the 5 past scam messages most similar to a new one (needs a vector index on "embedding")
db.scans.aggregate([
  {
    $vectorSearch: {
      index: "scan_embeddings",       // a vector search index created in Atlas
      path: "embedding",              // the field holding the numbers
      queryVector: newMessageEmbedding, // array of numbers from the embeddings API
      numCandidates: 100,             // how many to consider before picking the best
      limit: 5,
      filter: { verdict: "scam" }     // pre-filter on indexed fields
    }
  },
  { $project: { text: 1, category: 1, score: { $meta: "vectorSearchScore" } } }
])
```

> **Real-world example:** ScamShield AI could store every confirmed scam with its embedding in Atlas. When a user pastes a new Urdu or English message, the API embeds it, runs `$vectorSearch` for the closest known scams, and gives those examples to the OpenAI model as context: "this looks like the 'Jazzcash verification' scam reported 214 times". The same database holds the scan history, the reports and the vectors, so there is one system to secure and back up.

> **In one line:** Atlas is managed MongoDB with backups, monitoring, search and vector search; secure it with a least-privilege user, a strict IP access list and a secret connection string.

> **Looking ahead:** MongoDB has moved search and vector search closer to the core database, and it has started to make these features available outside Atlas for self-managed servers too. Expect more AI apps to keep embeddings next to the documents they describe, so one query can filter by normal fields and search by meaning together. Dedicated vector databases will likely remain for very large or specialised workloads. What to learn now: how embeddings and similarity search work (Volume 2, Chapter 7), and how to design a document so that its text, metadata and vector stay in sync.

## 30.24 Security, operations and backups

### Lock it down

- **Enable authentication.** Docker's `MONGO_INITDB_ROOT_*` variables and Atlas do this. A server without a password is an open door.
- **Never expose port 27017 to the internet.** Bind it to `127.0.0.1` or a private network (`-p 127.0.0.1:27017:27017` in Docker). Many thousands of open MongoDB servers were wiped and held to ransom in a well-known wave of attacks in 2017, simply because they had no password and a public port.
- **Least privilege.** The application gets a user with `readWrite` on its own database only. Admin users are for humans doing admin work.
- **TLS** for every connection that leaves the machine (Atlas enforces it).
- **Secrets** in environment variables or a secret manager, never in code (Chapter 3, The Terminal and Linux, and Chapter 9).

```javascript
// Create an application user limited to one database
use admin
db.createUser({
  user: "bloodbridge_api",
  pwd: passwordPrompt(),                     // asks for the password instead of logging it
  roles: [{ role: "readWrite", db: "bloodbridge" }]
})
```

### NoSQL injection

SQL injection (Chapter 28) has a MongoDB cousin. Look at this login handler:

```typescript
// DANGEROUS: the filter comes straight from the JSON body
app.post('/login', async (req, res) => {
  const user = await users.findOne({ email: req.body.email, password: req.body.password });
  // ...
});
```

An attacker sends:

```json
{ "email": "admin@bloodbridge.pk", "password": { "$ne": null } }
```

The filter becomes `{ email: "admin@...", password: { $ne: null } }`, which matches the admin whatever the password is. The attacker is in. (Storing plain passwords is a second bug; Chapter 24 shows hashing.)

How to prevent it:

- **Validate types at the boundary.** A DTO with `@IsString()` (NestJS), a Zod `z.string()` or a Pydantic `str` field rejects an object where a string is expected. This is the main fix.
- **Never pass user input as a whole filter or update document.** Build filters from known fields: `{ email: String(dto.email) }`.
- **Use Mongoose's `sanitizeFilter`**, which neutralises `$` operators in user-supplied filter values.
- **Never use `$where` or `$function`** with user input; they run JavaScript on the server.

> **Common mistake:** Thinking "MongoDB has no SQL, so it has no injection". Any time user input changes the **structure** of a query instead of only its values, you have injection. In MongoDB the structure is a JSON object, and JSON bodies can contain objects.

### Backups and restores

```bash
# Dump one database to a single compressed archive file
mongodump --uri="$MONGODB_URI" --archive=bloodbridge-$(date +%F).gz --gzip

# Restore it (into an empty or test database first, to check it works)
mongorestore --uri="mongodb://localhost:27017" --archive=bloodbridge-2026-11-07.gz --gzip

# Export one collection as JSON lines, and import it back
mongoexport --uri="$MONGODB_URI" --collection=donors --out=donors.jsonl
mongoimport --uri="mongodb://localhost:27017/bloodbridge" --collection=donors --file=donors.jsonl
```

> **Difference:** **`mongodump` vs `mongoexport`.** `mongodump` writes BSON with all types preserved (ObjectIds, dates, decimals) plus index definitions: use it for backups. `mongoexport` writes JSON or CSV for humans and other tools: use it to move data into a spreadsheet or another system, not as a backup, because type information can be lost.

> **Warning:** A backup you have never restored is a hope, not a backup. Schedule `mongodump` (or rely on Atlas backups), copy the files off the server, and restore into a test database regularly to prove it works.

### Monitoring basics

```javascript
db.serverStatus().connections      // current and available connections
db.currentOp({ secs_running: { $gt: 5 } })   // operations running longer than 5 seconds
db.setProfilingLevel(1, { slowms: 100 })      // log operations slower than 100 ms
db.system.profile.find().sort({ ts: -1 }).limit(5)   // the slowest recent ones
```

> **In one line:** Secure MongoDB with authentication, private networking, least-privilege users and type-validated input (to stop NoSQL injection), back up with `mongodump` or Atlas, and test your restores.

> **Looking ahead:** MongoDB already offers **Queryable Encryption**, which encrypts fields on the client so the server stores and searches data it cannot read, and it has been adding more query types to it. Privacy laws keep spreading, so expect more apps to encrypt sensitive fields such as phone numbers and health data on the client, in MongoDB and in other databases. What to learn now: the basics in this section, authentication, network rules and input validation, plus the idea of encrypting individual fields and keeping the keys outside the database.

## 30.25 MongoDB vs PostgreSQL

| Topic | MongoDB | PostgreSQL |
|---|---|---|
| Data model | Documents (nested objects and arrays) in collections | Rows in tables with fixed columns; `JSONB` for documents |
| Schema | Flexible; enforced by app and optional `$jsonSchema` | Enforced by the database; changed with migrations |
| Relationships | Embedding, or references with `$lookup` / `populate` | Foreign keys with real constraints and fast joins |
| Transactions | Single-document always atomic; multi-document on replica sets | Full ACID transactions everywhere, the core design |
| Query language | MQL (JSON-like filters) and aggregation pipelines | SQL, a standard known by nearly everyone |
| Scaling writes | Built-in sharding | Mostly vertical; sharding through extensions such as Citus |
| Geospatial | Built in (`2dsphere`) | PostGIS extension (very powerful) |
| Full-text and vector search | Text indexes; Atlas Search and Vector Search | Built-in full-text search; `pgvector` extension |
| Integrity checks | Unique indexes, validators; no foreign keys | Foreign keys, `CHECK`, unique, `NOT NULL`, triggers |
| Tooling in your stack | Mongoose, `@nestjs/mongoose`, Prisma 6 | Prisma, TypeORM, Drizzle, `pg` |
| Licence | Server Side Public License (SSPL) for Community | PostgreSQL License (permissive open source) |

> **Difference:** **MongoDB vs PostgreSQL `JSONB`.** PostgreSQL can store a whole document in a `JSONB` column, index it with GIN and query inside it, so "I need flexible fields" alone is not a reason to choose MongoDB. A common design is relational columns for the core facts plus a `JSONB` column for the variable parts (product attributes, raw webhook payloads). Choose MongoDB when **most** of your data is document-shaped and you want the document model, the developer experience and the scaling tools built around it.

### When to choose MongoDB

- Most data is naturally hierarchical and read as a whole: content, catalogues with varied attributes, user profiles with settings, chat messages, AI scan results with variable outputs.
- The shape changes often, or differs between records, and you control it well in the application.
- Write volume is very high (events, logs, telemetry) and you may need to shard.
- You want one managed platform for documents, search and vectors (Atlas).
- The team or the client's existing system already uses it.

### When to choose PostgreSQL

- The data is strongly relational with many-to-many relationships and integrity rules: users, organisations, roles, orders, payments, inventory, bookings.
- You need multi-row transactions on most writes, or the money and stock must always add up.
- You need ad-hoc reporting with complex joins, or analysts who know SQL.
- You want the most standard, portable skill and the widest ORM support. This is why the book uses PostgreSQL as the default.

> **Real-world example:** For the reader's projects: **NOX** (organisations, users, devices, permissions, lock commands) and **BloodBridge** (donors, hospitals, requests, matches, cooldown rules) are relational at their core, so PostgreSQL is the right primary database, with MongoDB as an optional home for high-volume GPS history. **Pillpoint** (pharmacies, medicines, stock levels) is relational too. **ScamShield AI** (independent scans with variable model output, embeddings and dashboards) is the most natural MongoDB fit of the five.

> **Common mistake:** Choosing MongoDB "because it is easier to start" and then rebuilding a relational database inside it: references everywhere, `populate` on every endpoint, hand-written checks for things foreign keys would enforce, and transactions around every write. If you notice this, your data is relational. Move it to PostgreSQL, or redesign around embedding.

> **In one line:** Choose MongoDB for document-shaped, fast-changing or very high-volume data, and PostgreSQL for relational data with integrity rules and transactions; many real systems use both.

> **From the past:** In October 2018 MongoDB Inc. changed the licence of its community server from the AGPL to a new licence it had written, the **Server Side Public License** (SSPL). The SSPL requires any company that offers MongoDB as a service to publish the source code of its whole service stack, a rule aimed at large cloud providers. The Open Source Initiative did not approve it as an open-source licence, and Linux distributions such as Debian, Fedora and Red Hat Enterprise Linux dropped MongoDB from their packages. In January 2019 Amazon launched **DocumentDB**, its own database that is compatible with much of the MongoDB API. The lesson for you: a database's licence and owner are part of your technical choice, because they decide who can host it and what happens if the company changes course.

## 30.26 Putting it all together: the ScamShield AI scans module

We now build the storage layer for ScamShield AI scans in NestJS, end to end. The Flutter app sends a message, the NestJS API stores it, a Python worker (Chapter 26) fills in the OpenAI verdict, the user sees their history, and an admin dashboard shows statistics.

```text
 Flutter app ──POST /api/scans──────────► NestJS ScansController
      ▲                                        │ insertOne (verdict: "pending")
      │                                        ▼
      │                                   MongoDB: scamshield.scans
      │                                        ▲
      │                  FastAPI worker ───────┘ $set verdict, confidence
      │                  (OpenAI classifier)
      │
      └──GET /api/scans/me?before=<id>── range-paginated history (index)
 Admin web ──GET /api/scans/stats────── $facet: totals, per day, top links
```

**Step 1: the database.** Start the replica set from section 30.20 with `docker compose up -d` and set `MONGODB_URI=mongodb://localhost:27017/scamshield?replicaSet=rs0`.

**Step 2: the schema, with the indexes the queries need.**

```typescript
// src/scans/schemas/scan.schema.ts
import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';

@Schema({ timestamps: true, collection: 'scans' })
export class Scan {
  @Prop({ required: true })
  userId: string;

  @Prop({ required: true, maxlength: 5000 })
  text: string;

  @Prop({ type: String, enum: ['en', 'ur', 'mixed'], required: true })
  language: 'en' | 'ur' | 'mixed';

  @Prop({ type: String, enum: ['pending', 'scam', 'suspicious', 'safe'], default: 'pending' })
  verdict: string;

  @Prop({ min: 0, max: 1 })
  confidence?: number;

  @Prop({ type: [String], default: [] })
  links: string[];

  @Prop()
  modelVersion?: string;

  createdAt?: Date; // added by timestamps: true
}

export type ScanDocument = HydratedDocument<Scan>;
export const ScanSchema = SchemaFactory.createForClass(Scan);

ScanSchema.index({ userId: 1, _id: -1 });            // history: equality, then sort
ScanSchema.index({ verdict: 1, createdAt: -1 });     // dashboard: match by verdict and date
```

**Step 3: the service.**

```typescript
// src/scans/scans.service.ts
import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { Scan } from './schemas/scan.schema';

@Injectable()
export class ScansService {
  constructor(@InjectModel(Scan.name) private readonly scans: Model<Scan>) {}

  create(userId: string, text: string, language: Scan['language']) {
    // Extract links once, at write time (the computed pattern)
    const links = text.match(/https?:\/\/\S+/g) ?? [];
    return this.scans.create({ userId, text, language, links });
  }

  // Range pagination: newest first, 20 at a time, "before" is the last _id seen
  history(userId: string, before?: Types.ObjectId) {
    const filter: Record<string, unknown> = { userId };
    if (before) filter._id = { $lt: before };
    return this.scans
      .find(filter, { text: 1, verdict: 1, confidence: 1, createdAt: 1 })
      .sort({ _id: -1 })
      .limit(20)
      .lean();
  }

  // One round trip for the whole dashboard
  async stats(days = 7) {
    const since = new Date(Date.now() - days * 86_400_000);
    const [result] = await this.scans.aggregate([
      { $match: { createdAt: { $gte: since }, verdict: { $ne: 'pending' } } },
      {
        $facet: {
          totals: [{ $group: { _id: '$verdict', n: { $sum: 1 } } }],
          perDay: [
            { $match: { verdict: 'scam' } },
            {
              $group: {
                _id: {
                  $dateToString: {
                    format: '%Y-%m-%d',
                    date: '$createdAt',
                    timezone: 'Asia/Karachi',
                  },
                },
                n: { $sum: 1 },
              },
            },
            { $sort: { _id: 1 } },
          ],
          topLinks: [
            { $match: { verdict: 'scam' } },
            { $unwind: '$links' },
            { $group: { _id: '$links', n: { $sum: 1 } } },
            { $sort: { n: -1 } },
            { $limit: 10 },
          ],
        },
      },
    ]);
    return result;
  }
}
```

**Step 4: the controller** follows the donors controller in section 30.19: `POST /scans` with a DTO validated by `class-validator`, `GET /scans/me` with an optional `before` query parameter parsed by `ParseObjectIdPipe`, and `GET /scans/stats` protected by an admin role guard (Chapter 24).

**Step 5: the worker writes the verdict.** The Python worker updates only the fields it owns, with an atomic `$set`, and only if the scan is still pending, so a retry never overwrites a newer result:

```python
await scans.update_one(
    {"_id": scan_id, "verdict": "pending"},
    {"$set": {"verdict": verdict, "confidence": score, "modelVersion": "v3"}},
)
```

**Step 6: database-level safety net.** Add a validator in `warn` mode (section 30.14) requiring `userId`, `text`, `language` and `verdict`, so a bug in any of the three writers shows up in the logs.

**Step 7: verify the indexes.** In `mongosh`, check that both main queries use an index:

```javascript
db.scans.find({ userId: "u1" }).sort({ _id: -1 }).limit(20)
  .explain("executionStats").queryPlanner.winningPlan
// look for IXSCAN on userId_1__id_-1 and no SORT stage

db.scans.aggregate([
  { $match: { createdAt: { $gte: ISODate("2026-11-01") }, verdict: { $ne: "pending" } } }
]).explain()
```

**Step 8: test and ship.** Unit-test the service with a mocked model (section 30.19), run an integration test against `mongodb-memory-server`, point production at an Atlas cluster in the region closest to the API server, schedule backups, and add Performance Advisor alerts for slow queries.

> **Key idea:** Every decision in this module came from a query: the history screen gave `{ userId: 1, _id: -1 }` and range pagination, the dashboard gave `$facet` and `{ verdict: 1, createdAt: -1 }`, link statistics gave the extracted `links` array, and having several writers gave the validator. That is MongoDB schema design in practice.

## MongoDB cheat sheet

| Goal | Command |
|---|---|
| Start MongoDB in Docker | `docker run -d --name mongo -p 127.0.0.1:27017:27017 -v mongo-data:/data/db mongo:8` |
| Open the shell | `mongosh "mongodb://localhost:27017"` |
| List / switch databases | `show dbs` · `use bloodbridge` |
| List collections | `show collections` |
| Insert | `db.c.insertOne({...})` · `db.c.insertMany([...])` |
| Find with filter and projection | `db.c.find({ a: 1 }, { name: 1, _id: 0 })` |
| Nested field / array element | `{ "address.city": "Lahore" }` · `{ tags: "x" }` |
| Range / list / or | `{ age: { $gte: 18 } }` · `{ g: { $in: [...] } }` · `{ $or: [...] }` |
| Sort, page | `.sort({ createdAt: -1 }).limit(20)`; range-paginate with `_id: { $lt: last }` |
| Count | `db.c.countDocuments({...})` |
| Update fields | `db.c.updateOne(f, { $set: {...}, $inc: { n: 1 } })` |
| Arrays | `$push` · `$addToSet` · `$pull` · `"items.$.qty"` |
| Upsert | `db.c.updateOne(f, { $set: {...} }, { upsert: true })` |
| Delete | `db.c.deleteOne(f)` · `db.c.deleteMany(f)` (count first!) |
| Indexes | `db.c.createIndex({ a: 1, b: -1 })` · `getIndexes()` · `dropIndex(name)` |
| Geo / TTL / text index | `{ loc: "2dsphere" }` · `{ at: 1 }, { expireAfterSeconds: n }` · `{ f: "text" }` |
| Explain a query | `.explain("executionStats")`: want IXSCAN, low docs examined |
| Aggregate | `db.c.aggregate([{ $match }, { $group }, { $sort }, { $project }])` |
| Join | `{ $lookup: { from, localField, foreignField, as } }` |
| Backup / restore | `mongodump --uri=... --archive=f.gz --gzip` · `mongorestore ...` |
| Replica set status | `rs.status()` |

## Chapter summary

- **NoSQL** databases appeared when web-scale apps hit the limits of scaling, changing and mapping relational schemas. MongoDB (10gen, open-sourced in 2009) is the leading **document database**.
- Data lives in **databases → collections → documents**. A document is a JSON-like tree stored as **BSON**, with an `_id` (an **ObjectId** by default: 12 bytes, time-ordered, generated anywhere). The document size limit is 16 MB.
- Run MongoDB in Docker for development and connect with **`mongosh`** or a driver using a `mongodb://` or `mongodb+srv://` connection string. Databases and collections are created lazily.
- **CRUD:** `insertOne/insertMany`, `find` with **filters** and **projections** returning cursors, update operators (`$set`, `$unset`, `$inc`, `$push`, `$addToSet`, `$pull`, positional `$`), **upsert**, `findOneAndUpdate`, and deletes. Single-document writes are **atomic**.
- **Query operators** cover comparisons, logic, existence, arrays (`$elemMatch`, `$all`), regex and `$expr`. Use dot notation for nested fields. Use range pagination instead of big `skip` values.
- **Indexes** turn collection scans into index scans. Order compound indexes by the **ESR rule**; use multikey, unique, partial, text, **2dsphere** and **TTL** indexes where they fit; check with `explain("executionStats")`.
- **Geospatial:** store GeoJSON `[lng, lat]`, index with `2dsphere`, query with `$near`, `$geoNear` (with a distance field), `$geoWithin` and `$geoIntersects`.
- The **aggregation pipeline** transforms documents through stages: `$match` early, then `$group`, `$project`/`$addFields`, `$unwind`, `$lookup`, `$sort`, `$limit`, `$facet`, `$bucket`, and `$merge`/`$out` for materialised results.
- **Schema design** follows the queries: embed what is read together and bounded; reference what is shared or unbounded; avoid unbounded arrays; use the extended reference, **bucket**, computed and subset patterns.
- **`$jsonSchema` validation** enforces rules in the database; combine it with DTO and Mongoose validation.
- **Multi-document transactions** need a replica set; use `withTransaction` and pass the session to every operation. Write concern, read concern and read preference control durability and consistency.
- **Replica sets** give copies and automatic failover; **sharding** splits data across replica sets by a well-chosen shard key.
- From code: the official **driver**, **Mongoose** (schemas, validation, hooks, `populate`, `lean`), **`@nestjs/mongoose`** (`forRootAsync`, `@Schema`, `@Prop`, `forFeature`, `@InjectModel`), **Prisma** (MongoDB on Prisma 6, `db push`, replica set required) and **PyMongo**'s async client for FastAPI.
- **Time series collections** store telemetry efficiently; **change streams** push database changes to your app in real time.
- **Atlas** is managed MongoDB with backups, monitoring, Atlas Search and Vector Search.
- Secure MongoDB with authentication, private networking, least privilege and type validation against **NoSQL injection**; back up with `mongodump` and test restores.
- Choose **MongoDB** for document-shaped, variable or very high-volume data, and **PostgreSQL** for relational data with integrity rules and transactions. Many systems use both.

## Key terms

| Term | Simple meaning |
|---|---|
| NoSQL | Databases that do not use the relational table model (document, key-value, wide-column, graph) |
| Document | One record in MongoDB: a JSON-like object with nested fields and arrays |
| Collection | A group of documents, similar to a table but without fixed columns |
| BSON | The binary JSON format MongoDB stores, with extra types such as Date and ObjectId |
| Extended JSON | A text form of BSON that wraps special types, such as `{ "$oid": "..." }` |
| ObjectId | A 12-byte, roughly time-ordered ID that drivers generate for `_id` |
| `mongod` / `mongosh` | The database server / the interactive MongoDB shell |
| Filter | The query document that chooses which documents match |
| Projection | The choice of which fields to return |
| Cursor | A pointer to query results that fetches documents in batches |
| Update operator | A `$` key such as `$set` or `$inc` that describes a change |
| Upsert | Update a matching document, or insert one if none matches |
| Dot notation | `"address.city"`: a path to a field inside a nested document |
| Compound index | An index on several fields in a fixed order |
| ESR rule | Order compound index fields: Equality, then Sort, then Range |
| Multikey index | An index on an array field, with one entry per element |
| 2dsphere index | A geospatial index for points and shapes on the Earth |
| TTL index | An index that deletes documents after a time |
| Covered query | A query answered from the index alone, without reading documents |
| Aggregation pipeline | A list of stages that transform documents into results |
| `$lookup` | The aggregation stage that joins another collection |
| Embedding / referencing | Storing related data inside a document / storing its `_id` instead |
| Bucket pattern | Grouping many small time-based items into one document per window |
| Schema validation | `$jsonSchema` rules that the database enforces on writes |
| Write concern | How many servers must confirm a write before it counts as done |
| Replica set | A primary and secondaries holding the same data, with automatic failover |
| Oplog | The ordered log of changes that secondaries and change streams read |
| Sharding / shard key | Splitting a collection across servers / the field that decides where each document goes |
| Mongoose | The schema-based Node.js library for MongoDB |
| Time series collection | A collection optimised for timestamped measurements |
| Change stream | A real-time feed of inserts, updates and deletes |
| Atlas | MongoDB's managed cloud service |
| NoSQL injection | Attacking a query by sending operators (such as `$ne`) where values were expected |

## Exercises

1. Start MongoDB 8 in Docker with a root user and a named volume. Connect with `mongosh`, create a database `practice`, insert three documents about yourself into `people` with different fields, and print them. Then stop and remove the container, start it again with the same volume, and prove the data survived.
2. Create an `ObjectId` in `mongosh`, print its timestamp, and explain in your own words why two servers can create ObjectIds at the same moment without clashing.
3. Insert 20 donors with random blood groups, cities, availability and `lastDonatedAt` dates. Write `find` queries for: O- donors in Lahore; available donors past the 90-day cooldown; donors with no `lastDonatedAt` field; donors whose name starts with "A", case-insensitive. Return only `name` and `bloodGroup`.
4. Using update operators only, on one donor: set `available` to false, increment `donationCount`, add a donation to `donations` keeping only the latest 5, add the tag `verified` twice (it must appear once), and remove the tag `new`.
5. Build a `lastLocations` collection for NOX that keeps one document per device with an upsert, and add the unique index that makes concurrent upserts safe. Simulate two devices sending five updates each.
6. Run `explain("executionStats")` on "available O- donors sorted by `lastDonatedAt`" before and after creating an ESR-ordered compound index. Record `totalDocsExamined`, `nReturned` and the winning stage each time.
7. Create a `2dsphere` index and write the 10 km nearest-donor search three ways: `$near`, `$geoWithin` with `$centerSphere` (count only), and `$geoNear` returning `distanceKm` rounded to one decimal. Then swap latitude and longitude on purpose and observe the result.
8. Create an `otpCodes` collection with a TTL index on `expiresAt` (`expireAfterSeconds: 0`). Insert a code that expires in one minute and confirm it disappears within about two minutes.
9. Using the ScamShield `scans` sample data, write aggregation pipelines for: scams per category with average confidence; scams per day in the `Asia/Karachi` time zone; the ten most common links; and one `$facet` combining all three.
10. Design schemas (write example documents) for Pillpoint: pharmacies, medicines and stock levels. For each relationship, decide embed or reference and justify it with a query the app runs. Add an extended reference where it saves a `$lookup`.
11. Add a `$jsonSchema` validator to `donors` in `warn` mode, insert an invalid document, find the warning in `docker logs`, then switch to `error` and confirm the insert is rejected.
12. Start the single-node replica set from section 30.20 and write a Node.js script that issues one blood unit with `withTransaction` across `stock` and `issues`. Make the second step throw and prove the first step was rolled back.
13. Build the NestJS donors module from section 30.19 with `@nestjs/mongoose`: create, get by id (with `ParseObjectIdPipe`), nearby search and record donation. Return `409` on a duplicate phone, and write one unit test with a mocked model.
14. Write a vulnerable Express or NestJS login route that passes `req.body` into `findOne`, and demonstrate the `{ "$ne": null }` attack in a local test database. Then fix it in two ways (DTO type validation and `sanitizeFilter`) and show the attack fails.

## Interview questions

> **Interview:** What is the difference between embedding and referencing in MongoDB, and how do you decide?

Embedding stores related data inside the parent document, such as a donor's addresses or an order's line items; referencing stores the related document's `_id` and keeps the data in another collection. I decide from the access patterns. If the child is read together with the parent, belongs only to that parent, and the number of children is small and bounded, I embed: reads take one document and updates are atomic. If the child is shared by many parents, is often read on its own, changes independently, or can grow without limit (GPS points, comments, logs), I reference, usually by storing the parent's `_id` in each child with an index on it. Often I mix both with the extended reference pattern, copying a few stable fields such as a hospital's name next to the reference so list screens need no `$lookup`.

> **Interview:** How do indexes work in MongoDB, and how do you choose the order of fields in a compound index?

An index is a B-tree of field values pointing to documents, so the server can find matches by walking the tree instead of scanning the whole collection. Every collection has a unique `_id` index; others are created with `createIndex`. A compound index is sorted by its first field, then the second, and so on, so it supports queries on any prefix of its fields. I order fields with the ESR rule: equality fields first, then fields used for sorting, then range fields. That lets MongoDB jump to the exact equality range, read entries already in sort order, and filter the range without an in-memory sort. I confirm with `explain("executionStats")`, looking for `IXSCAN`, no `SORT` stage, and `totalDocsExamined` close to `nReturned`, and I avoid unused indexes because each one slows writes.

> **Interview:** Explain the aggregation pipeline. How would you make a slow pipeline faster?

The aggregation pipeline is an array of stages, each of which receives documents, transforms them and passes the results on: `$match` filters, `$group` groups and accumulates, `$project` and `$addFields` reshape, `$unwind` flattens arrays, `$lookup` joins another collection, `$sort`, `$limit` and `$facet` organise the output, and `$merge` or `$out` can write the result to a collection. To speed it up I put `$match` and, where possible, `$sort` with `$limit` at the start so they can use indexes and reduce the documents flowing through later stages; I project away large fields early; I index the `foreignField` of every `$lookup` and filter before the join; I check the plan with `explain`; and for heavy dashboards I precompute results on a schedule with `$merge` into a small report collection instead of running the full pipeline on every request.

> **Interview:** Does MongoDB support transactions? When do you need them?

Yes. Every write to a single document is atomic, including nested fields and arrays, and since version 4.0 MongoDB supports multi-document ACID transactions on replica sets, extended to sharded clusters in 4.2. A standalone server cannot run them. You need a transaction when one business operation must change several documents or collections all-or-nothing, such as taking a unit from blood stock and recording its issue. In Node I use `session.withTransaction`, pass the session to every operation, keep the transaction short, and avoid external calls inside it because the callback may be retried. Good schema design reduces the need: data changed together is often embedded in one document, where a single atomic update is enough.

> **Interview:** What is a replica set, and how is it different from sharding?

A replica set is a group of `mongod` servers holding the same data: one primary takes writes and the secondaries copy its oplog. If the primary fails, the members elect a new primary automatically, so the database stays available, and with `w: "majority"` a confirmed write survives the loss of a minority of servers. It also enables transactions and change streams. Sharding is different: it splits a collection's data across several shards, each of which is itself a replica set, using a shard key, with `mongos` routers and config servers directing queries. Replication is for availability and durability; sharding is for capacity and write throughput. Most applications need a replica set from day one and sharding only when one replica set is measurably not enough.

> **Interview:** How would you implement "find available donors within 10 km, nearest first" in MongoDB?

I would store each donor's location as a GeoJSON point with coordinates in longitude, latitude order, and create a `2dsphere` index, ideally compound with the equality fields such as `bloodGroup` and `available`. Then I would run an aggregation starting with `$geoNear`, giving the hospital's point as `near`, `maxDistance: 10000` in metres, `spherical: true`, a `distanceField` for the computed distance, and a `query` for blood group, availability and the 90-day cooldown on `lastDonatedAt`. After that I would `$limit` the results and `$project` only safe fields, with the distance converted to kilometres. If I only needed a count inside the circle, I would use `$geoWithin` with `$centerSphere`, because `$near` cannot be used with `countDocuments`.

> **Interview:** What is NoSQL injection and how do you prevent it?

NoSQL injection happens when user input changes the structure of a query instead of just supplying values. In MongoDB, filters are objects, so if an API passes a JSON body straight into `findOne`, an attacker can send `{ "password": { "$ne": null } }`, which matches any password. The main defence is validating types at the boundary, with NestJS DTOs and `class-validator`, Zod or Pydantic, so an object is rejected where a string is expected. I also build filters from known fields rather than passing user objects through, enable Mongoose's `sanitizeFilter`, never use `$where` or `$function` with user data, escape user input used in `$regex`, and run the app with a least-privilege database user.

> **Interview:** When would you choose MongoDB over PostgreSQL, and when would you not?

I choose MongoDB when most of the data is document-shaped and read as a whole, when record shapes vary or change often, when write volume is very high and may need sharding, or when I want documents, full-text search and vector search on one managed platform such as Atlas. A ScamShield-style scan history with variable model output and embeddings is a good fit. I choose PostgreSQL when the data is strongly relational with integrity rules: users, roles, organisations, orders, payments and stock, where foreign keys, constraints, joins and transactions on most writes matter, as in NOX or BloodBridge. PostgreSQL's `JSONB` also covers moderate flexibility. The two are not exclusive: a common design keeps the relational core in PostgreSQL and puts telemetry or document-heavy features in MongoDB.

> **Interview:** What does `upsert` do, and what can go wrong with it under concurrency?

An upsert is an update with `upsert: true`: if a document matches the filter it is updated, otherwise a new document is inserted, built from the equality fields in the filter plus the update, with `$setOnInsert` for fields that should only be written on creation. It is ideal for "last known state" records, such as one last-location document per device. Under concurrency, two requests can both find no match and both insert, creating duplicates. The fix is a unique index on the filter key: one insert wins, the other gets a duplicate-key error (code 11000), and the driver or the application retries it, which then becomes a normal update.
