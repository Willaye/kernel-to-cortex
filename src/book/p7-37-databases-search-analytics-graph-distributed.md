# Chapter 37: Modern Databases II: Search, Analytics, Graph, Time-Series and Distributed SQL

PostgreSQL can do a surprising amount. Chapter 29 showed it handling full-text search, JSON, geography, job queues and vectors. For most apps you build in your first years, one well-run PostgreSQL database is the right answer. But some questions are so different from "fetch this order by its id" that a database built for them answers in milliseconds while PostgreSQL takes minutes. A shopper types "nike runing shoes" with a spelling mistake and expects good results with brand filters on the side. A manager opens a dashboard that adds up two years of orders across every city. A fraud analyst asks which accounts are connected to a known scammer through shared phones and devices. A tracking system stores a GPS point from ten thousand riders every five seconds. A bank wants its database to keep working when a whole data centre goes offline.

Each of those questions has a family of databases built around it: **search engines**, **analytical (columnar) databases**, **graph databases**, **time-series databases** and **distributed SQL databases**. Chapter 36 covered the first group of modern databases (key-value, embedded, document and wide-column). This chapter covers the second group. For each one you will learn the problem it solved, how it stores data, its query language, how to run it with Docker, and how to call it from Node.js or Python. You will also look at the managed PostgreSQL services, vector databases, Kafka as an event log, and the two big enterprise databases, SQL Server and Oracle, because job adverts still ask for them.

The most important skill in this chapter is not any one query language. It is knowing **when** a specialised database is worth the extra system you must run, secure, back up and keep in sync, and when PostgreSQL is still enough. The chapter ends with a decision guide and a full design for an online store that uses several databases together.

**What you will learn in this chapter**

- Why one database cannot be best at every kind of question, and how to choose by query shape
- Elasticsearch and OpenSearch: inverted indexes, analysers, mappings, the Query DSL, relevance, aggregations and product search from Node.js
- ClickHouse: columnar storage, the MergeTree engine, materialised views and analytics dashboards
- DuckDB: analytics inside your own process, on CSV and Parquet files, from Python
- Neo4j and Cypher: the graph model, recommendations and fraud rings
- TimescaleDB and InfluxDB: hypertables, `time_bucket`, retention and downsampling for GPS and metrics
- CockroachDB and distributed SQL: replication, Raft consensus, multi-region tables and retries
- Serverless and managed PostgreSQL (Supabase and Neon) and when to pick each
- Vector databases compared: Pinecone, Qdrant, Weaviate, Milvus, Chroma and pgvector
- Kafka as an event log next to your databases, and the outbox pattern
- SQL Server and Oracle: what changes when you move from PostgreSQL
- Polyglot persistence and a "which database when" decision guide

> **Analogy:** Think of the records of a large city. The **main records office** keeps the official file for every citizen and every property, and it must never be wrong: that is your PostgreSQL database. The **library catalogue** helps people find books by any word in the title, even if they misspell it: that is a search engine. The **statistics office** does not care about one citizen. It adds up millions of records to answer "how many births per district per year": that is an analytical database. The **family tree registry** answers "who is related to whom, and how": that is a graph database. The **weather station logbook** writes a new reading every minute and throws away fine detail after a month: that is a time-series database. Finally, the city opens **branch offices** in several towns that share one set of records and stay open if one branch burns down: that is distributed SQL. Every office copies its data from, or reports back to, the main records office. We will return to this city throughout the chapter.

## 37.1 Choosing a database by the question you ask

### The access pattern decides

Chapter 27 introduced the families of databases, and Chapter 36 showed that the **shape of the data** and the **access pattern** decide which one fits. The access pattern is the list of questions your app asks most often, how fast each answer must come back, and how much data each question touches.

Look at the questions an online store asks:

| Question | Rows touched | Best kind of store |
|---|---|---|
| "Show order 1001 and its items" | A few | Relational (PostgreSQL) |
| "Find products matching 'red kurta cotton'" | Thousands scored, 20 returned | Search engine |
| "Revenue per city per day for two years" | Hundreds of millions read, a few hundred returned | Columnar analytics |
| "Customers who bought this also bought" | A small neighbourhood of a huge graph | Graph database |
| "Average delivery time per 5 minutes, last 24 hours" | Millions of recent, time-ordered rows | Time-series |
| "Keep accepting payments if one region fails" | Any | Distributed SQL |

A row-oriented database like PostgreSQL is built for the first question. It can answer all the others, and for small data it should. The specialised systems win when the data grows and the question becomes the main job of a feature.

> **Key idea:** A specialised database is a trade. You gain speed or features for one kind of question. You pay with one more system to run, secure, monitor, back up and keep in sync with your main database. Make the trade only when you can name the question that PostgreSQL cannot answer well enough, and you have measured it.

### Source of truth and derived stores

In almost every design in this chapter, one database is the **source of truth** (also called the system of record). It holds the official data, and it is where every write goes first. The other databases hold **derived data**: copies reshaped for one kind of question. If you lose a derived store, you rebuild it from the source of truth. If you lose the source of truth, the business is in serious trouble.

```text
                 writes
   app ───────────────────────► PostgreSQL  (source of truth)
                                    │
                    change events   │  (outbox, CDC or Kafka)
          ┌─────────────┬───────────┼─────────────┬──────────────┐
          ▼             ▼           ▼             ▼              ▼
   Elasticsearch   ClickHouse     Neo4j      TimescaleDB     Vector DB
   (search)        (dashboards)   (graph)    (metrics)       (meaning)
          │             │           │             │              │
          └─────────────┴─── reads only, can be rebuilt ────────┘
```

> **In one line:** Choose a database by the main question it must answer, keep one source of truth, and treat every other store as a copy you can rebuild.

## 37.2 Search engines: Elasticsearch and OpenSearch

### Why PostgreSQL search runs out

Section 29.15 showed PostgreSQL full-text search with `tsvector`, `ts_rank` and a GIN index, and section 29.14 showed `pg_trgm` for typos. That is enough for a pharmacy app like Pillpoint with a few hundred thousand medicines. A large online store needs more: typo tolerance on every word, synonyms ("mobile" equals "phone"), "did you mean", facet counts next to the results ("Samsung (231), Apple (118)"), boosting by popularity or stock, autocomplete as you type, many languages, and all of that across tens of millions of products and thousands of searches per second. That is the job of a **search engine**.

> **The problem it solved:** In 1999 **Doug Cutting** released **Lucene**, a Java library for building search indexes, which later became an Apache project. Lucene was fast and powerful, but it was only a library: you had to embed it in your own program and solve storage, scaling and networking yourself. **Apache Solr** wrapped Lucene in a server. In 2010 **Shay Banon** released **Elasticsearch**, another Lucene-based server, designed from the start to be distributed: it split an index into **shards** spread over many machines, copied each shard to other machines as **replicas**, and offered a JSON-over-HTTP API that any language could call. Elasticsearch became the most popular search engine for applications and also a common store for logs. In January 2021 Elastic changed the licence of Elasticsearch away from the open-source Apache 2.0 licence, and in April 2021 Amazon Web Services and others released **OpenSearch**, a fork of the last Apache-licensed version. In 2024 Elastic added the open-source AGPL as one licence option again.

### The inverted index

A normal index maps a row to its values. A search engine builds the opposite: an **inverted index** maps every word to the list of documents that contain it. That list is called a **posting list**. It is the same idea as the index at the back of this book: you look up "MergeTree" and get page numbers.

```text
 Documents                          Inverted index (after analysis)
 1: "Red cotton kurta"               term     posting list (doc ids)
 2: "Blue cotton shirt"              ───────  ──────────────────────
 3: "Red silk kurta for women"       red      1, 3
                                     cotton   1, 2
                                     kurta    1, 3
                                     blue     2
                                     shirt    2
                                     silk     3
                                     women    3

 Query "red kurta" → posting lists for "red" and "kurta" → docs 1 and 3
```

To answer a query, the engine looks up each query word, merges the posting lists and scores each matching document. It never scans the documents themselves. Posting lists are sorted and compressed, so merging them is very fast even when they hold millions of ids.

Lucene writes the index in immutable files called **segments**. New documents go into a memory buffer, and a **refresh** (once per second by default in Elasticsearch) turns the buffer into a new searchable segment. Small segments are merged into bigger ones in the background. This is why Elasticsearch is **near real-time**: a document you index becomes searchable about a second later, not instantly.

> **Difference:** **Elasticsearch vs PostgreSQL full-text search.** PostgreSQL search lives inside your source of truth, so results are always consistent with the data, and you can join with stock, prices or permissions in one SQL query. It is the right first step. Elasticsearch is a separate, distributed engine with much richer relevance tools (fuzzy matching on every word, synonyms, per-field boosting, facets, autocomplete and many language analysers) and it scales search traffic across many machines. The cost is a second system that is only eventually consistent with your database and must be kept in sync.

### Analysers: how text becomes terms

The words in the inverted index are not the raw words of the text. An **analyser** processes the text first, both when a document is indexed and when a query arrives. An analyser has three stages:

1. **Character filters** clean the raw text, for example by stripping HTML tags.
2. A **tokenizer** splits the text into tokens, usually at spaces and punctuation.
3. **Token filters** change the tokens: lowercase them, remove stop words such as "for" and "the", apply **stemming** (reduce "running" to "run"), add synonyms, or remove accents.

Because the same analyser runs on the query, a search for "Running" matches a document that said "runs".

### Running Elasticsearch locally

For development, one node in Docker is enough. Security is switched off here so you can use plain `http` on your own machine. Never do this on a server.

```bash
# One-node Elasticsearch for local development only.
# Check elastic.co for the newest version tag and use the same major in your client.
docker run -d --name es \
  -p 9200:9200 \
  -m 1GB \
  -e "discovery.type=single-node" \
  -e "xpack.security.enabled=false" \
  docker.elastic.co/elasticsearch/elasticsearch:9.2.0

# Wait about 20 seconds, then check it is up.
curl http://localhost:9200
```

`discovery.type=single-node` tells the node not to look for other nodes. `-m 1GB` caps its memory, because Elasticsearch is a Java program and takes as much as you allow. Elastic also publishes a script, `curl -fsSL https://elastic.co/start-local | sh`, that starts Elasticsearch and Kibana together with security on. **Kibana** is Elastic's web interface, and its **Dev Tools** console is the easiest place to try queries.

> **Warning:** Do not expose port 9200 to the internet without security enabled. A search cluster with no password lets anyone read, change or delete every index with simple HTTP requests. Keep it on a private network, enable TLS and authentication, and give your app a user that can only read and write its own indexes.

> **From the past:** In January 2017, soon after a wave of attacks on MongoDB servers that had been left open to the internet, attackers turned to **Elasticsearch**. They scanned the internet for clusters that answered on port 9200 without a password, deleted the indexes and left a ransom note asking for bitcoin to return the data. Thousands of clusters were wiped, many belonging to companies that had started a test node with the default settings and later put real data in it. In many cases the attackers had kept no copy, so paying did not help. Elastic later made security switched on by default in Elasticsearch 8. The lesson is simple: a database on a public IP with no authentication will be found by automated scanners, usually within hours.

Try the English analyser with the `_analyze` API:

```bash
curl -s -X POST http://localhost:9200/_analyze \
  -H 'Content-Type: application/json' \
  -d '{ "analyzer": "english", "text": "Running shoes for runners" }'
```

The response lists the tokens `run`, `shoe` and `runner`. The stop word "for" is gone and each word is stemmed. The `standard` analyser would return `running`, `shoes`, `for` and `runners`, only lowercased.

### Mappings: the schema of an index

An **index** in Elasticsearch is a collection of JSON documents, roughly like a table. Its **mapping** says what type each field has and how it is analysed. You can let Elasticsearch guess (dynamic mapping), but for real apps you write the mapping yourself.

The two most important string types:

- `text`: analysed into terms for full-text search. Good for names and descriptions. Not good for sorting or exact filters.
- `keyword`: stored as one exact value. Good for filters, sorting and facet counts, such as brand, category, status or SKU.

This is the body of `PUT /products_v1`, which creates a product index for an online store. Save it as `search/products-index.json`, because the Node.js code later in this section reads it:

```json
{
  "settings": {
    "number_of_shards": 1,
    "number_of_replicas": 0
  },
  "mappings": {
    "dynamic": "strict",
    "properties": {
      "id":          { "type": "keyword" },
      "name":        { "type": "text", "analyzer": "english",
                       "fields": { "raw": { "type": "keyword" } } },
      "description": { "type": "text", "analyzer": "english" },
      "brand":       { "type": "keyword" },
      "category":    { "type": "keyword" },
      "price":       { "type": "scaled_float", "scaling_factor": 100 },
      "in_stock":    { "type": "boolean" },
      "rating":      { "type": "float" },
      "sold_count":  { "type": "integer" },
      "created_at":  { "type": "date" }
    }
  }
}
```

Field by field:

- `number_of_shards` and `number_of_replicas`: one shard and no replicas is right for a laptop. A production cluster has at least one replica so that losing a node loses no data.
- `"dynamic": "strict"`: reject documents with fields that are not in the mapping, so a typo in your code fails loudly instead of creating a new field.
- `name` is `text` for search, with a sub-field `name.raw` of type `keyword` for sorting by name. This **multi-field** pattern is very common.
- `price` is a `scaled_float` with factor 100, stored internally as whole paisa or cents. This avoids float rounding in range filters.
- `brand` and `category` are `keyword` so they can be used for exact filters and facets.

> **Difference:** **`text` vs `keyword`.** A `text` field is broken into analysed terms: "Samsung Galaxy A55" becomes `samsung`, `galaxi`, `a55`, so a search for "galaxy" finds it, but you cannot sort or count by the whole value. A `keyword` field is stored as the exact string "Samsung Galaxy A55": a filter for that exact value matches, a search for "galaxy" does not, and it is perfect for sorting and facets. When you need both, map the field as `text` with a `keyword` sub-field.

> **Common mistake:** Leaving dynamic mapping on and sending whatever JSON the app has. Elasticsearch guesses the types from the first document it sees. A field that first arrives as `"42"` becomes text, and later numbers are treated as text, so range filters break. Worse, if documents carry user-chosen keys (for example a map of product attributes), every new key becomes a new field and the mapping grows to thousands of fields, a problem called **mapping explosion** that slows the whole cluster. The fix is an explicit mapping with `"dynamic": "strict"` and attributes stored as a list of `{ "name": ..., "value": ... }` objects.

### The Query DSL

Elasticsearch queries are JSON documents written in the **Query DSL** (domain-specific language). You send them to `POST /products/_search`. The most used pieces:

| Query | What it does | Typical use |
|---|---|---|
| `match` | Analyses the input, then finds documents with those terms | Search box on one field |
| `multi_match` | `match` across several fields, with boosts | Search name and description |
| `term` | Exact value, no analysis | Filter on a `keyword` or boolean |
| `range` | Greater than, less than | Price, date, rating |
| `bool` | Combines queries with `must`, `should`, `filter`, `must_not` | Almost every real query |
| `match_phrase` | Words in this order | "cotton kurta" as a phrase |

This is the body of a real product search: "running shoes", with typo tolerance, only items in stock under Rs 5,000, with brand and price facets:

```json
{
  "query": {
    "bool": {
      "must": [
        {
          "multi_match": {
            "query": "runing shoes",
            "fields": ["name^3", "description"],
            "fuzziness": "AUTO"
          }
        }
      ],
      "filter": [
        { "term":  { "in_stock": true } },
        { "range": { "price": { "lte": 5000 } } }
      ],
      "should": [
        { "range": { "rating": { "gte": 4.5 } } }
      ]
    }
  },
  "aggs": {
    "brands": { "terms": { "field": "brand", "size": 10 } },
    "price_bands": {
      "range": {
        "field": "price",
        "ranges": [ { "to": 2000 }, { "from": 2000, "to": 5000 }, { "from": 5000 } ]
      }
    }
  },
  "size": 20
}
```

How to read it:

- `name^3` gives a match in the name three times the weight of a match in the description.
- `"fuzziness": "AUTO"` allows small spelling mistakes, scaled to word length (no edits for very short words, one or two for longer words), so "runing" still finds "running".
- Clauses under `must` must match and add to the score. Clauses under `filter` must match but do not affect the score. Clauses under `should` are optional and raise the score when they match, so highly rated shoes rank higher.
- `aggs` asks for **aggregations** computed over all matching documents, not just the 20 returned. `brands` returns the top ten brands with counts, which is exactly what you show as facet checkboxes.

> **Difference:** **Query context vs filter context.** In **query context** (`must`, `should`) Elasticsearch asks "how well does this document match?" and computes a relevance score. In **filter context** (`filter`, `must_not`) it asks only "does it match, yes or no?". Filters are cheaper and their results can be cached. Put the user's search words in `must`, and put every yes-or-no condition (stock, price, category, tenant id) in `filter`.

> **Difference:** **`match` vs `term`.** `match` runs the analyser on your input first, so `match` on `name` with "Running" searches for the term `run`. `term` does no analysis and looks for the exact stored value. Using `term` on a `text` field almost never works, because the stored terms are lowercased and stemmed. Use `match` for `text` fields and `term` for `keyword`, numbers and booleans.

### Relevance: how scores are computed

For each matching document, Lucene computes a score with **BM25**, the ranking function introduced in Volume 2, Chapter 7 (section 7.10). BM25 rewards words that are rare across the index, stops rewarding a word after it repeats a few times, and gives a little more weight to matches in short fields. The `bool` query adds up the scores of its `must` and `should` clauses.

BM25 only knows about text. A store also wants business signals in the score: popular products, products in stock, sponsored items. The `function_score` query multiplies or adds such signals. This body boosts products by how many have sold, using a logarithm so that a bestseller does not crush everything else:

```json
{
  "query": {
    "function_score": {
      "query": { "match": { "name": "kurta" } },
      "functions": [
        { "field_value_factor": { "field": "sold_count", "modifier": "log1p", "missing": 0 } }
      ],
      "boost_mode": "multiply"
    }
  }
}
```

> **Tip:** To see why a document got its score, add `"explain": true` to the search body. Elasticsearch returns the full calculation for each hit. It is long, but it is the fastest way to answer "why is this cheap phone cover ranked above the phone?".

### Product search from Node.js

The official client is `@elastic/elasticsearch`. Use the same major version as your server (version 9 client for a version 9 server). Since version 8, you pass query parts as top-level options; there is no `body` wrapper.

```bash
npm install @elastic/elasticsearch@9
```

```typescript
// search/products.ts
import { readFileSync } from 'node:fs';
import { Client, estypes } from '@elastic/elasticsearch';

export interface Product {
  id: string; name: string; description: string; brand: string; category: string;
  price: number; in_stock: boolean; rating: number; sold_count: number; created_at: string;
}

const es = new Client({ node: process.env.ES_URL ?? 'http://localhost:9200' });

// Create the index once, from the settings and mapping JSON shown above.
export async function createProductIndex(index = 'products_v1'): Promise<void> {
  if (await es.indices.exists({ index })) return;
  const { settings, mappings } = JSON.parse(readFileSync('search/products-index.json', 'utf8'));
  await es.indices.create({ index, settings, mappings });
}

// Index many products in one request. Each product needs an action line, then the document.
export async function indexProducts(index: string, products: Product[]): Promise<void> {
  const operations = products.flatMap((p) => [{ index: { _index: index, _id: p.id } }, p]);
  const result = await es.bulk({ operations, refresh: true }); // refresh only in scripts and tests
  if (result.errors) {
    const failed = result.items.filter((item) => item.index?.error);
    throw new Error(`${failed.length} products failed to index`);
  }
}

interface SearchInput {
  text: string;
  maxPrice?: number;
  brands?: string[];
  page?: number;
}

export async function searchProducts({ text, maxPrice, brands, page = 1 }: SearchInput) {
  const filter: estypes.QueryDslQueryContainer[] = [{ term: { in_stock: true } }];
  if (maxPrice !== undefined) filter.push({ range: { price: { lte: maxPrice } } });
  if (brands?.length) filter.push({ terms: { brand: brands } }); // terms = any of these values

  const res = await es.search<Product>({
    index: 'products', // an alias, see below
    query: {
      bool: {
        must: [{ multi_match: { query: text, fields: ['name^3', 'description'], fuzziness: 'AUTO' } }],
        filter,
      },
    },
    aggs: { brands: { terms: { field: 'brand', size: 10 } } },
    from: (page - 1) * 20,
    size: 20,
  });

  const brandAgg = res.aggregations?.brands as
    | { buckets: { key: string; doc_count: number }[] }
    | undefined;

  return {
    total: typeof res.hits.total === 'number' ? res.hits.total : res.hits.total?.value,
    items: res.hits.hits.map((hit) => ({ ...hit._source!, score: hit._score })),
    brands: brandAgg?.buckets.map((b) => ({ brand: b.key, count: b.doc_count })) ?? [],
  };
}
```

A NestJS service would wrap these functions and be called from a `GET /search?q=...` controller. Validate `q`, `maxPrice` and `brands` with a DTO (Chapter 23) before they reach the query. The client sends JSON, not query strings, so there is no injection risk like SQL injection, but an unvalidated `size` of one million is still a denial-of-service risk.

> **Common mistake:** Deep pagination with `from` and `size`. To return page 500 with 20 per page, every shard must find and sort its top 10,020 hits, and the coordinating node merges them all. By default Elasticsearch refuses when `from + size` goes over 10,000. For "next page" buttons on normal search, cap the page number (shoppers rarely go past page 10). For walking through all results, use `search_after` with a sort that ends in a unique field, ideally with a **point in time** (`openPointInTime`) so that the results do not shift while you page.

### Aliases and reindexing without downtime

You cannot change the type of an existing field. To change a mapping, you create a new index, copy the data into it and switch traffic. An **alias** is a second name that points to an index, and the app only uses the alias. The first time, create the alias with only the `add` action. Later swaps look like this:

```bash
# Copy all documents from v1 to v2 (v2 was created with the new mapping).
curl -s -X POST http://localhost:9200/_reindex -H 'Content-Type: application/json' -d '{
  "source": { "index": "products_v1" },
  "dest":   { "index": "products_v2" }
}'

# Move the alias in one atomic step. Searches never see a missing index.
curl -s -X POST http://localhost:9200/_aliases -H 'Content-Type: application/json' -d '{
  "actions": [
    { "remove": { "index": "products_v1", "alias": "products" } },
    { "add":    { "index": "products_v2", "alias": "products" } }
  ]
}'
```

### Keeping the index in sync

The search index is derived data, so every product change in PostgreSQL must reach it. Writing to both from the API is simple but unsafe, because a crash between the two writes leaves them out of step. The safe options are an **outbox table** read by a worker, or **change data capture (CDC)** with a tool such as **Debezium**, which reads the PostgreSQL write-ahead log (section 29.1). Section 37.10 builds the outbox. Whatever you choose, keep a script that rebuilds the whole index from PostgreSQL into a new index and swaps the alias. You will need it after every mapping change and every sync bug.

> **Real-world example:** An online store like **Daraz** could keep its catalogue in PostgreSQL and use a search engine only for the shopper-facing search page. Product edits by sellers write to PostgreSQL and an outbox row. A worker updates the `products` alias within a few seconds. The search page asks Elasticsearch for matching product ids, facet counts and scores, then the API loads live prices and stock for those 20 ids from PostgreSQL (or a cache), so the shopper never sees a stale price at checkout even if the index is a few seconds behind.

### OpenSearch, Meilisearch and Typesense

**OpenSearch** started as a copy of Elasticsearch 7.10, so the Query DSL, mappings and most APIs look the same. The two projects have drifted apart since 2021, so check the docs of the one you use. OpenSearch has its own clients (`@opensearch-project/opensearch` for Node.js and `opensearch-py` for Python), and AWS offers it as the managed **Amazon OpenSearch Service**.

**Meilisearch** and **Typesense** are smaller search engines aimed at app search. They give typo tolerance, facets and instant results with almost no tuning, and they are much easier to run than an Elasticsearch cluster. They are a good middle step between PostgreSQL search and Elasticsearch for catalogues of up to a few million items.

> **Difference:** **Elasticsearch vs OpenSearch.** Both are Lucene-based, distributed and use nearly the same JSON APIs, because OpenSearch was forked from Elasticsearch 7.10 in 2021. Elasticsearch is developed by the company Elastic and offered as Elastic Cloud. OpenSearch is a community project, moved to the Linux Foundation in 2024, and is the default on AWS. Features added after the fork, such as vector search options, security and some query types, differ. Choose by where you deploy and by the features you need, and do not assume a client for one works with the other.

> **Looking ahead:** Search engines are turning into hybrid engines that combine keyword scoring with vector similarity in one query. Elasticsearch and OpenSearch both store dense vectors, run approximate nearest-neighbour search, and can merge keyword and vector results with Reciprocal Rank Fusion, the method from Volume 2, Chapter 7. Expect product search to move towards this hybrid model by default, with machine-learned re-ranking on top. What to learn now: BM25, analysers and the `bool` query, because hybrid systems still depend on good keyword search, plus the vector ideas from Volume 2, Chapter 7.

> **In one line:** A search engine builds an inverted index of analysed terms, scores matches with BM25 and returns ranked results with facet counts, as a rebuildable copy of your main data.

## 37.3 Analytical databases: ClickHouse

### Row stores and column stores

PostgreSQL stores each row together on disk: all the columns of order 1001, then all the columns of order 1002, and so on. That is ideal for "load this order", because one read brings back the whole row. It is poor for "sum the amount of every order in the last two years", because to read one column the database must read every column of every row.

An **analytical** or **columnar** database stores each column together instead: all the order ids, then all the cities, then all the amounts.

```text
 Row store (PostgreSQL)              Column store (ClickHouse)
 ┌──────┬─────────┬────────┐         id:     1001 1002 1003 1004 ...
 │ 1001 │ Lahore  │ 1250   │         city:   Lhr  Khi  Lhr  Isb  ...
 ├──────┼─────────┼────────┤         amount: 1250 1800 2200  950 ...
 │ 1002 │ Karachi │ 1800   │
 ├──────┼─────────┼────────┤         SELECT sum(amount) ...
 │ 1003 │ Lahore  │ 2200   │         reads ONLY the amount column
 └──────┴─────────┴────────┘
 SELECT sum(amount) reads every
 column of every row
```

Three things make column stores fast for analytics:

1. **Less to read.** A query that uses 3 of 40 columns reads about 3/40 of the data.
2. **Compression.** One column holds similar values (many repeats of "Lahore"), so it compresses very well, often many times smaller than the raw data.
3. **Vectorised execution.** The engine processes a block of thousands of values from one column at a time, which suits modern CPUs and their SIMD instructions (Chapter 1).

The price is paid on writes. Inserting one row means touching every column file, and updating one row in place is expensive. Column stores want data in large batches and rarely changed.

> **The problem it solved:** Through the 1990s and 2000s, companies ran reports on the same row-oriented databases that ran their shops, or copied data into data warehouses that were still mostly row-based. Reports over years of data took hours. Research systems such as **MonetDB** from the CWI institute in Amsterdam and **C-Store**, described in 2005 by a team including **Michael Stonebraker**, showed that storing data by column made analytical queries far faster. C-Store led to the commercial database **Vertica**, and the same idea now sits under every modern warehouse: Google BigQuery, Snowflake, Amazon Redshift, ClickHouse and DuckDB.

> **Difference:** **Row-oriented vs column-oriented storage.** A row store keeps each record together, so reading or changing one record is cheap. It suits OLTP (Chapter 27, section 27.14): many small reads and writes. A column store keeps each field together, so scanning and adding up one field across millions of records is cheap, while changing one record is costly. It suits OLAP: few large read-only queries. Most companies run both: a row store for the app and a column store for reports.

### ClickHouse in brief

**ClickHouse** is an open-source columnar database built for fast analytical queries over very large tables, often answering in well under a second over hundreds of millions of rows on one server. It speaks a dialect of SQL, so you do not need to learn a new query language.

> **From the past:** **ClickHouse** was built inside **Yandex**, the Russian search company, to power **Yandex.Metrica**, a web analytics service similar to Google Analytics. Metrica had to show reports over billions of page-view events and let users slice them any way they liked, without precomputing every possible report. The team, led by **Alexey Milovidov**, built a columnar engine that could aggregate raw events on demand. Yandex released ClickHouse as open source under the Apache 2.0 licence in June 2016, and in 2021 a separate company, ClickHouse Inc., was formed to develop it and offer ClickHouse Cloud. The lesson: when precomputing every answer is impossible, make scanning the raw data fast enough instead.

Run it locally:

```bash
docker run -d --name clickhouse \
  -p 8123:8123 -p 9000:9000 \
  -e CLICKHOUSE_USER=app -e CLICKHOUSE_PASSWORD=secret \
  --ulimit nofile=262144:262144 \
  clickhouse/clickhouse-server:latest

# Open the interactive SQL client inside the container.
docker exec -it clickhouse clickhouse-client --user app --password secret
```

Port `8123` is the HTTP interface, which the Node.js client uses. Port `9000` is the native protocol used by `clickhouse-client`. The `--ulimit` raises the number of open files, because ClickHouse keeps many column files open.

### The MergeTree engine

Every ClickHouse table has a **table engine** that decides how data is stored. The main family is **MergeTree**. This table stores food delivery orders:

```sql
CREATE TABLE orders
(
    order_id       UInt64,
    city           LowCardinality(String),   -- few distinct values: stored as a dictionary
    restaurant_id  UInt32,
    rider_id       UInt32,
    status         LowCardinality(String),
    amount         Decimal(12, 2),           -- exact money, never Float
    placed_at      DateTime('Asia/Karachi'),
    delivery_mins  UInt16
)
ENGINE = MergeTree
PARTITION BY toYYYYMM(placed_at)             -- one partition per month
ORDER BY (city, placed_at, order_id)         -- sort order on disk, also the primary index
TTL placed_at + INTERVAL 3 YEAR;             -- delete rows older than three years
```

What each part means:

- **Types.** ClickHouse has precise types: `UInt32`, `UInt64`, `Decimal(12, 2)`, `DateTime`. `LowCardinality(String)` stores repeated strings such as city names once in a dictionary and keeps small numbers in the column, which saves space and speeds up filters.
- **`ORDER BY`.** Rows are sorted on disk by these columns. ClickHouse builds a **sparse primary index**: one entry for every **granule** of rows (8,192 rows by default), not one per row. A query with `WHERE city = 'Lahore' AND placed_at >= ...` jumps straight to the granules that can match. Put the columns you filter by most often first, low-cardinality ones before high-cardinality ones.
- **`PARTITION BY`.** Splits data into folders by month. Dropping an old month is instant (`ALTER TABLE orders DROP PARTITION 202301`). Keep partitions coarse: months, not hours.
- **`TTL`.** Rows past the expiry are removed during background merges.

Why "MergeTree"? Each insert writes a new, sorted **part** on disk. In the background, ClickHouse merges small parts into larger ones, like Lucene merging segments. This makes inserts cheap and keeps reads fast.

> **Difference:** **The `ORDER BY` key in ClickHouse vs a primary key in PostgreSQL.** In PostgreSQL a primary key is unique and backed by a B-tree with one entry per row. In ClickHouse the sorting key is **not unique**: two rows with the same key are both kept. It decides the physical order of data and the sparse index, so it is about making scans skip data, not about identity. Choose it by your most common `WHERE` clauses, not by "what identifies a row".

### Analytical queries

ClickHouse SQL has many functions built for analytics. This query powers a 30-day dashboard per city:

```sql
SELECT
    toDate(placed_at)                       AS day,
    city,
    count()                                 AS orders,
    sum(amount)                             AS revenue,
    quantile(0.9)(delivery_mins)            AS p90_minutes,   -- 90th percentile
    uniq(rider_id)                          AS active_riders, -- approximate distinct count
    round(countIf(status = 'cancelled') / count(), 3) AS cancel_rate
FROM orders
WHERE placed_at >= now() - INTERVAL 30 DAY
GROUP BY day, city
ORDER BY day, city;
```

- `count()` with no argument counts rows.
- `quantile(0.9)(x)` is a **parametric** aggregate: the first brackets hold the parameter, the second the column. It is approximate, which is fine for dashboards. `quantileExact` is exact and slower.
- `uniq` is an approximate distinct count that uses little memory. `uniqExact` gives the exact number.
- `countIf(condition)` counts only matching rows. Most aggregates have an `-If` form, such as `sumIf`.

> **Common mistake:** Inserting into ClickHouse one row at a time, for example on every order event. Each insert creates a new part on disk, and thousands of tiny parts make the background merges fall behind until ClickHouse refuses inserts with a "too many parts" error. Insert in batches of thousands of rows, every second or few seconds, from a worker or a Kafka consumer. If you cannot batch in your app, turn on the server-side setting `async_insert = 1`, which lets ClickHouse collect small inserts into larger parts for you.

> **Common mistake:** Treating ClickHouse like PostgreSQL for updates. `ALTER TABLE ... UPDATE` is a **mutation** that rewrites whole parts in the background, so it is slow and meant for rare fixes. Newer versions add lighter `DELETE` and update features, but the model is still "append, rarely change". For rows that do change, such as an order's status, either append a new row for each change and read the latest, or use the **ReplacingMergeTree** engine with a version column, which keeps only the newest row per sorting key after merges (add `FINAL` to a query to force that result at read time).

### Materialised views for fast dashboards

A ClickHouse **materialised view** is a trigger on insert: every block of rows inserted into the source table is transformed by a query and the result is written into a target table. This is different from a PostgreSQL materialised view (Chapter 28), which is a stored result you refresh as a whole.

```sql
-- Target table: one row per city per day, summed during merges.
CREATE TABLE daily_city_revenue
(
    day      Date,
    city     LowCardinality(String),
    orders   UInt64,
    revenue  Decimal(38, 2)
)
ENGINE = SummingMergeTree
ORDER BY (city, day);

-- Runs on every insert into orders and writes partial sums into the target.
CREATE MATERIALIZED VIEW daily_city_revenue_mv TO daily_city_revenue AS
SELECT toDate(placed_at) AS day, city, count() AS orders, sum(amount) AS revenue
FROM orders
GROUP BY day, city;

-- Always sum again when reading: merges may not have combined every partial row yet.
SELECT day, city, sum(orders) AS orders, sum(revenue) AS revenue
FROM daily_city_revenue
WHERE day >= today() - 90
GROUP BY day, city
ORDER BY day, city;
```

The dashboard now reads a few thousand pre-added rows instead of millions of orders. **SummingMergeTree** adds up the numeric columns of rows with the same sorting key when parts merge.

> **Common mistake:** Expecting a new ClickHouse materialised view to include old data. It only sees rows inserted **after** it was created. To fill the target table with history, run one `INSERT INTO daily_city_revenue SELECT ...` over the old data yourself, and do it carefully so that rows inserted during the backfill are not counted twice (for example, backfill only up to the time the view was created).

### ClickHouse from Node.js

The official client is `@clickhouse/client`. It talks to the HTTP port.

```bash
npm install @clickhouse/client
```

```typescript
// analytics/clickhouse.ts
import { createClient } from '@clickhouse/client';

const ch = createClient({
  url: process.env.CLICKHOUSE_URL ?? 'http://localhost:8123',
  username: process.env.CLICKHOUSE_USER ?? 'app',
  password: process.env.CLICKHOUSE_PASSWORD ?? '',
});

interface OrderRow {
  order_id: number; city: string; restaurant_id: number; rider_id: number; status: string;
  amount: string;          // send Decimal as a string to keep it exact
  placed_at: string;       // 'YYYY-MM-DD hh:mm:ss'
  delivery_mins: number;
}

// Called by a worker with a batch of a few thousand rows, never one row at a time.
export async function insertOrders(rows: OrderRow[]): Promise<void> {
  await ch.insert({ table: 'orders', values: rows, format: 'JSONEachRow' });
}

// Query parameters use {name:Type} placeholders. Values are sent separately, never pasted in.
export async function revenueByDay(city: string, days: number) {
  const result = await ch.query({
    query: `
      SELECT toDate(placed_at) AS day, count() AS orders, sum(amount) AS revenue
      FROM orders
      WHERE city = {city:String} AND placed_at >= now() - INTERVAL {days:UInt32} DAY
      GROUP BY day
      ORDER BY day`,
    query_params: { city, days },
    format: 'JSONEachRow',
  });
  // count() is UInt64, which ClickHouse returns as a JSON string to avoid precision loss.
  const rows = await result.json<{ day: string; orders: string; revenue: string }>();
  return rows.map((r) => ({ day: r.day, orders: Number(r.orders), revenue: r.revenue }));
}
```

> **Real-world example:** A food delivery app like **foodpanda** could stream every order event (placed, accepted, picked up, delivered, cancelled) from its main database into ClickHouse through Kafka, in batches every few seconds. Operations staff then get a live dashboard of orders, cancellations and 90th-percentile delivery times per city and per restaurant, sliced by any column they choose. Restaurant owners get a "your last 30 days" page built on a materialised view. None of this touches the PostgreSQL database that takes new orders, so a heavy report can never slow down checkout.

> **Difference:** **ClickHouse vs a cloud warehouse (BigQuery, Snowflake, Redshift).** All are columnar. Cloud warehouses are fully managed, separate storage from compute, and are often priced per query or per second of compute, which suits occasional large analyst queries over a company's whole history. ClickHouse, self-hosted or in ClickHouse Cloud, is tuned for low-latency queries that run all the time behind user-facing dashboards and APIs, and for very fast ingestion of event streams. Many teams use a warehouse for internal business intelligence and ClickHouse for product analytics shown to users.

> **In one line:** ClickHouse stores data by column in sorted, merged parts, so it can scan and aggregate hundreds of millions of rows in under a second, as long as you insert in batches and rarely update.

## 37.4 In-process analytics: DuckDB

### SQLite for analytics

ClickHouse is a server. Sometimes you do not want a server at all: you have a few CSV or Parquet files, a notebook, a script in a CI job, or an export from a client, and you want fast SQL over it now. **DuckDB** is a columnar analytical database that runs **inside your own process**, like SQLite (Chapter 36), with no server to install. You `pip install duckdb`, and your Python program becomes the database.

> **The problem it solved:** Data scientists kept their data in pandas DataFrames or in files, and moving it into a database server for SQL was slow and awkward. SQLite was easy to embed but row-oriented and slow for aggregations. At the CWI institute in Amsterdam, where MonetDB had been built, **Mark Raasveldt** and **Hannes Mühleisen** created **DuckDB**, first released in 2019, as an embedded column store: one library, no server, able to query CSV, Parquet and DataFrames in place. DuckDB 1.0, its first stable release, came out in June 2024.

Volume 2, Chapter 10 (Data Science and Statistics) uses DuckDB for SQL on files inside a data science workflow. Here we look at it as one more database in your toolbox.

```bash
pip install duckdb
```

Save these ten food delivery orders as `orders.csv`:

```text
order_id,city,restaurant,rider_id,amount,placed_at,delivered_at
1001,Lahore,Biryani House,R1,1250.00,2026-03-01 12:05:00,2026-03-01 12:41:00
1002,Karachi,Karahi Point,R2,1800.00,2026-03-01 12:10:00,2026-03-01 12:58:00
1003,Lahore,Pizza Corner,R3,2200.00,2026-03-01 13:00:00,2026-03-01 13:29:00
1004,Islamabad,Biryani House,R4,950.00,2026-03-01 13:15:00,2026-03-01 13:47:00
1005,Lahore,Biryani House,R1,1400.00,2026-03-01 19:30:00,2026-03-01 20:12:00
1006,Karachi,Pizza Corner,R2,2600.00,2026-03-01 20:00:00,2026-03-01 20:35:00
1007,Karachi,Karahi Point,R5,1100.00,2026-03-02 12:20:00,2026-03-02 13:15:00
1008,Lahore,Karahi Point,R3,1750.00,2026-03-02 13:05:00,2026-03-02 13:38:00
1009,Islamabad,Pizza Corner,R4,2050.00,2026-03-02 19:45:00,2026-03-02 20:20:00
1010,Lahore,Pizza Corner,R1,1900.00,2026-03-02 20:10:00,2026-03-02 20:44:00
```

Query the file directly, with no import step:

```python
# duck_demo.py
import duckdb

# Query the CSV file directly. DuckDB detects the columns and types.
duckdb.sql("""
    SELECT city,
           count(*)               AS orders,
           sum(amount)            AS revenue,
           round(avg(date_diff('minute', placed_at, delivered_at)), 1) AS avg_minutes
    FROM 'orders.csv'
    GROUP BY city
    ORDER BY revenue DESC
""").show()
```

Output:

```text
┌───────────┬────────┬─────────┬─────────────┐
│   city    │ orders │ revenue │ avg_minutes │
│  varchar  │ int64  │ double  │   double    │
├───────────┼────────┼─────────┼─────────────┤
│ Lahore    │      5 │  8500.0 │        34.8 │
│ Karachi   │      3 │  5500.0 │        46.0 │
│ Islamabad │      2 │  3000.0 │        33.5 │
└───────────┴────────┴─────────┴─────────────┘
```

DuckDB read the header, guessed that `placed_at` is a timestamp and `amount` a number, and ran a columnar aggregation. The same query works on a CSV of ten million rows, and DuckDB uses all your CPU cores for it.

Now save to a database file, convert to Parquet and use window functions (Chapter 28):

```python
# duck_more.py
import duckdb

con = duckdb.connect("analytics.duckdb")   # a single file on disk

# Load the CSV into a real table, then export it as compressed Parquet.
con.execute("CREATE OR REPLACE TABLE orders AS SELECT * FROM read_csv('orders.csv')")
con.execute("COPY orders TO 'orders.parquet' (FORMAT parquet)")

# Read the Parquet file back and rank restaurants inside each city.
rows = con.execute("""
    SELECT city, restaurant, sum(amount) AS revenue,
           rank() OVER (PARTITION BY city ORDER BY sum(amount) DESC) AS place
    FROM read_parquet('orders.parquet')
    GROUP BY city, restaurant
    QUALIFY place = 1
    ORDER BY city
""").fetchall()
for row in rows:
    print(row)

# Parameters use ? placeholders, never string formatting.
busy = con.execute(
    "SELECT rider_id, count(*) FROM orders WHERE city = ? GROUP BY rider_id ORDER BY 2 DESC",
    ["Lahore"],
).fetchall()
print(busy)
con.close()
```

Output:

```text
('Islamabad', 'Pizza Corner', 2050.0, 1)
('Karachi', 'Karahi Point', 2900.0, 1)
('Lahore', 'Pizza Corner', 4100.0, 1)
[('R1', 3), ('R3', 2)]
```

`QUALIFY` filters on the result of a window function, the way `HAVING` filters on an aggregate. It saves you a subquery and is supported by DuckDB, ClickHouse, Snowflake and BigQuery, though not by PostgreSQL.

**Parquet** is a columnar file format: the file itself stores data by column, compressed, with types and statistics. It is the standard way to move analytical data between tools. pandas, Polars, Spark, ClickHouse, BigQuery and DuckDB all read it.

DuckDB can also read straight from your running PostgreSQL with its `postgres` extension, which is useful for a one-off heavy report without building a pipeline. Point it at a read replica, not the primary:

```sql
INSTALL postgres;
LOAD postgres;
ATTACH 'host=localhost port=5432 dbname=shop user=report password=secret' AS pg (TYPE postgres, READ_ONLY);

SELECT date_trunc('day', created_at) AS day, count(*) AS orders
FROM pg.public.orders
GROUP BY day
ORDER BY day;
```

DuckDB has clients for many languages, including Node.js (`@duckdb/node-api`), and a WebAssembly build that runs inside the browser. **MotherDuck** is a managed cloud service built on DuckDB.

> **Difference:** **DuckDB vs ClickHouse.** Both are columnar and fast. DuckDB is a library inside one process: perfect for notebooks, scripts, data files, CI jobs and small single-user tools, but it is not built for many concurrent writers or for serving a dashboard to thousands of users. ClickHouse is a server (or cluster) built for continuous ingestion and many concurrent queries from apps. A common path is to explore with DuckDB and serve production dashboards from ClickHouse.

> **Difference:** **DuckDB vs SQLite.** Both are embedded, single-file databases. SQLite is row-oriented and built for transactions: an app's local data, lots of small reads and writes. DuckDB is column-oriented and built for analysis: large scans and aggregations. A mobile app stores its data in SQLite. A data analyst studying exported orders uses DuckDB.

> **Real-world example:** A **school or university LMS** exports quiz attempts, attendance and grades every night as Parquet files to object storage. The academic office runs a small Python script with DuckDB that reads the last term's files and produces reports: average marks per course, students whose attendance dropped below 75%, and questions most students got wrong. There is no analytics server to maintain, the script runs in seconds on a laptop or in a scheduled CI job, and the production LMS database is never touched.

> **Looking ahead:** Analytics is moving towards **open table formats** such as **Apache Iceberg** and Delta Lake, which describe a table as a set of Parquet files in object storage plus metadata, so that many engines can read and write the same table. DuckDB, ClickHouse, Spark, Snowflake and BigQuery have all added support for reading Iceberg tables. Expect more companies to keep analytical data once, in their own object storage, and to choose the query engine per job. What to learn now: Parquet, partitioning by date, and SQL window functions, because they apply to every engine in that world.

> **In one line:** DuckDB is a columnar database inside your own program that runs fast SQL straight on CSV, Parquet and other databases, with no server.

## 37.5 Graph databases: Neo4j and Cypher

### When the relationships are the data

Some questions are about **connections** more than about records. "Which accounts are linked to this scammer through shared phones, devices or transfers, up to three steps away?" "Customers who bought this also bought what?" "Which doctors referred patients to each other?" In SQL each step is a join. Two or three steps are fine. Six steps over millions of rows, where you do not know the number of steps in advance, become slow and hard to write, even with recursive CTEs (Chapter 28).

A **graph database** stores the connections themselves as first-class data. The common model is the **property graph**:

- **Nodes** are the things: a customer, a product, an account, a phone number. Each node has one or more **labels**, such as `:Customer`.
- **Relationships** connect two nodes. Each has a **type**, such as `:BOUGHT`, and a direction.
- Both nodes and relationships hold **properties**: key-value pairs such as `name: 'Ayesha'` or `at: 2026-03-01`.

```text
   (:Customer {id:'C1', name:'Ayesha'})
          │
          │ :BOUGHT {at:'2026-03-01'}
          ▼
   (:Product {id:'P9', name:'Cotton kurta'}) ◄─:BOUGHT── (:Customer {id:'C2'})
                                                              │
                                                              │ :BOUGHT
                                                              ▼
                                                  (:Product {id:'P4',
                                                         name:'Khussa'})
```

Neo4j stores each relationship as a direct link from one node record to another. Following a relationship is a pointer jump, not an index lookup, so the cost of a query depends on the part of the graph it touches, not on the total size of the database. This is often called **index-free adjacency**.

> **The problem it solved:** Relational databases were designed for tables of records, and every connection between records has to be rebuilt at query time with joins. In the 2000s, a team in Sweden including **Emil Eifrem**, **Johan Svensson** and **Peter Neubauer** was building a content management system whose data was mostly links, and joins kept getting slower and more complex. They built a database that stored the links directly, which became **Neo4j**. Neo4j then created **Cypher**, a query language in which you draw the pattern you are looking for with ASCII arrows, and released its definition as **openCypher** in 2015 so that other databases could implement it.

### Running Neo4j

```bash
docker run -d --name neo4j \
  -p 7474:7474 -p 7687:7687 \
  -e NEO4J_AUTH=neo4j/password123 \
  neo4j:5
```

Port `7474` serves **Neo4j Browser**, a web page at `http://localhost:7474` where you type Cypher and see the graph drawn. Port `7687` is the **Bolt** protocol that drivers use. The password must be at least eight characters.

### Cypher basics

Cypher describes patterns with brackets and arrows: `(n:Label)` is a node, `-[:TYPE]->` a relationship. The Cypher examples in this chapter use `text` blocks.

First, add uniqueness constraints. They also create the indexes used to find the starting nodes:

```text
CREATE CONSTRAINT customer_id IF NOT EXISTS
FOR (c:Customer) REQUIRE c.id IS UNIQUE;

CREATE CONSTRAINT product_id IF NOT EXISTS
FOR (p:Product) REQUIRE p.id IS UNIQUE;
```

Create data with `MERGE`, which finds a matching pattern or creates it if it is missing:

```text
MERGE (a:Customer {id: 'C1'}) SET a.name = 'Ayesha'
MERGE (b:Customer {id: 'C2'}) SET b.name = 'Bilal'
MERGE (c:Customer {id: 'C3'}) SET c.name = 'Sana'
MERGE (kurta:Product  {id: 'P9'}) SET kurta.name  = 'Cotton kurta'
MERGE (khussa:Product {id: 'P4'}) SET khussa.name = 'Khussa'
MERGE (shawl:Product  {id: 'P7'}) SET shawl.name  = 'Shawl'
MERGE (a)-[:BOUGHT]->(kurta)
MERGE (b)-[:BOUGHT]->(kurta)
MERGE (b)-[:BOUGHT]->(khussa)
MERGE (c)-[:BOUGHT]->(kurta)
MERGE (c)-[:BOUGHT]->(khussa)
MERGE (c)-[:BOUGHT]->(shawl);
```

Read data with `MATCH`:

```text
// Everything Bilal bought
MATCH (:Customer {id: 'C2'})-[:BOUGHT]->(p:Product)
RETURN p.name AS product;
```

> **Difference:** **`CREATE` vs `MERGE`.** `CREATE` always makes new nodes and relationships, so running the same script twice gives duplicates. `MERGE` first looks for the whole pattern you wrote and only creates it if nothing matches. Use `MERGE` on a single node with its unique key, then `MERGE` the relationship separately, as above. If you `MERGE` a long pattern in one go and any part differs, Neo4j creates the whole pattern again, including duplicate nodes.

### Recommendations: "customers who bought this also bought"

```text
MATCH (me:Customer {id: $customerId})-[:BOUGHT]->(:Product)
      <-[:BOUGHT]-(other:Customer)-[:BOUGHT]->(rec:Product)
WHERE other <> me
  AND NOT EXISTS { (me)-[:BOUGHT]->(rec) }
RETURN rec.name AS product, count(DISTINCT other) AS buyers
ORDER BY buyers DESC
LIMIT 5;
```

Read it as a picture: start at me, go to the products I bought, go back to other customers who bought them, then go forward to what those customers bought that I have not. `$customerId` is a **parameter**, passed separately by the driver, just like `$1` in SQL. For Ayesha (`C1`), the answer is Khussa with 2 buyers and Shawl with 1.

The same question in SQL needs a self-join of the orders table three times. It works, but each extra hop multiplies the rows the database must combine, while the graph query only walks out from one customer.

### Fraud rings: following links of unknown length

Fraud teams look for **rings**: groups of accounts that look separate but share phones, devices, addresses or money flows. Model accounts and the things they use as nodes:

```text
(:Account)-[:USES]->(:Phone)
(:Account)-[:USES]->(:Device)
(:Account)-[:SENT_TO {amount: 5000}]->(:Account)
```

Find every account within three steps of a flagged one. `*1..6` means "between 1 and 6 relationships", and each account-to-account step through a phone or device takes two relationships:

```text
MATCH path = (flagged:Account {id: $flaggedId})-[:USES*1..6]-(other:Account)
WHERE other <> flagged
RETURN other.id AS account, min(length(path)) / 2 AS steps_away
ORDER BY steps_away, account
LIMIT 100;
```

Find the shortest chain linking two accounts through devices, phones or transfers:

```text
MATCH (a:Account {id: $from}), (b:Account {id: $to})
MATCH p = shortestPath((a)-[:USES|SENT_TO*..8]-(b))
RETURN [n IN nodes(p) | coalesce(n.id, n.number)] AS chain;
```

`[:USES|SENT_TO*..8]` means "relationships of either type, up to eight of them, in either direction". The list comprehension `[n IN nodes(p) | ...]` turns the path into a readable list of ids.

> **Common mistake:** Writing a variable-length pattern with no upper limit, such as `-[:USES*]-`. On a real graph, a few popular nodes (one shared office Wi-Fi device, a support phone number) connect almost everything, and the query tries to enumerate millions of paths until it runs out of memory. Always set an upper bound (`*1..6`), start from a node found by a unique key, and filter out "super nodes" that link too many accounts to be meaningful. Run `PROFILE` before the query to see how many rows each step produces.

> **From the past:** In April 2016 the **International Consortium of Investigative Journalists** (ICIJ) and its media partners published the **Panama Papers**, based on about 11.5 million leaked documents from **Mossack Fonseca**, a Panamanian law firm that set up offshore companies. The hard part was not reading the documents but tracing the links: which person was a director or shareholder of which company, which company owned which other company, and who stood behind them. The ICIJ has described loading the extracted entities and their relationships into **Neo4j** and giving journalists a visual tool on top of it, so that reporters in many countries could follow ownership chains without writing code. The investigation led to resignations of senior politicians in several countries, including the prime minister of Iceland. The lesson for engineers: when the question is "who is connected to whom, through what", a graph model can make an otherwise impossible analysis practical.

### Neo4j from Node.js

The official driver is `neo4j-driver`. Its `executeQuery` method handles sessions, transactions and retries for you.

```bash
npm install neo4j-driver
```

```typescript
// graph/recommendations.ts
import neo4j from 'neo4j-driver';

const driver = neo4j.driver(
  process.env.NEO4J_URI ?? 'neo4j://localhost:7687',
  neo4j.auth.basic(process.env.NEO4J_USER ?? 'neo4j', process.env.NEO4J_PASSWORD ?? ''),
  // Return small integers as normal JS numbers instead of Neo4j Integer objects.
  { disableLosslessIntegers: true },
);

interface Purchase {
  customerId: string;
  productId: string;
  productName: string;
}

// Load purchases in batches. UNWIND turns the list parameter into one row per item.
export async function savePurchases(rows: Purchase[]): Promise<void> {
  await driver.executeQuery(
    `UNWIND $rows AS row
     MERGE (c:Customer {id: row.customerId})
     MERGE (p:Product {id: row.productId})
       ON CREATE SET p.name = row.productName
     MERGE (c)-[:BOUGHT]->(p)`,
    { rows },
    { database: 'neo4j' },
  );
}

export async function recommendFor(customerId: string) {
  const { records } = await driver.executeQuery(
    `MATCH (me:Customer {id: $customerId})-[:BOUGHT]->(:Product)
           <-[:BOUGHT]-(other:Customer)-[:BOUGHT]->(rec:Product)
     WHERE other <> me AND NOT EXISTS { (me)-[:BOUGHT]->(rec) }
     RETURN rec.id AS id, rec.name AS name, count(DISTINCT other) AS buyers
     ORDER BY buyers DESC
     LIMIT 5`,
    { customerId },
    { database: 'neo4j', routing: neo4j.routing.READ }, // reads can go to replicas
  );
  return records.map((r) => ({
    id: r.get('id') as string,
    name: r.get('name') as string,
    buyers: r.get('buyers') as number,
  }));
}
```

> **Real-world example:** A payments app like **JazzCash** or **Easypaisa** could copy account sign-ups, device fingerprints, phone numbers and transfers from its main ledger database into a graph every few minutes. When one account is confirmed as a scammer, a Cypher query finds every account within three steps of it through shared devices or a chain of quick transfers. Those accounts are not blocked automatically, because shared devices also happen in honest families. Instead they go to a review queue with the chain drawn as a picture, so an analyst can decide in seconds. The ledger itself stays in the relational database, which keeps the money correct.

> **Difference:** **Graph database vs recursive SQL.** PostgreSQL can walk a graph with `WITH RECURSIVE` (Chapter 28), and for a fixed, small number of hops over modest data, that is often enough and saves running a second system. A graph database wins when paths are long or of unknown length, when you need path functions (shortest path, all paths, path patterns), and when the queries are mostly about traversals. If your "graph" is only a parent-child tree, such as categories, stay in PostgreSQL.

Other graph options include **Amazon Neptune** (managed, supports openCypher and Gremlin), **Memgraph** (in-memory, Cypher-compatible) and **Apache AGE**, a PostgreSQL extension that adds Cypher queries to a normal PostgreSQL database.

> **Looking ahead:** In April 2024 ISO published **GQL** (Graph Query Language) as an international standard, the first new ISO database query language since SQL, and it is based heavily on Cypher. The SQL:2023 standard also added **SQL/PGQ**, which lets SQL databases define a property graph over ordinary tables and query it with arrow patterns. Expect more relational databases and graph vendors to support these standards over the next few years, so that graph queries become a feature of many databases instead of a separate product. What to learn now: Cypher's pattern syntax, because GQL and SQL/PGQ use the same ideas.

> **In one line:** A graph database stores relationships as direct links between nodes, so questions about connections of any depth are answered by walking the graph instead of joining tables.

## 37.6 Time-series databases: TimescaleDB and InfluxDB

### What makes time-series data different

A **time series** is a sequence of measurements, each with a timestamp: a rider's GPS position every five seconds, a server's CPU use every ten seconds, a patient monitor's heart rate every second, a share price at every trade. Time-series data has a recognisable shape:

- It is **append-only**. New points arrive all the time. Old points are almost never changed.
- It arrives **roughly in time order**.
- Queries are almost always about a **time range**, usually the recent past: "last 15 minutes", "yesterday".
- Recent data is needed at full detail. Old data is needed only as **summaries**: hourly averages from last year are fine.
- The volume is large. 10,000 riders sending a point every 5 seconds is 120,000 rows a minute, more than 170 million a day.

A plain PostgreSQL table can store this, but after a few months the table and its indexes are huge, inserts slow down as the indexes stop fitting in memory, and deleting old rows with `DELETE` creates a mountain of dead tuples for VACUUM (Chapter 29).

> **The problem it solved:** Monitoring tools have stored metrics in special formats for decades. **RRDtool**, released by **Tobias Oetiker** in 1999, kept fixed-size "round robin" files that automatically averaged old data into coarser steps. As cloud servers, phones and sensors multiplied, teams needed real databases for this data. **InfluxDB**, first released in 2013 by the company that became InfluxData, was built only for time series, with its own storage engine and query languages. **TimescaleDB**, launched in 2017, took the opposite route: it is a PostgreSQL extension, so time-series data lives in normal SQL tables next to the rest of your data, while the extension handles partitioning by time, compression and summaries.

### TimescaleDB: time series inside PostgreSQL

```bash
# PostgreSQL with the TimescaleDB extension. Port 5434 avoids clashing with another Postgres.
docker run -d --name timescale \
  -p 5434:5432 \
  -e POSTGRES_PASSWORD=secret \
  timescale/timescaledb:latest-pg17

psql "postgresql://postgres:secret@localhost:5434/postgres"
```

A **hypertable** looks like one table to your queries, but TimescaleDB splits it into many child tables called **chunks**, each covering one time range, such as one day. Inserts go to the newest chunk, which stays small and in memory. Queries for "last hour" only open the chunks that cover the last hour. Dropping old data drops whole chunks, which is instant and leaves no dead tuples.

```text
             gps_points  (one hypertable, queried like one table)
  ┌──────────────┬──────────────┬──────────────┬──────────────┐
  │ chunk        │ chunk        │ chunk        │ chunk        │
  │ 1 Mar        │ 2 Mar        │ 3 Mar        │ 4 Mar (now)  │
  │ columnstore, │ columnstore, │ row store    │ row store,   │
  │ compressed   │ compressed   │              │ inserts here │
  └──────────────┴──────────────┴──────────────┴──────────────┘
   old chunks: compressed, later dropped        recent: fast writes
```

Create a hypertable for NOX GPS points:

```sql
CREATE EXTENSION IF NOT EXISTS timescaledb;

CREATE TABLE gps_points (
  device_id    TEXT             NOT NULL,
  recorded_at  TIMESTAMPTZ      NOT NULL,
  lat          DOUBLE PRECISION NOT NULL,
  lng          DOUBLE PRECISION NOT NULL,
  speed_kmh    REAL,
  battery_pct  SMALLINT
);

-- Turn it into a hypertable partitioned by time, one chunk per day.
SELECT create_hypertable('gps_points', by_range('recorded_at', INTERVAL '1 day'));

-- The most common query: one device, recent time range.
CREATE INDEX ON gps_points (device_id, recorded_at DESC);
```

Recent TimescaleDB versions can also create a hypertable directly with `CREATE TABLE ... WITH (tsdb.hypertable)`. The `create_hypertable` call above works in all current versions and makes the step explicit.

Query it with normal SQL plus TimescaleDB's helper functions. `time_bucket` groups timestamps into fixed-size buckets, like `date_trunc` but for any interval:

```sql
-- Average speed and number of points per 5 minutes for one device today.
SELECT time_bucket('5 minutes', recorded_at) AS bucket,
       round(avg(speed_kmh)::numeric, 1)      AS avg_speed,
       count(*)                               AS points
FROM gps_points
WHERE device_id = 'NOX-1042'
  AND recorded_at >= now() - INTERVAL '1 day'
GROUP BY bucket
ORDER BY bucket;

-- Latest known position of every device seen in the last 10 minutes.
SELECT DISTINCT ON (device_id) device_id, recorded_at, lat, lng, battery_pct
FROM gps_points
WHERE recorded_at >= now() - INTERVAL '10 minutes'
ORDER BY device_id, recorded_at DESC;
```

> **Common mistake:** Adding a primary key or unique constraint that does not include the time column, such as `id BIGSERIAL PRIMARY KEY`. TimescaleDB refuses, because each chunk is a separate table and uniqueness can only be checked within a chunk. Time-series rows rarely need a surrogate id. If you need uniqueness, make it include the time column, for example `UNIQUE (device_id, recorded_at)`, which also stops a phone that resends the same point from creating duplicates.

### Downsampling with continuous aggregates

**Downsampling** means replacing fine-grained data with coarser summaries: from a point every 5 seconds to one row per device per hour. TimescaleDB does this with **continuous aggregates**: materialised views that refresh only the time ranges that changed.

```sql
CREATE MATERIALIZED VIEW device_hourly
WITH (timescaledb.continuous) AS
SELECT device_id,
       time_bucket('1 hour', recorded_at) AS hour,
       avg(speed_kmh)                     AS avg_speed,
       max(speed_kmh)                     AS max_speed,
       min(battery_pct)                   AS min_battery,
       count(*)                           AS points
FROM gps_points
GROUP BY device_id, hour;

-- Every 30 minutes, refresh the window from 3 days ago up to 1 hour ago.
SELECT add_continuous_aggregate_policy('device_hourly',
  start_offset      => INTERVAL '3 days',
  end_offset        => INTERVAL '1 hour',
  schedule_interval => INTERVAL '30 minutes');
```

### Compression and retention

Older chunks can be converted to TimescaleDB's **columnstore**, a compressed column format inside PostgreSQL, which usually shrinks them many times over and speeds up scans. Then a **retention policy** drops raw chunks once they are too old, while the hourly summaries stay.

```sql
-- Store old chunks by column, grouped by device and ordered by time.
ALTER TABLE gps_points SET (
  timescaledb.enable_columnstore = true,
  timescaledb.segmentby = 'device_id',
  timescaledb.orderby   = 'recorded_at DESC'
);
CALL add_columnstore_policy('gps_points', after => INTERVAL '7 days');

-- Keep raw points for 90 days, hourly summaries for 2 years.
SELECT add_retention_policy('gps_points',    drop_after => INTERVAL '90 days');
SELECT add_retention_policy('device_hourly', drop_after => INTERVAL '2 years');
```

TimescaleDB versions before 2.18 call the columnstore "compression": the settings are `timescaledb.compress` and `timescaledb.compress_segmentby`, and the policy is `add_compression_policy`. You will see both names in tutorials.

> **Difference:** **Retention vs downsampling.** **Retention** deletes data older than a limit: after 90 days the raw GPS points are gone. **Downsampling** keeps a smaller summary of that data: hourly averages that last for years. You almost always use them together. Make sure the summary is built before the raw data is dropped: the continuous aggregate's refresh window (3 days here) must be well inside the retention period (90 days).

Because a hypertable is a normal PostgreSQL table, everything from Chapters 28 to 31 still works: joins with your `devices` table, Prisma or `pg` from NestJS, `pg_dump` backups and read replicas. Create the hypertable and policies in a raw SQL migration, since Prisma does not know about them.

> **Real-world example:** **NOX** receives a GPS point from every monitored device every few seconds over Socket.IO (Chapter 25). The NestJS gateway buffers points for a second and inserts them in one multi-row `INSERT` into a `gps_points` hypertable on the same PostgreSQL cluster as the rest of NOX. The live map reads the latest position per device. The "route history" screen reads raw points for the last 7 days and hourly summaries for anything older. A retention policy drops raw points after 90 days, which also keeps NOX in line with a privacy rule that detailed location history must not be kept forever.

> **Real-world example:** A ride-hailing app like **Careem** or **Uber** could store driver locations and trip events as time series. Raw points at a few seconds' resolution feed live matching and fare disputes for a short period. Five-minute summaries of supply and demand per area (for example per H3 hexagon) feed surge pricing and planning for months. Keeping the summaries and dropping the raw points controls storage cost and reduces how much sensitive location history the company holds.

### InfluxDB: a purpose-built time-series database

**InfluxDB** is a separate database built only for time series. Its data model:

- A **measurement** is like a table name, such as `gps` or `cpu`.
- **Tags** are indexed text labels used for filtering and grouping, such as `device=NOX-1042` or `city=Lahore`.
- **Fields** are the measured values, such as `speed=42.5`.
- Every point has a **timestamp**.

Points are written in a simple text format called **line protocol**: measurement and tags, a space, fields, a space, then a timestamp in nanoseconds since 1970.

```text
gps,device=N1042,city=LHR lat=31.5204,lng=74.3587,speed=42.5 1772353800000000000
gps,device=N2210,city=KHI lat=24.8607,lng=67.0011,speed=0 1772353805000000000
```

InfluxDB 3, the current generation, was rebuilt in Rust on Apache Arrow, the DataFusion query engine and Parquet files in object storage, and it supports SQL as well as its older InfluxQL language. The open-source edition is **InfluxDB 3 Core** (Docker image `influxdb:3-core`). In its SQL, `date_bin(INTERVAL '5 minutes', time)` plays the same role as TimescaleDB's `time_bucket`, so a five-minute average per device is an ordinary `GROUP BY`.

> **Common mistake:** Putting values with endless variety into InfluxDB tags, such as an order id, a user id for millions of users, or a full URL. Tags are indexed, and every distinct combination of tag values creates a new **series**. Millions of series (high **cardinality**) used to make older InfluxDB versions slow and memory-hungry, and they still make queries and storage less efficient. Put identifiers that change per point into fields, and keep tags for a limited set of labels such as device, city or region.

> **Difference:** **TimescaleDB vs InfluxDB.** TimescaleDB is PostgreSQL: full SQL, joins with your business tables, transactions, Prisma and the tools you already know, with time-series features added. Choose it when the time series belongs to an app that already uses PostgreSQL, like NOX. InfluxDB is a separate, purpose-built system with its own write format, retention per database and a large ecosystem of collectors such as **Telegraf**. Choose it for infrastructure and sensor metrics that live apart from the app's data. For server metrics only, many teams use **Prometheus** instead, which pulls metrics from services and is the usual partner of Grafana dashboards.

> **In one line:** A time-series database splits data by time so that recent writes stay fast, old data is compressed or summarised, and expired data is dropped in whole chunks.

## 37.7 Distributed SQL: CockroachDB

### The limit of one primary

A normal PostgreSQL setup has one **primary** server that accepts all writes, plus read replicas (Chapter 29, section 29.12). That design is simple and handles a lot. It has two hard limits. First, all writes go through one machine, so write capacity is capped by the biggest server you can buy. Second, if the primary's data centre goes down, someone, or an automated failover tool, must promote a replica, and with asynchronous replication the last few seconds of writes may be lost.

The classic answer is **sharding**: split the data across several independent databases, for example by customer id, and route each query to the right one. Sharding works, but your application must know the routing rules, a transaction across two shards is no longer simple, and moving data between shards is painful.

**Distributed SQL** databases do the sharding and replication inside the database, while still giving you SQL, transactions and strong consistency. From the application's point of view, it is one database.

> **The problem it solved:** For years the choice for large systems was either a relational database that did not scale writes across machines, or a NoSQL store that scaled but gave up transactions and joins (Chapter 27, section 27.13 on CAP). Google hit this limit itself: its advertising backend ran on manually sharded MySQL that was hard to grow and re-shard. Google built **Spanner**, a globally distributed database that kept transactions, and later moved the advertising backend onto F1, a SQL database built on top of Spanner. Spanner showed that strong consistency at global scale was possible, and a new family of databases followed: **CockroachDB**, **YugabyteDB** and **TiDB** as open-source designs, and later managed services from the big clouds.

> **From the past:** In 2012, at the OSDI systems conference, **Google** published the paper "Spanner: Google's Globally-Distributed Database". Its most surprising idea was **TrueTime**: Google put GPS receivers and atomic clocks in its data centres so that every server knew the current time within a small, known uncertainty. When a transaction committed, Spanner waited out that uncertainty before reporting success, so that the order of commits matched real time everywhere in the world. Other teams could not install atomic clocks, so they adapted the design. **CockroachDB**, started in 2015 by **Spencer Kimball**, **Peter Mattis** and **Ben Darnell**, three former Google engineers, uses **hybrid logical clocks**, which combine normal server clocks with counters, and handles the remaining uncertainty by occasionally restarting a transaction. The lesson: a distributed database is only as correct as its idea of time, and different designs pay for that correctness in different ways.

### How CockroachDB works

CockroachDB speaks the PostgreSQL wire protocol, so `psql`, the `pg` driver and Prisma can connect to it. Underneath it works very differently:

1. All data, including tables and indexes, is stored as one huge sorted map of keys to values.
2. That key space is split into **ranges**, contiguous slices of keys. A range splits in two when it grows too large.
3. Each range is copied to three nodes by default (the **replication factor**).
4. The copies of each range use the **Raft** consensus protocol: one copy is the **leader**, every write is sent to all copies, and it is committed only when a **majority** (two of three) have stored it.
5. One copy holds the **lease** for the range. This **leaseholder** serves consistent reads without asking the others.

```text
  Table "payments", key space split into ranges, 3 copies each

          node 1            node 2            node 3
       ┌──────────┐      ┌──────────┐      ┌──────────┐
       │ Range A ★│      │ Range A  │      │ Range A  │
       │ Range B  │      │ Range B ★│      │ Range B  │
       │ Range C  │      │ Range C  │      │ Range C ★│
       └──────────┘      └──────────┘      └──────────┘
   ★ = leaseholder.  A write to Range A commits when 2 of 3 copies have it.
   If node 3 dies, every range still has a majority: no data is lost.
```

Because a write needs a majority, a three-node cluster survives the loss of any one node with no lost commits and no manual failover. Five copies survive two failures. The price is **latency**: every write waits for a round trip to at least one other node. Inside one data centre that is a millisecond or two. Across continents it can be 100 milliseconds or more.

> **Difference:** **Read replicas vs consensus replication.** With PostgreSQL streaming replication, the primary commits on its own and sends changes to replicas afterwards (unless you configure synchronous replication), so a failover can lose recent writes and needs a promotion step. With Raft in CockroachDB, a write is not committed until a majority of copies have it, so losing a minority of nodes loses nothing and a new leader is chosen automatically within seconds. The trade-off is that every write pays for a network round trip.

### Running CockroachDB

For a quick experiment, `cockroach demo` starts a temporary in-memory cluster with sample data and opens a SQL shell:

```bash
docker run -it --rm cockroachdb/cockroach:latest demo
```

For a three-node cluster on your laptop, in insecure mode for learning only:

```bash
docker network create crdb

# roach1 publishes the SQL port (26257) and the web console (8080) to your machine.
docker run -d --name roach1 --hostname roach1 --net crdb \
  -p 26257:26257 -p 8080:8080 \
  cockroachdb/cockroach:latest start --insecure --join=roach1,roach2,roach3

# roach2 and roach3 are only reachable inside the Docker network.
for n in 2 3; do
  docker run -d --name roach$n --hostname roach$n --net crdb \
    cockroachdb/cockroach:latest start --insecure --join=roach1,roach2,roach3
done

# Initialise the cluster once, then open a SQL shell.
docker exec -it roach1 ./cockroach init --insecure
docker exec -it roach1 ./cockroach sql --insecure
```

Open `http://localhost:8080` for the DB Console, which shows nodes, ranges and replication. Try `docker stop roach3`: queries still work, and the console shows ranges being re-replicated after a few minutes.

> **Note:** In 2024 Cockroach Labs changed its licensing. The free "Core" edition was retired, and the full product became free for individuals and small companies under an "Enterprise Free" licence with conditions, with paid licences for larger companies. Read the current terms before you choose CockroachDB for a client. YugabyteDB is a fully open-source alternative with a similar design that reuses PostgreSQL's own query layer.

### CockroachDB SQL

Most PostgreSQL SQL works. A few things are specific:

```sql
CREATE DATABASE bank;
USE bank;

CREATE TABLE accounts (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),   -- random keys spread writes
  owner_name  STRING NOT NULL,                               -- STRING is CockroachDB's TEXT
  balance     DECIMAL(14, 2) NOT NULL CHECK (balance >= 0),
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE transfers (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  from_id     UUID NOT NULL REFERENCES accounts (id),
  to_id       UUID NOT NULL REFERENCES accounts (id),
  amount      DECIMAL(14, 2) NOT NULL CHECK (amount > 0),
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  INDEX transfers_from_idx (from_id, created_at DESC)        -- inline index syntax
);

-- See how the table is split and where each range's leaseholder lives.
SHOW RANGES FROM TABLE transfers;
```

> **Common mistake:** Using an ever-increasing primary key, such as a timestamp or a sequence, on a busy table in a distributed database. Keys are sorted, so every new row lands at the end of the key space, in the same range, on the same leaseholder. One node does all the work while the others sit idle, a **hotspot**. Use random UUIDs (`gen_random_uuid()`), or put a well-spread column first in the key, such as `(account_id, created_at)`, so that writes spread over many ranges.

### Transactions and retries

CockroachDB runs transactions at **SERIALIZABLE** isolation by default, the strictest level (Chapter 29, section 29.6). When two transactions conflict, one of them is aborted with SQLSTATE `40001` ("restart transaction") and the client is expected to try again. Recent versions also offer READ COMMITTED, but serializable with retries is the normal pattern.

```typescript
// bank/transfer.ts
import { Pool, PoolClient } from 'pg';

const pool = new Pool({ connectionString: process.env.DATABASE_URL }); // postgresql://...:26257/bank

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

// Run fn in a transaction and retry it when the database asks us to (SQLSTATE 40001).
async function withRetry<T>(fn: (client: PoolClient) => Promise<T>, maxAttempts = 5): Promise<T> {
  for (let attempt = 1; ; attempt++) {
    const client = await pool.connect();
    try {
      await client.query('BEGIN');
      const result = await fn(client);
      await client.query('COMMIT');
      return result;
    } catch (err) {
      await client.query('ROLLBACK').catch(() => undefined);
      const code = (err as { code?: string }).code;
      if (code === '40001' && attempt < maxAttempts) {
        await sleep(2 ** attempt * 20 + Math.random() * 20); // back off with jitter
        continue;
      }
      throw err;
    } finally {
      client.release();
    }
  }
}

export async function transfer(fromId: string, toId: string, amount: string): Promise<void> {
  await withRetry(async (tx) => {
    const debit = await tx.query(
      'UPDATE accounts SET balance = balance - $1 WHERE id = $2 AND balance >= $1',
      [amount, fromId],
    );
    if (debit.rowCount !== 1) throw new Error('Insufficient balance or unknown account');
    await tx.query('UPDATE accounts SET balance = balance + $1 WHERE id = $2', [amount, toId]);
    await tx.query('INSERT INTO transfers (from_id, to_id, amount) VALUES ($1, $2, $3)', [
      fromId,
      toId,
      amount,
    ]);
  });
}
```

Everything inside the function must be safe to run again, because a retry repeats it from the start. Do not send an SMS or call a payment provider inside the transaction. Do that after the commit, or through the outbox pattern in section 37.10.

Prisma supports CockroachDB as its own provider (`provider = "cockroachdb"` in `schema.prisma`), and Chapter 31's patterns apply. Prisma's interactive transactions do not retry `40001` for you, so wrap them in a retry helper like the one above.

### Multi-region tables

CockroachDB can place data near its users. Each node is started with a `--locality` flag naming its region, and then the database is told which regions it uses:

```sql
ALTER DATABASE bank SET PRIMARY REGION "asia-south1";
ALTER DATABASE bank ADD REGION "europe-west1";
ALTER DATABASE bank ADD REGION "us-east1";

-- Keep working even if a whole region is lost (needs at least three regions).
ALTER DATABASE bank SURVIVE REGION FAILURE;

-- Each row lives in the region in its hidden crdb_region column,
-- so a customer's data stays close to that customer.
ALTER TABLE accounts SET LOCALITY REGIONAL BY ROW;

-- Small, rarely changed tables: fast reads in every region, slower writes.
CREATE TABLE currencies (code STRING PRIMARY KEY, name STRING NOT NULL);
ALTER TABLE currencies SET LOCALITY GLOBAL;
```

> **Real-world example:** A **hospital** group with hospitals in several countries must often keep each patient's records inside that patient's country, and its staff need fast access to local records. With a distributed SQL database, the `patients` and `lab_results` tables can be `REGIONAL BY ROW`, so each row is stored in the region of the hospital that owns it, while a small `GLOBAL` table of test codes is readable quickly everywhere. Doctors get local speed, the data stays where the law says it must, and the group still runs one schema with one set of migrations. Whether this meets a specific country's rules is a legal question, so the design must be checked with the hospital's compliance team.

Other distributed SQL options include **Google Cloud Spanner** (managed, with a PostgreSQL interface), **YugabyteDB** (PostgreSQL-compatible), **TiDB** (MySQL-compatible) and **Amazon Aurora DSQL** (a serverless distributed SQL service announced by AWS in late 2024). **Citus** takes a different path: it is a PostgreSQL extension that shards tables across several PostgreSQL servers, which suits multi-tenant SaaS and analytics.

> **Difference:** **Distributed SQL vs sharded PostgreSQL (Citus or manual).** In distributed SQL, the database splits, moves and replicates data automatically, and any transaction can touch any rows with full consistency, at the cost of extra latency per write and a less mature ecosystem than PostgreSQL. With sharded PostgreSQL, each shard is a normal, fast PostgreSQL server and you keep the whole PostgreSQL ecosystem, but you choose a shard key, and queries or transactions across shards are slower or limited. Choose distributed SQL for high availability across zones or regions. Choose sharding when one tenant or key naturally owns its data.

> **In one line:** Distributed SQL splits tables into ranges replicated with consensus, so you get SQL transactions that survive machine or region failures, paying with network latency on every write and retries on conflicts.

## 37.8 Serverless and managed PostgreSQL: Supabase and Neon

Chapter 29 (section 29.18) and Chapter 35 introduced managed PostgreSQL, pooled and direct connection URLs, and Neon branches for preview deployments. This section adds how the two most popular developer platforms differ and how you call them.

Both run real PostgreSQL. Prisma, `pg`, `psql`, `pg_dump`, pgvector and the SQL from Chapters 28 and 29 work on both. The difference is what they put around the database.

**Neon** separates compute from storage. The storage layer keeps the WAL and pages, and compute nodes are started on demand, so an idle database can **scale to zero** and you pay little for it. Because storage is copy-on-write, you can create a **branch**, a full copy of a database at a point in time, in seconds.

```bash
# Neon CLI: create a branch for a pull request and print its connection string.
npx neonctl branches create --name preview-pr-42
npx neonctl connection-string preview-pr-42
```

For serverless and edge functions, Neon's driver sends queries over HTTP or WebSockets instead of a long-lived TCP connection:

```typescript
// app/api/medicines/route.ts in a Next.js app
import { neon } from '@neondatabase/serverless';

const sql = neon(process.env.DATABASE_URL!);

export async function GET(request: Request) {
  const q = new URL(request.url).searchParams.get('q') ?? '';
  // Values in ${} become query parameters, not pasted SQL text.
  const rows = await sql`
    SELECT id, name, price FROM medicines
    WHERE name ILIKE ${'%' + q + '%'}
    ORDER BY name LIMIT 20`;
  return Response.json(rows);
}
```

**Supabase** gives you PostgreSQL plus a backend around it: authentication, file storage, realtime change feeds, edge functions and an auto-generated REST API. The browser or Flutter app can query tables directly with a public key, and **row-level security** (Chapter 29, section 29.10) decides which rows each signed-in user may see.

```typescript
// Runs in the browser. Safe only because RLS policies protect every table.
import { createClient } from '@supabase/supabase-js';

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, // the public key, never the service role key
);

export async function searchMedicines(q: string) {
  const { data, error } = await supabase
    .from('medicines')
    .select('id, name, price')
    .ilike('name', `%${q}%`)
    .order('name')
    .limit(20);
  if (error) throw error;
  return data;
}
```

> **Warning:** Supabase gives every project a **service role key** that bypasses row-level security. It belongs only on your server, in an environment variable. If it is placed in a Flutter or Next.js client bundle, anyone who downloads your app can read and change every row of every table. Enable RLS on every table that the public key can reach, and test the policies as a normal signed-in user.

> **Difference:** **Supabase vs Neon.** Neon is a database service: serverless PostgreSQL with scale-to-zero and instant branches, and you bring your own backend (NestJS, FastAPI, Next.js API routes) and auth. Supabase is a backend platform built on PostgreSQL: database plus auth, storage, realtime and APIs, so a small app can skip writing a backend for simple CRUD. For the reader's NestJS projects, Neon (or any managed PostgreSQL) fits the existing architecture. For a quick product with a Flutter client and little backend logic, Supabase saves weeks.

The big clouds offer managed PostgreSQL too: **Amazon RDS** and **Aurora**, **Google Cloud SQL** and **AlloyDB**, and **Azure Database for PostgreSQL**. Developer platforms such as Railway and Render also host PostgreSQL. Choose by region (near your API), backups and point-in-time recovery, connection pooling, extensions you need (PostGIS, pgvector, TimescaleDB), and price at your expected size.

> **Looking ahead:** PostgreSQL has become the default database of many new platforms. In 2025 the data companies Databricks and Snowflake each bought a PostgreSQL company (Neon and Crunchy Data), and AI coding tools increasingly create a database per project or per branch automatically. Expect serverless PostgreSQL with branching, scale-to-zero and built-in pooling to become the normal way small projects start, and expect more extensions (vectors, time series, analytics) to be offered as switches in the dashboard. What to learn now: plain PostgreSQL skills (Chapters 28 and 29), migrations kept in code, and connection pooling, because they move with you between every provider.

> **In one line:** Managed PostgreSQL services run real PostgreSQL for you; Neon adds serverless compute and branches, and Supabase adds a whole backend with auth and row-level security.

## 37.9 Vector databases compared

Volume 2, Chapter 7 explained embeddings, approximate nearest-neighbour indexes such as HNSW, pgvector, and dedicated vector databases with a Chroma example (Volume 2, sections 7.5 to 7.7). Here is the short comparison you need when choosing one for a project:

| System | Type | Best for | Watch out for |
|---|---|---|---|
| **pgvector** | PostgreSQL extension | Apps already on PostgreSQL; joins vectors with users, stock, tenants | Very large collections need tuning and memory |
| **Pinecone** | Managed cloud only | No servers to run; serverless pricing | Proprietary; data in a vendor cloud |
| **Qdrant** | Open source (Rust), self-hosted or cloud | Fast filtered search, hybrid search, small footprint | One more system to sync |
| **Weaviate** | Open source (Go), self-hosted or cloud | Built-in embedding modules and hybrid search | More concepts to learn |
| **Milvus** | Open source, distributed | Billions of vectors, GPU indexes | Heavy to operate (many components) |
| **Chroma** | Open source, embedded or server | Prototypes, notebooks, local tools | Fewer production features |
| **Elasticsearch / OpenSearch** | Search engine with vector fields | Keyword plus vector hybrid in one engine | Large, memory-hungry clusters |

Starting Qdrant locally takes one command, and its dashboard is served at `http://localhost:6333/dashboard`:

```bash
docker run -d --name qdrant -p 6333:6333 -v qdrant_data:/qdrant/storage qdrant/qdrant
```

How to choose: if you already run PostgreSQL and have up to a few million vectors, use pgvector. If keyword search matters as much as meaning, consider Elasticsearch or OpenSearch with vector fields, or pgvector plus PostgreSQL full-text search merged with Reciprocal Rank Fusion (Volume 2, section 7.10). For very large collections or heavy vector traffic, use a dedicated system such as Qdrant, Weaviate or Milvus. With no operations team, use a managed service such as Pinecone, Qdrant Cloud, Weaviate Cloud or Zilliz (managed Milvus).

> **Difference:** **A vector database vs a search engine with vectors.** A vector database is built around nearest-neighbour search, with metadata filters added. A search engine is built around keyword relevance, with vector search added. If most queries are "find by meaning" (RAG over documents, similar images), start from a vector database or pgvector. If most queries are typed product searches where exact words, typos and facets matter, start from a search engine and add vectors to it.

> **In one line:** Pick a vector store by where your data already lives and how large it is; pgvector first, a dedicated vector database when scale or features demand it.

## 37.10 Kafka: an event log next to your databases

### Events as a shared log

Section 37.1 showed one source of truth feeding many derived stores. Something has to carry every change from the source to the copies, reliably, in order, and to several readers at once. That is the job of **Apache Kafka**.

Kafka is a distributed, durable, append-only **log** of events. It is not a database you query, and it is not a simple job queue. Producers append events to the end. Consumers read from any position and move forward at their own speed. Events stay for a configured time (for example 7 days) or forever, whether or not they have been read.

- A **topic** is a named log, such as `orders`.
- A topic is split into **partitions** for parallelism. Each partition is an ordered sequence of events, and each event in it has an **offset**, its position number.
- Each event has an optional **key**. Events with the same key always go to the same partition, so they keep their order. Use the order id or customer id as the key.
- A **consumer group** is a set of consumers that share the work of reading a topic. Each partition is read by one member of the group. Different groups read the same topic independently.

```text
  topic "orders" (3 partitions)          consumer groups, each with own offsets

  p0: [0][1][2][3][4][5] ──────────►  search-indexer   (at offset 5 on p0)
  p1: [0][1][2][3]       ──────────►  analytics-loader (at offset 2 on p0)
  p2: [0][1][2][3][4]    ──────────►  notifier         (at offset 4 on p0)
       ▲
       └─ producers append; key "order-1001" always goes to the same partition
```

> **From the past:** **Kafka** was built at **LinkedIn** around 2010 by **Jay Kreps**, **Neha Narkhede** and **Jun Rao**. LinkedIn had many systems (the main databases, search, the recommendation engine, monitoring and Hadoop) and a tangle of custom pipelines that copied data between each pair of them, each breaking in its own way. They built one high-throughput log that every system could write to and read from. LinkedIn open-sourced Kafka in 2011, and it became a top-level Apache project in 2012. In 2013 Kreps published a long essay called "The Log: What every software engineer should know about real-time data's unifying abstraction", which argued that a database's internal log and a company's event stream are the same idea. In 2014 the three founded Confluent to build a business around Kafka. The lesson: with N systems, point-to-point pipelines grow towards N times N connections, while a shared log needs only one connection per system.

### Running Kafka and sending events

Since Kafka 4.0 (2025), Kafka runs in **KRaft** mode only, using its own Raft-based controller instead of the separate ZooKeeper service that older versions needed. The official image starts a single-node broker with no extra settings:

```bash
docker run -d --name kafka -p 9092:9092 apache/kafka:latest

# Create a topic with 3 partitions.
docker exec -it kafka /opt/kafka/bin/kafka-topics.sh \
  --bootstrap-server localhost:9092 --create --topic orders --partitions 3
```

A Python producer and consumer with the `confluent-kafka` client:

```bash
pip install confluent-kafka
```

```python
# produce_orders.py
import json
from confluent_kafka import Producer

producer = Producer({"bootstrap.servers": "localhost:9092", "enable.idempotence": True})


def on_delivery(err, msg):
    # Called once Kafka has stored the event (or failed to).
    if err is not None:
        print("delivery failed:", err)
    else:
        print(f"stored in {msg.topic()} partition {msg.partition()} offset {msg.offset()}")


event = {"type": "order.placed", "order_id": 1001, "city": "Lahore", "amount": "1250.00"}
producer.produce(
    "orders",
    key=str(event["order_id"]),            # same order id, same partition, same order
    value=json.dumps(event).encode(),
    on_delivery=on_delivery,
)
producer.flush()                           # wait until all queued events are sent
```

```python
# consume_orders.py
import json
from confluent_kafka import Consumer

consumer = Consumer({
    "bootstrap.servers": "localhost:9092",
    "group.id": "analytics-loader",        # each group gets every event once
    "auto.offset.reset": "earliest",       # a new group starts from the beginning
    "enable.auto.commit": False,           # commit only after we have processed the event
})
consumer.subscribe(["orders"])

try:
    while True:
        msg = consumer.poll(1.0)           # wait up to one second
        if msg is None:
            continue
        if msg.error():
            print("error:", msg.error())
            continue
        event = json.loads(msg.value())
        print("processing", event["type"], event["order_id"])
        # ... write to ClickHouse, Elasticsearch, etc. Must be safe to repeat.
        consumer.commit(message=msg)       # remember our position
finally:
    consumer.close()
```

Kafka gives **at-least-once** delivery in this setup: if the consumer crashes after processing an event but before committing, it reads that event again on restart. So every consumer must be **idempotent**: processing the same event twice must have the same effect as once. Indexing a document by its id in Elasticsearch is naturally idempotent. Adding to a counter is not, unless you record which event ids you have already applied.

For Node.js, NestJS has a Kafka transport in `@nestjs/microservices`, and Confluent publishes `@confluentinc/kafka-javascript`, which supports a KafkaJS-style API.

### The outbox pattern

The hardest part is getting events into Kafka **without losing any**. The naive way writes to PostgreSQL and then to Kafka:

```typescript
await prisma.order.create({ data: order });          // 1. committed
await producer.send({ topic: 'orders', messages });  // 2. the process crashes here?
```

> **Common mistake:** Writing to the database and to Kafka (or to a search index) as two separate steps, the **dual write** problem. If the process crashes, the network fails or Kafka is briefly down between the two steps, the order exists but no event was sent, and the search index and dashboards never hear about it. Retrying in the app does not fully fix it, because the crash can happen at any moment. Use the outbox pattern or change data capture so that the database commit is the only thing that must succeed.

With the **transactional outbox**, the API writes the business row and an event row in the **same transaction**. A separate relay reads unsent events from the outbox table and publishes them:

```sql
CREATE TABLE outbox (
  id            BIGSERIAL PRIMARY KEY,
  aggregate_id  TEXT        NOT NULL,          -- e.g. the order id, used as the Kafka key
  type          TEXT        NOT NULL,          -- e.g. 'order.placed'
  payload       JSONB       NOT NULL,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
  published_at  TIMESTAMPTZ
);
CREATE INDEX outbox_unpublished ON outbox (id) WHERE published_at IS NULL;

-- In the API, one transaction:
BEGIN;
INSERT INTO orders (id, city, amount) VALUES (1001, 'Lahore', 1250.00);
INSERT INTO outbox (aggregate_id, type, payload)
VALUES ('1001', 'order.placed', '{"order_id": 1001, "city": "Lahore", "amount": "1250.00"}');
COMMIT;

-- In the relay, repeatedly: claim a batch without blocking other relays (section 29.7).
SELECT id, aggregate_id, type, payload
FROM outbox
WHERE published_at IS NULL
ORDER BY id
LIMIT 100
FOR UPDATE SKIP LOCKED;
-- ...publish each to Kafka, wait for delivery, then:
-- UPDATE outbox SET published_at = now() WHERE id = ANY($1);
```

If the relay crashes after publishing but before marking the rows, it publishes them again, which is fine because consumers are idempotent. Instead of writing your own relay, **Debezium** can read the outbox table (or every table) straight from the PostgreSQL WAL and publish to Kafka.

> **Difference:** **Kafka vs a database table of events.** A PostgreSQL table such as the outbox can hold events, and for one consumer at modest volume it is enough. Kafka is built for many independent consumer groups reading the same events at their own pace, very high throughput, long retention and replay from any point. Use a table when one worker processes a few events per second. Use Kafka when several systems need the same stream of changes. Chapter 24 compares Kafka with BullMQ and RabbitMQ as job queues.

Alternatives include **Redpanda** (Kafka-compatible, written in C++), managed **Amazon MSK** and **Confluent Cloud**, and for smaller needs **Redis Streams** (Chapter 36) or **NATS JetStream**.

> **Looking ahead:** Kafka 4.0 removed ZooKeeper completely and added an early version of **queues for Kafka** (share groups), so one topic can be consumed like a job queue where messages are handed to whichever consumer is free. Several products and proposals also store Kafka data directly in cheap object storage such as S3 instead of on broker disks, trading a little latency for much lower cost. Expect Kafka-compatible services to get cheaper and easier to run, and expect the Kafka protocol to remain the standard way to move change events between databases. What to learn now: topics, partitions, keys, consumer groups, idempotent consumers and the outbox pattern, because they apply to every Kafka-compatible system.

> **In one line:** Kafka is a durable, partitioned, replayable log that carries every change from your source of truth to the stores and services that need it.

## 37.11 SQL Server and Oracle for enterprise jobs

Banks, telecoms, hospitals, government bodies and large retailers often run **Microsoft SQL Server** or **Oracle Database**. Both are mature relational databases with the same core ideas as PostgreSQL: tables, indexes, transactions, ACID, query plans and replication. If you know PostgreSQL well, you can be productive in either within days. What changes is the dialect, the tools and the licensing.

**SQL Server** uses the **T-SQL** dialect and is tightly linked to the Microsoft stack (.NET and Entity Framework, Chapter 56, plus Azure SQL in the cloud). It runs on Linux and in Docker:

```bash
docker run -d --name mssql -p 1433:1433 \
  -e "ACCEPT_EULA=Y" -e "MSSQL_SA_PASSWORD=Str0ng!Passw0rd" \
  mcr.microsoft.com/mssql/server:2022-latest

# -C trusts the container's self-signed certificate.
docker exec -it mssql /opt/mssql-tools18/bin/sqlcmd -S localhost -U sa -P 'Str0ng!Passw0rd' -C
```

```sql
-- T-SQL (SQL Server)
CREATE TABLE dbo.Students (
  Id          INT IDENTITY(1, 1) PRIMARY KEY,      -- auto-increment
  FullName    NVARCHAR(200) NOT NULL,              -- N = Unicode, needed for Urdu names
  Email       NVARCHAR(320) NOT NULL UNIQUE,
  EnrolledAt  DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME()
);

SELECT TOP (10) FullName, EnrolledAt FROM dbo.Students ORDER BY EnrolledAt DESC;

-- Paging: OFFSET ... FETCH needs an ORDER BY.
SELECT FullName FROM dbo.Students ORDER BY Id OFFSET 20 ROWS FETCH NEXT 10 ROWS ONLY;
```

**Oracle Database** uses SQL plus **PL/SQL** for stored procedures, and is known for features large enterprises pay for, such as Real Application Clusters (several servers sharing one database). A free edition runs in Docker through a widely used community image:

```bash
docker run -d --name oracle -p 1521:1521 -e ORACLE_PASSWORD=secret gvenzl/oracle-free
```

```sql
-- Oracle
CREATE TABLE students (
  id           NUMBER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  full_name    VARCHAR2(200 CHAR) NOT NULL,
  email        VARCHAR2(320 CHAR) NOT NULL UNIQUE,
  enrolled_at  TIMESTAMP WITH TIME ZONE DEFAULT SYSTIMESTAMP NOT NULL
);

SELECT full_name FROM students ORDER BY enrolled_at DESC FETCH FIRST 10 ROWS ONLY;

-- DUAL is a one-row table for selecting expressions.
SELECT SYSTIMESTAMP FROM dual;
```

| Task | PostgreSQL | SQL Server (T-SQL) | Oracle |
|---|---|---|---|
| Auto id | `GENERATED ... AS IDENTITY` | `IDENTITY(1,1)` | `GENERATED ... AS IDENTITY` |
| Unicode text | `TEXT`, `VARCHAR` | `NVARCHAR` | `VARCHAR2(n CHAR)`, `NVARCHAR2` |
| First 10 rows | `LIMIT 10` | `TOP (10)` or `OFFSET/FETCH` | `FETCH FIRST 10 ROWS ONLY` |
| Join strings | `a \|\| b` | `a + b` or `CONCAT` | `a \|\| b` |
| Current time | `now()` | `SYSUTCDATETIME()` | `SYSTIMESTAMP` |
| Procedures | PL/pgSQL | T-SQL | PL/SQL |
| Node.js driver | `pg` | `mssql` (uses `tedious`) | `oracledb` |

> **Common mistake:** Assuming an empty string and `NULL` are different in Oracle. In Oracle a zero-length `VARCHAR2` **is** `NULL`, so `WHERE middle_name = ''` never matches anything and inserting `''` into a `NOT NULL` column fails. Code ported from PostgreSQL or SQL Server breaks in quiet ways. Test with `IS NULL`, and decide on purpose how your app stores "no value".

> **Difference:** **SQL Server vs Oracle.** SQL Server fits companies built on Microsoft: Windows, Active Directory, .NET, Power BI and Azure. Its tools (SQL Server Management Studio) are friendly and its editions range from free (Express, Developer) to Enterprise. Oracle is common in banking, telecoms and government systems that have run for decades, with heavy use of PL/SQL inside the database and strict, expensive licensing. For a job interview, show that you know standard SQL, transactions, indexes and query plans, and that you can learn the dialect.

> **In one line:** SQL Server and Oracle are the big commercial relational databases; your PostgreSQL knowledge carries over, and the differences are mostly dialect, tooling and licensing.

## 37.12 Polyglot persistence and a decision guide

**Polyglot persistence** means using several kinds of database in one system, each for the job it does best. The term became popular in the early 2010s together with microservices. It is powerful, and it is also the easiest way to build a system nobody can operate. Each extra store needs backups, monitoring, upgrades, security, access control, a sync pipeline and someone who understands it at 3 a.m.

Start with PostgreSQL, and add a store only when a measured need appears:

```text
 What is the main question?
 │
 ├─ Records, money, users, orders ─────────────► PostgreSQL (or MySQL)
 │
 ├─ Typed search with typos and facets
 │     under ~1M items, simple needs ──────────► PostgreSQL FTS + pg_trgm
 │     large catalogue, rich relevance ────────► Elasticsearch / OpenSearch
 │                                               (or Meilisearch, Typesense)
 ├─ Dashboards over huge event tables
 │     files, notebooks, one user ─────────────► DuckDB
 │     always-on, many users, streams ─────────► ClickHouse (or a warehouse)
 │
 ├─ Connections of unknown depth ──────────────► Neo4j (or Apache AGE)
 │
 ├─ Metrics or GPS every few seconds
 │     belongs to a PostgreSQL app ────────────► TimescaleDB
 │     infrastructure or sensor metrics ───────► InfluxDB or Prometheus
 │
 ├─ Survive a zone or region failure,
 │  writes beyond one server ──────────────────► CockroachDB, YugabyteDB,
 │                                               Spanner
 ├─ Similar meaning (RAG) ─────────────────────► pgvector, then Qdrant etc.
 │
 ├─ Cache, sessions, rate limits, leaderboards ► Redis or Valkey (Ch. 36)
 │
 └─ Move changes between all of the above ─────► outbox or CDC + Kafka
```

Questions to ask before adding any store:

1. Which exact query is too slow or impossible today, and what are the measured numbers?
2. Can an index, a materialised view, a read replica or a PostgreSQL extension fix it?
3. How will data get into the new store, and how will you rebuild it from scratch?
4. How stale may its data be: milliseconds, seconds, a day?
5. Who will run it, and does a managed service exist at an acceptable price?

> **Tip:** Write the answers down as an architecture decision record (Chapter 10). Six months later, when someone asks why the project runs ClickHouse, the record tells them which dashboard needed it and what the alternatives were.

> **In one line:** Polyglot persistence uses the right store for each question, but every store you add is a system to run, so add them one measured need at a time.

## 37.13 Putting it all together: data for an online store

Here is how an online store like **Daraz** could combine the ideas of this chapter. Only PostgreSQL is written to by the API. Everything else is fed from it.

```text
  Flutter app / Next.js site
            │  HTTPS
            ▼
      NestJS API ───── reads/writes ─────► PostgreSQL (source of truth)
            │                              products, orders, payments,
            │ search, recommendations      users + outbox table
            │                                       │
            │                                Debezium or relay
            │                                       ▼
            │                              Kafka topics: products, orders
            │              ┌────────────────────────┼─────────────────┐
            │              ▼                        ▼                 ▼
            ├────► Elasticsearch            ClickHouse           Neo4j
            │      product search,          seller and ops       "bought
            │      facets                   dashboards           together"
            └──────────────────────────────────────────────────────────┘
```

1. A seller edits a product. NestJS updates `products` and inserts an outbox row in one transaction (section 37.10).
2. A relay or Debezium publishes the change to the `products` topic, keyed by product id.
3. Three consumer groups read independently. The **search indexer** updates Elasticsearch. The **analytics loader** batches order events into ClickHouse every few seconds. The **graph updater** adds `BOUGHT` relationships to Neo4j when an order is delivered.
4. The search page queries Elasticsearch for ids, scores and facets, then loads live price and stock for those ids from PostgreSQL.
5. If any derived store is lost or its mapping changes, a rebuild job reads PostgreSQL and fills a new copy, while Kafka's retention lets consumers replay recent changes.

The search indexer is short because each piece has one job. It uses the official Python clients:

```python
# search_indexer.py   pip install confluent-kafka elasticsearch
import json
from confluent_kafka import Consumer
from elasticsearch import Elasticsearch

es = Elasticsearch("http://localhost:9200")
consumer = Consumer({
    "bootstrap.servers": "localhost:9092",
    "group.id": "search-indexer",
    "auto.offset.reset": "earliest",
    "enable.auto.commit": False,
})
consumer.subscribe(["products"])

FIELDS = ("id", "name", "description", "brand", "category",
          "price", "in_stock", "rating", "sold_count", "created_at")

try:
    while True:
        msg = consumer.poll(1.0)
        if msg is None or msg.error():
            continue
        event = json.loads(msg.value())
        product_id = event["product"]["id"]
        if event["type"] == "product.deleted":
            # Deleting a document that is already gone is fine: ignore 404.
            es.options(ignore_status=404).delete(index="products", id=product_id)
        else:
            doc = {k: event["product"][k] for k in FIELDS}
            # Indexing by id is idempotent: replaying the event gives the same result.
            es.index(index="products", id=product_id, document=doc)
        consumer.commit(message=msg)
finally:
    consumer.close()
```

Five properties make this design safe. Money and stock are only ever decided in PostgreSQL, the one source of truth. The API never does dual writes: its only job is one database transaction. Consumers are idempotent, so replaying events cannot create duplicates. Every derived store has a rebuild script and an alias or table swap. And the staleness is known: search may be a few seconds behind, dashboards a few seconds more, and the product team has agreed to that.

A small store would start with PostgreSQL alone, using full-text search, a materialised view for the dashboard and a SQL query for "bought together". This architecture is where it ends up after years of growth, one measured step at a time.

## Chapter summary

- Choose a database by the main question it must answer. Keep one source of truth and treat other stores as rebuildable copies.
- **Elasticsearch** and **OpenSearch** build an inverted index of analysed terms. Mappings choose `text` or `keyword`, the Query DSL combines `must`, `filter` and `should`, BM25 scores results, and aggregations produce facets. Sync the index with an outbox or CDC, reindex behind an alias, and avoid deep `from`/`size` paging.
- **Column stores** read only the columns a query needs and compress them well. **ClickHouse** uses MergeTree tables sorted by an `ORDER BY` key, wants batched inserts, and uses materialised views for fast dashboards.
- **DuckDB** is an in-process column store for SQL over CSV, Parquet and other databases, ideal for scripts and notebooks.
- **Neo4j** stores relationships directly. **Cypher** matches patterns with arrows and handles recommendations and fraud rings. Always bound variable-length paths.
- **TimescaleDB** turns a PostgreSQL table into a hypertable of time chunks, with `time_bucket`, continuous aggregates, columnstore compression and retention. **InfluxDB** is a purpose-built alternative with tags, fields and line protocol.
- **CockroachDB** splits data into ranges replicated with Raft, survives node or region loss, runs SERIALIZABLE by default and needs client retries on `40001`.
- **Neon** offers serverless PostgreSQL with branches. **Supabase** offers PostgreSQL plus auth, storage and RLS-based APIs.
- Choose a vector store by where your data lives and its size: pgvector first, dedicated systems at scale.
- **Kafka** is a partitioned, replayable log. Combine it with the outbox pattern and idempotent consumers to avoid dual writes.
- **SQL Server** and **Oracle** share PostgreSQL's core ideas, with different dialects, tools and licences. Polyglot persistence is powerful but costly: add each store only for a measured need.

## Key terms

| Term | Simple meaning |
|---|---|
| Source of truth | The database that holds the official data; other stores copy from it |
| Inverted index | A map from each word to the documents that contain it |
| Analyser | The steps that turn text into searchable terms: tokenise, lowercase, stem |
| Mapping | The schema of an Elasticsearch index: field types and analysers |
| `text` / `keyword` | Analysed full-text field / exact value for filters, sorting and facets |
| Query DSL | Elasticsearch's JSON query language |
| BM25 | The standard relevance formula used by Lucene-based engines |
| Column store | A database that stores each column together, for fast scans |
| MergeTree | ClickHouse's main table engine: sorted parts merged in the background |
| Parquet | A compressed, columnar file format for analytical data |
| Property graph | Nodes and relationships, both with labels or types and properties |
| Cypher | Neo4j's query language that draws patterns with brackets and arrows |
| Hypertable | A TimescaleDB table split automatically into time-based chunks |
| `time_bucket` | A TimescaleDB function that groups timestamps into fixed intervals |
| Continuous aggregate | A TimescaleDB materialised view refreshed only where data changed |
| Retention policy | A rule that drops data older than a set age |
| Downsampling | Replacing detailed data with coarser summaries |
| Cardinality | The number of distinct values, or distinct series in a time-series database |
| Distributed SQL | A SQL database that shards and replicates data across many nodes itself |
| Raft | A consensus protocol where a write commits once a majority store it |
| Branch (Neon) | A fast copy-on-write copy of a database at a point in time |
| Topic / partition / offset | A Kafka log / one ordered slice of it / an event's position |
| Consumer group | Consumers sharing a topic's partitions, with their own offsets |
| Outbox pattern | Writing events into a table in the same transaction as the data |
| CDC | Change data capture: reading row changes from the database log |
| Idempotent | Safe to apply more than once with the same result |
| Polyglot persistence | Using several kinds of database in one system |

## Exercises

1. Start Elasticsearch in Docker and run the `_analyze` API with the `standard`, `english` and `simple` analysers on three sentences, one of them in Roman Urdu. Write down how the tokens differ.
2. Create the `products` index from section 37.2 with `"dynamic": "strict"`, bulk-load 50 products of your own, and try to index a document with an extra field. Record the error.
3. Write a search for "cotton kurta" that filters to in-stock items under Rs 3,000, boosts items rated 4.5 or more, and returns brand facets. Use `"explain": true` on one hit and explain its score in your own words.
4. Create the ClickHouse `orders` table, generate one million fake orders with a script, insert them in batches of 10,000, and time the 30-day dashboard query. Then try inserting 1,000 rows one by one and watch `system.parts`.
5. Add the `daily_city_revenue` materialised view, backfill it from existing data, and compare the speed of the dashboard query against the raw table.
6. Run both DuckDB scripts from section 37.4. Then add a query that finds the busiest hour of the day per city, and export the result to Parquet.
7. Load the customers and products from section 37.5 into Neo4j, add ten more of each, and run the recommendation query from Node.js with `neo4j-driver`.
8. Model a small fraud graph with 20 accounts, 8 phones and 5 devices. Write Cypher that lists every account within two steps of a flagged account, then use `PROFILE` to see how many rows each step produces.
9. Create the `gps_points` hypertable, insert a day of fake points for 50 devices, and write queries for 5-minute average speed and the latest position per device. Add the continuous aggregate and both retention policies.
10. Start a three-node CockroachDB cluster, create the `accounts` and `transfers` tables, run the Node.js transfer code, stop one node and show that transfers still succeed.
11. Build the outbox table and a relay that publishes to Kafka, plus the search indexer from section 37.13. Kill the indexer midway, restart it and prove that no product was missed or duplicated.
12. Write a one-page architecture decision record for a food delivery app that says which stores from this chapter it would use in its first year and in its third year, and why.

## Interview questions

> **Interview:** How does an inverted index work, and why is a search engine faster than `LIKE '%term%'`?

An inverted index maps each analysed term to a sorted, compressed list of the documents that contain it. At query time the engine analyses the query in the same way, looks up each term's posting list, merges the lists and scores only the documents that appear in them, so the work depends on how many documents match rather than on the total number of documents. `LIKE '%term%'` cannot use a normal B-tree index because the pattern starts with a wildcard, so the database must read every row and test every string, and it has no idea of words, stemming or relevance. A search engine also ranks results with BM25 and can add typo tolerance, synonyms and facets on top.

> **Interview:** How would you keep a search index in sync with PostgreSQL?

I would treat PostgreSQL as the source of truth and the index as derived data. The API writes the business row and an outbox event in one transaction, and a relay or a change data capture tool such as Debezium publishes the event to a queue or Kafka. An indexer consumes the events and indexes documents by their id, which is idempotent, so retries and replays are safe. I would avoid dual writes from the API, because a crash between the two writes leaves them inconsistent. I would also keep a full rebuild job that fills a new index from PostgreSQL and swaps an alias, for mapping changes and for recovering from sync bugs, and I would load live price and stock from PostgreSQL for the results shown.

> **Interview:** Why are columnar databases faster for analytics, and what do they give up?

A column store keeps each column's values together, so a query that touches three columns reads only those three, and similar values in one column compress very well. Execution works on blocks of values from one column at a time, which suits CPU caches and SIMD instructions. Together this makes scans and aggregations over hundreds of millions of rows fast. The cost is on writes: inserting a single row touches every column file and updating a row in place is expensive. ClickHouse therefore wants large batched inserts and treats updates as rare background mutations, so it complements an OLTP database rather than replacing it.

> **Interview:** When would you choose a graph database over PostgreSQL?

I would choose a graph database when the main queries are traversals of unknown or large depth, such as finding accounts connected to a fraudster through shared devices up to several hops, shortest paths, or recommendations based on the neighbourhood of a customer. Graph databases store relationships as direct links, so the cost depends on the part of the graph visited, and Cypher expresses those patterns clearly. If the relationships are shallow and fixed, such as a category tree or one or two joins, PostgreSQL with joins or a recursive CTE is enough and avoids another system. Even with a graph database, I would keep the authoritative data in the relational store and feed the graph from it.

> **Interview:** How would you store GPS points from 10,000 devices every 5 seconds?

That is about 2,000 inserts per second and more than 170 million rows a day, so I would batch points in the API for about a second and insert them with multi-row inserts. If the app already uses PostgreSQL, I would use a TimescaleDB hypertable partitioned by time into daily chunks, with an index on device and time descending. I would add a continuous aggregate for hourly or five-minute summaries, convert chunks older than a week to the compressed columnstore, and set a retention policy that drops raw points after a period agreed with the business and privacy rules while keeping the summaries longer. Latest positions for the live map could also be kept in Redis for very fast reads.

> **Interview:** How does CockroachDB stay consistent when a node fails, and what does that cost?

CockroachDB splits data into ranges and keeps several copies of each range, three by default, coordinated by the Raft protocol. A write commits only when a majority of copies have stored it, so losing a minority of nodes loses no committed data, and a new leader is elected automatically. The leaseholder of each range serves consistent reads. The cost is latency, because every write waits for at least one network round trip to another node, which becomes large across regions, and conflicts under the default serializable isolation abort transactions with error 40001, so clients must retry idempotent transaction code. Sequential primary keys also create hotspots, so I would use UUIDs or well-spread keys.

> **Interview:** What is the outbox pattern and what problem does it solve?

The outbox pattern solves the dual write problem, where an application writes to its database and then publishes an event, and a crash between the two leaves the systems inconsistent. Instead, the application writes the business change and an event row into an outbox table in the same database transaction, so either both exist or neither does. A separate relay, or a CDC tool reading the database log, publishes the outbox rows to Kafka or another broker and marks them as sent. Delivery is at least once, so consumers must be idempotent, for example by indexing by id or recording processed event ids.

> **Interview:** A startup asks you which databases it needs. How do you answer?

I start with the questions the product must answer and the measured or expected sizes, not with a list of technologies. For most startups the answer is one managed PostgreSQL database, using its indexes, full-text search, JSONB, pgvector and materialised views, plus Redis if there is caching or rate limiting. I add a specialised store only when a specific query is too slow or impossible after reasonable tuning, and for each one I plan how data gets in, how stale it may be, how to rebuild it and who will operate it, preferring a managed service. I would write each decision down so the team knows why each system exists.
