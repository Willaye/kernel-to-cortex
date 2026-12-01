# Chapter 53: Revision Notes: SQL

These notes are a fast review of SQL for interviews, exams and the night before you write a tricky report. They do not teach from zero. Each section gives the key rules as short bullets, one small query, one box to remember and a pointer to the full explanation. Chapter 28 (SQL in Depth, with PostgreSQL) is the main source, Chapter 27 (Database Fundamentals and Design) covers keys and normalisation, and Chapter 29 (PostgreSQL in Production) covers indexes, `EXPLAIN`, transactions and locking. Chapter 54 (Revision Notes: Databases) reviews the database side.

Every example uses the BloodBridge practice database from section 28.4: the tables `users`, `donors`, `blood_requests`, `donations` and `notifications`. Run `SET search_path TO bloodbridge;` in `psql` first, and type the queries yourself. The dialect is PostgreSQL. Where MySQL differs in a way interviewers ask about, the notes say so.

**What you will revise in this chapter**

- How SQL thinks: declarative queries and the logical order of a `SELECT`
- DDL, data types, constraints, and safe `INSERT`, `UPDATE`, `DELETE` and upserts
- Filtering, `NULL` and three-valued logic, sorting and pagination
- Aggregates, joins, subqueries, `EXISTS`, `LATERAL`, CTEs, window functions, set operations and `CASE`
- Dates, time zones, strings, `jsonb`, views, indexes, `EXPLAIN`, transactions and SQL injection
- The classic interview query patterns, with answers

> **Analogy:** Chapter 28 compared SQL to a request slip you hand to a librarian. You write *what* you want and the librarian decides *how* to fetch it. Keep that picture while revising: most SQL mistakes come from forgetting that you describe the result, and the librarian works through your slip in a fixed order that is not the order you wrote it in.

## 53.1 How SQL thinks

- SQL is **declarative**: you describe the rows you want, and the **query planner** chooses the steps (which index, which join method).
- A query works on **sets of rows**, not one row at a time. Think "all donors in Lahore", not "loop over donors".
- Statements fall into groups: **DDL** changes structure (`CREATE`, `ALTER`, `DROP`), **DML** changes rows (`INSERT`, `UPDATE`, `DELETE`), **DQL** reads (`SELECT`), **DCL** controls access (`GRANT`, `REVOKE`) and **TCL** controls transactions (`BEGIN`, `COMMIT`, `ROLLBACK`).
- Every statement ends with `;`. Keywords are case-insensitive. Unquoted names are folded to lower case in PostgreSQL.
- Single quotes `'...'` are string values. Double quotes `"..."` are names (identifiers).

```sql
SELECT full_name, city
FROM users
WHERE city = 'Lahore'      -- single quotes: a value
ORDER BY full_name;
```

> **Common mistake:** Writing `WHERE city = "Lahore"` in PostgreSQL. Double quotes mean a column name, so you get `column "Lahore" does not exist`. MySQL accepts double-quoted strings by default, which is why developers who move from MySQL hit this. Use single quotes for values everywhere.

Full detail: Chapter 28, section 28.1.

> **From the past:** In 1979 a small company called Relational Software, Inc., founded by Larry Ellison, Bob Miner and Ed Oates, released **Oracle Version 2**, one of the first commercial databases that used SQL. There was never a Version 1. The founders reportedly chose the name because customers trust a second version more than a first. The product later gave the company its name, Oracle. The lesson for you: SQL won partly because vendors shipped it early and it became the shared language every relational database speaks.

## 53.2 DDL and data types

- `CREATE TABLE` defines columns, types and constraints. `ALTER TABLE` changes them. `DROP TABLE` removes the table and its data.
- Use `bigint GENERATED ALWAYS AS IDENTITY` for auto-numbered keys. It is the standard form of the older `serial`.
- Prefer `text` for strings, `numeric(p,s)` for money, `timestamptz` for moments, `date` for calendar days, `boolean` and `jsonb`.
- On a live database, every `ALTER` is a **migration**: test it, run it in a transaction and know how to undo it.

```sql
CREATE TABLE pharmacies (
  id         bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  name       text          NOT NULL,
  rating     numeric(2,1)  CHECK (rating BETWEEN 0 AND 5),
  created_at timestamptz   NOT NULL DEFAULT now()
);

ALTER TABLE pharmacies ADD COLUMN phone text;          -- new nullable column
DROP TABLE IF EXISTS pharmacies;                       -- gone, with its data
```

| Need | PostgreSQL type | Avoid |
|---|---|---|
| Auto ID | `bigint GENERATED ALWAYS AS IDENTITY` | `int` for big tables |
| Money | `numeric(12,2)` or integer paisa | `real`, `double precision` |
| A moment in time | `timestamptz` | `timestamp` without zone |
| A calendar day | `date` | `text` |
| Short or long string | `text` | `varchar(255)` by habit |
| Flexible extra fields | `jsonb` | `json` (slower to query) |

> **Remember:** `DELETE` removes rows one by one and can have a `WHERE`. `TRUNCATE` empties the whole table at once. `DROP` removes the table itself. Only the first one is selective.

Full detail: Chapter 28, section 28.5, and Chapter 27, section 27.10.

## 53.3 Keys and constraints

- A **primary key** uniquely identifies a row and cannot be `NULL`. A **foreign key** (`REFERENCES`) points to a key in another table.
- `NOT NULL`, `UNIQUE`, `CHECK` and `DEFAULT` let the database refuse bad data, whatever app sends it.
- Foreign key actions decide what happens when the parent row is deleted: `ON DELETE CASCADE` deletes children, `SET NULL` clears the link, the default (`NO ACTION`) refuses.
- A `UNIQUE` column still allows many `NULL`s, because `NULL` is not equal to `NULL`. PostgreSQL 15 added `UNIQUE NULLS NOT DISTINCT` to change this.
- PostgreSQL does not create an index on a foreign key column for you. Add one if you join or delete on it.

```sql
ALTER TABLE donors ADD CONSTRAINT donors_lat_ok CHECK (latitude BETWEEN -90 AND 90);
ALTER TABLE users  ADD CONSTRAINT users_phone_key UNIQUE (phone);  -- NULLs still allowed
CREATE INDEX donations_request_id_idx ON donations (request_id);   -- index the FK yourself
```

> **Difference:** **Primary key vs unique constraint.** Both reject duplicates. A table has one primary key, it is never `NULL`, and other tables point to it. A table can have many unique constraints, and their columns may be `NULL` unless you add `NOT NULL`. Use the primary key for identity and unique constraints for business rules such as "one account per email".

> **Common mistake:** Checking a rule only in the NestJS service ("is this email taken?") and not in the database. Two requests can pass the check at the same moment and both insert. A `UNIQUE` constraint closes that race, and your code then turns the error (code `23505`) into a friendly message.

Full detail: Chapter 29, section 29.8, and Chapter 27, sections 27.5 and 27.11.

## 53.4 INSERT, RETURNING and upserts

- `INSERT INTO t (cols) VALUES (...), (...)` adds one or many rows. Always list the columns.
- `RETURNING` gives back the inserted rows, so you get the new `id` without a second query.
- `INSERT ... ON CONFLICT (key) DO NOTHING` skips duplicates. `DO UPDATE SET col = EXCLUDED.col` turns the insert into an **upsert**. `EXCLUDED` is the row you tried to insert.
- `ON CONFLICT` needs a unique index or constraint on the conflict columns.

```sql
CREATE TABLE IF NOT EXISTS push_tokens (
  user_id    bigint PRIMARY KEY REFERENCES users (id),
  token      text        NOT NULL,
  updated_at timestamptz NOT NULL DEFAULT now()
);

INSERT INTO push_tokens (user_id, token)
VALUES (2, 'fcm-abc123')
ON CONFLICT (user_id)
DO UPDATE SET token = EXCLUDED.token, updated_at = now()
RETURNING user_id, token, updated_at;
```

> **Remember:** "Check, then insert" in two statements is a race. `ON CONFLICT` does the check and the write as one atomic step, so it stays correct when two requests arrive together.

Full detail: Chapter 28, section 28.6.

> **Real-world example:** A food delivery app like foodpanda could keep one row per rider in a `rider_locations` table. Each GPS ping runs `INSERT ... ON CONFLICT (rider_id) DO UPDATE SET lat = EXCLUDED.lat, lng = EXCLUDED.lng, seen_at = now()`. The table stays small (one row per rider), and the app never has to ask "does this rider already have a row?".

## 53.5 UPDATE, DELETE and transactions

- `UPDATE t SET col = value WHERE ...` and `DELETE FROM t WHERE ...` change every row the `WHERE` matches. With no `WHERE`, they change every row.
- PostgreSQL lets you use other tables: `UPDATE ... FROM other` and `DELETE ... USING other`.
- Wrap risky changes in `BEGIN; ... COMMIT;`. If the row count looks wrong, `ROLLBACK;` undoes everything.
- A **transaction** is all or nothing (the A in **ACID**: atomicity, consistency, isolation, durability).

```sql
BEGIN;

-- Mark donors unavailable if they donated in the last 90 days
UPDATE donors
SET is_available = false
WHERE last_donated_at > current_date - 90
RETURNING id, last_donated_at;
ROLLBACK;   -- or COMMIT; once the row count looks right
```

> **Common mistake:** Running an `UPDATE` or `DELETE` by hand on production and forgetting the `WHERE`, or selecting only half the line in a GUI tool. Build the habit: write the `WHERE` first, run it as a `SELECT count(*)` to see how many rows match, then run the change inside `BEGIN` and check the reported row count before `COMMIT`.

Full detail: Chapter 28, section 28.6, and Chapter 27, section 27.12.

> **Real-world example:** A payments app like JazzCash or Easypaisa moves money in one transaction: subtract from one wallet, add to the other, insert a ledger row. If the second update fails, the whole transaction rolls back and no money disappears. Without the transaction, a crash between the two updates would leave the books unbalanced.

## 53.6 SELECT and filtering

- `WHERE` keeps rows for which the condition is true. Combine conditions with `AND`, `OR` and `NOT`, and use brackets when you mix them.
- Useful operators: `=`, `<>`, `<`, `>=`, `BETWEEN a AND b` (inclusive), `IN (...)`, `LIKE` (case-sensitive), `ILIKE` (PostgreSQL, case-insensitive).
- `SELECT DISTINCT` removes duplicate rows. PostgreSQL's `DISTINCT ON (col)` keeps the first row per value, chosen by `ORDER BY`.

```sql
SELECT full_name, city, role
FROM users
WHERE (city = 'Lahore' OR city = 'Karachi')   -- brackets matter with OR
  AND role = 'donor'
  AND email ILIKE '%@example.com'
  AND deleted_at IS NULL;
```

> **Common mistake:** Writing `WHERE city = 'Lahore' OR city = 'Karachi' AND role = 'donor'`. `AND` binds tighter than `OR`, so this means "Lahore users of any role, plus Karachi donors". Add brackets or use `city IN ('Lahore', 'Karachi')`.

Full detail: Chapter 28, section 28.7.

## 53.7 NULL and three-valued logic

- `NULL` means "missing or unknown". It is not zero and not an empty string.
- Any comparison with `NULL` gives **unknown**, not true or false. `WHERE` keeps only true rows, so unknown rows vanish.
- Test with `IS NULL` and `IS NOT NULL`. Never `= NULL`.
- `COALESCE(a, b, c)` returns the first non-null value. `NULLIF(a, b)` returns `NULL` when `a = b` (handy to avoid division by zero).
- Aggregates skip `NULL`s: `count(col)` counts non-null values, `count(*)` counts rows.

```sql
SELECT full_name,
       COALESCE(phone, 'no phone') AS phone,
       phone IS NULL               AS missing_phone
FROM users;

SELECT count(*)     AS all_users,     -- 8
       count(phone) AS with_phone     -- 6: NULLs are skipped
FROM users;
```

| Expression | Result |
|---|---|
| `NULL = NULL` | `NULL` (unknown) |
| `NULL IS NULL` | `true` |
| `NULL IS DISTINCT FROM NULL` | `false` |
| `NULL IN (1, 2)` | `NULL` |

> **Remember:** `NOT IN (subquery)` returns no rows at all if the subquery returns even one `NULL`. Use `NOT EXISTS` instead. This is one of the most asked SQL interview traps.

Full detail: Chapter 28, section 28.7.

> **From the past:** In October 2007 the web comic **xkcd** published strip 327, "Exploits of a Mom". A school calls a mother because its student records were deleted. Her son is named `Robert'); DROP TABLE Students;--`, and the school's software pasted his name straight into SQL. "Little Bobby Tables" became the standard joke for SQL injection, and many developers learned the idea from that single comic. The lesson: never build SQL text by joining strings with user input (section 53.20).

## 53.8 Sorting and pagination

- Without `ORDER BY`, row order is **undefined**. It can change between runs, after an update or after a `VACUUM`.
- `ORDER BY col DESC NULLS LAST` controls where `NULL`s go. In PostgreSQL, `NULL`s sort last in ascending order and first in descending order by default.
- `LIMIT n OFFSET m` is simple but slow for deep pages, because the database still reads and throws away `m` rows. Rows also shift when new data arrives.
- **Keyset pagination** ("give me rows after this one") stays fast at any depth.

```sql
-- Page 1 is the same query without the WHERE. Next pages: pass the last row's (created_at, id) as parameters
SELECT id, hospital, created_at
FROM blood_requests
WHERE (created_at, id) < ($1, $2)          -- row comparison
ORDER BY created_at DESC, id DESC
LIMIT 20;
```

> **Difference:** **OFFSET vs keyset pagination.** `OFFSET` jumps to page *n* directly but gets slower as *n* grows and can show a row twice when new rows arrive. Keyset pagination cannot jump to page 500, but every page costs the same, and an index on `(created_at, id)` serves it. Use `OFFSET` for small admin tables and keyset for feeds and infinite scroll.

> **Remember:** Always end the sort with a unique column, such as `ORDER BY created_at DESC, id DESC`. Without it, rows with equal timestamps can jump between pages.

Full detail: Chapter 28, section 28.7.

## 53.9 Aggregates, GROUP BY and HAVING

- Aggregate functions turn many rows into one value: `count`, `sum`, `avg`, `min`, `max`, `string_agg`, `array_agg`, `jsonb_agg`.
- `GROUP BY` makes one output row per group. Every selected column must be either grouped or inside an aggregate.
- `WHERE` filters **rows before** grouping. `HAVING` filters **groups after** grouping, so only `HAVING` can use aggregates.
- `count(*) FILTER (WHERE ...)` counts only matching rows inside one query, which replaces many separate queries.

```sql
SELECT city,
       count(*)                                  AS users,
       count(*) FILTER (WHERE role = 'donor')    AS donors,
       string_agg(full_name, ', ' ORDER BY full_name) AS names
FROM users
WHERE deleted_at IS NULL          -- rows first
GROUP BY city
HAVING count(*) > 1               -- then groups
ORDER BY users DESC;
```

> **Difference:** **WHERE vs HAVING.** `WHERE` runs before `GROUP BY` and sees single rows, so `WHERE count(*) > 1` is an error. `HAVING` runs after grouping and sees groups, so it can test aggregates. Put plain row conditions in `WHERE`: it throws rows away earlier, so it is also faster.

> **Common mistake:** Selecting a column that is neither grouped nor aggregated, for example `SELECT city, full_name, count(*) FROM users GROUP BY city`. PostgreSQL refuses: `column "users.full_name" must appear in the GROUP BY clause or be used in an aggregate function`. Old MySQL versions returned a random name from the group instead, which hid bugs. Group by it, aggregate it (`string_agg`, `min`), or use a window function.

Full detail: Chapter 28, section 28.8.

## 53.10 Joins

- A **join** combines rows from two tables on a condition, written in `ON`.
- `INNER JOIN` (or plain `JOIN`) keeps only rows that match on both sides.
- `LEFT JOIN` keeps every row of the left table and fills missing right columns with `NULL`. `RIGHT JOIN` is the mirror image.
- A **self join** joins a table to itself, using two aliases (for example a user and the user who referred them).
- An **anti-join** finds rows with no match: `LEFT JOIN ... WHERE right.id IS NULL`, or `NOT EXISTS`.

```sql
-- Every user, with donor details if they have them
SELECT u.full_name, d.blood_group, d.last_donated_at
FROM users u
LEFT JOIN donors d ON d.user_id = u.id
ORDER BY u.full_name;

-- Anti-join: donors who have never donated
SELECT d.id, d.blood_group
FROM donors d
LEFT JOIN donations dn ON dn.donor_id = d.id
WHERE dn.id IS NULL;
```

| Join | Keeps | Typical use |
|---|---|---|
| `INNER JOIN` | Matches only | Orders with their customer |
| `LEFT JOIN` | All left rows | Users with optional profile |
| `RIGHT JOIN` | All right rows | Rare; rewrite as `LEFT JOIN` |
| `FULL JOIN` | All rows, both sides | Comparing two lists |
| `CROSS JOIN` | Every pair | Calendar of days × cities |
| Self join | Table with itself | Referrals, manager of employee |

> **Common mistake:** Adding a condition on the right table in `WHERE` after a `LEFT JOIN`, such as `LEFT JOIN donors d ON d.user_id = u.id WHERE d.blood_group = 'O+'`. The `WHERE` removes the `NULL` rows, so the left join silently becomes an inner join. Put such conditions in `ON` when you still want every left row.

Full detail: Chapter 28, section 28.9.

> **In one line:** Inner keeps matches, left keeps all left rows, full keeps everything, and right-table filters in a left join belong in `ON`.

## 53.11 Subqueries, EXISTS and LATERAL

- A **subquery** is a query inside another. It can return one value (scalar), a list (`IN`), or a whole table (in `FROM`, called a derived table).
- `EXISTS (subquery)` is true if the subquery returns any row. It stops at the first match. `SELECT 1` inside is the usual style.
- `NOT EXISTS` is the safe "has none" test. `NOT IN` breaks when the list contains `NULL` (section 53.7).
- `LATERAL` lets a subquery in `FROM` use columns from tables to its left, which gives "top N per row".

```sql
-- Latest 2 donations per donor
SELECT d.id, last2.donated_at
FROM donors d
LEFT JOIN LATERAL (
  SELECT dn.donated_at
  FROM donations dn
  WHERE dn.donor_id = d.id            -- uses d from the left
  ORDER BY dn.donated_at DESC
  LIMIT 2
) AS last2 ON true;
```

> **Remember:** `IN (subquery)` compares a value with a list. `EXISTS` asks whether any matching row exists. The PostgreSQL planner usually runs `IN` and `EXISTS` the same way, so choose by readability. The negative forms differ in results: `NOT IN` returns nothing when the list has a `NULL`, `NOT EXISTS` does not have that problem.

Full detail: Chapter 28, section 28.10.

## 53.12 CTEs and recursive queries

- A **common table expression** (CTE) names a step: `WITH step AS (SELECT ...) SELECT ... FROM step`.
- Since PostgreSQL 12 the planner can inline a simple CTE like a subquery. Add `MATERIALIZED` to force it to run once and store the result.
- `WITH RECURSIVE` has an **anchor** query, `UNION ALL`, and a **recursive step** that joins back to the CTE. It stops when the step returns no rows.

```sql
-- Referral chain: everyone invited, directly or not, by user 1
WITH RECURSIVE chain AS (
  SELECT id, full_name, referred_by, 1 AS depth
  FROM users
  WHERE referred_by = 1                          -- anchor
  UNION ALL
  SELECT u.id, u.full_name, u.referred_by, c.depth + 1
  FROM users u
  JOIN chain c ON u.referred_by = c.id           -- step
  WHERE c.depth < 10                             -- safety stop
)
SELECT * FROM chain ORDER BY depth, id;
```

> **Common mistake:** A recursive CTE over data with a cycle (A referred B, B referred A) runs forever. Add a depth limit as above, or keep an array of visited IDs and stop when the new ID is already in it. PostgreSQL 14 also added a `CYCLE` clause that does this for you.

Full detail: Chapter 28, section 28.11.

> **From the past:** At the end of 2008 **Heartland Payment Systems**, a large US card payment processor, found that attackers had been inside its network for months. It disclosed the breach in January 2009. About 130 million card numbers were exposed. The way in was SQL injection on a web form, after which the attackers installed software that captured card data in transit. Albert Gonzalez, who led the group, was sentenced in 2010 to 20 years in prison. One unsafe query on one page opened the whole payment network.

## 53.13 Window functions

- A **window function** computes a value over related rows **without collapsing them**. Each row keeps its identity and gains a new column.
- Syntax: `fn() OVER (PARTITION BY group_cols ORDER BY sort_cols)`. `PARTITION BY` is like `GROUP BY` for the window. `ORDER BY` sets the order inside it.
- Ranking: `ROW_NUMBER` (1, 2, 3, 4), `RANK` (1, 2, 2, 4), `DENSE_RANK` (1, 2, 2, 3), plus `NTILE(n)`.
- Neighbours: `LAG(col)` reads the previous row, `LEAD(col)` the next one. `FIRST_VALUE` and `LAST_VALUE` read the ends of the window.
- Running totals: `sum(x) OVER (ORDER BY t)`. Moving averages use a frame such as `ROWS BETWEEN 6 PRECEDING AND CURRENT ROW`.
- You cannot use a window function in `WHERE`. Compute it in a CTE or subquery, then filter outside.

```sql
-- Days between each donor's donations, and their donation number
SELECT donor_id,
       donated_at,
       ROW_NUMBER() OVER w                               AS nth,
       donated_at - LAG(donated_at) OVER w               AS gap,
       sum(units)   OVER (w ROWS UNBOUNDED PRECEDING)    AS running_units
FROM donations
WINDOW w AS (PARTITION BY donor_id ORDER BY donated_at)
ORDER BY donor_id, donated_at;
```

| Values sorted | `ROW_NUMBER` | `RANK` | `DENSE_RANK` |
|---|---|---|---|
| 90 | 1 | 1 | 1 |
| 85 | 2 | 2 | 2 |
| 85 | 3 | 2 | 2 |
| 70 | 4 | 4 | 3 |

> **Difference:** **GROUP BY vs window function.** `GROUP BY` returns one row per group, so you lose the individual rows. A window function returns every row and adds a group-level value to each. "Average fare per city" is `GROUP BY`. "Each ride with its city's average fare beside it" is a window function.

> **Common mistake:** Using `sum(x) OVER (ORDER BY day)` when two rows share the same `day`. The default frame is `RANGE`, which treats ties as one step, so both tied rows show the same running total. Add a unique tie-breaker (`ORDER BY day, id`) or write `ROWS UNBOUNDED PRECEDING`.

Full detail: Chapter 28, section 28.12.

> **Real-world example:** A ride-hailing app like Careem or Uber could find each driver's best three days with `ROW_NUMBER() OVER (PARTITION BY driver_id ORDER BY earnings DESC)` in a CTE, then `WHERE rn <= 3` outside it. The same pattern with `LAG(ended_at)` finds the idle time between a driver's trips.

> **In one line:** Window functions add group-level values to every row instead of collapsing rows like `GROUP BY` does.

## 53.14 Set operations

- `UNION` stacks two results and removes duplicates. `UNION ALL` keeps duplicates and is faster, because it skips the duplicate check.
- `INTERSECT` keeps rows in both results. `EXCEPT` keeps rows in the first but not the second (MySQL added both in 8.0.31).
- Both sides must have the same number of columns with compatible types. Column names come from the first query.

```sql
-- Cities that have users but no blood requests
SELECT city FROM users
EXCEPT
SELECT city FROM blood_requests;
```

> **Remember:** Use `UNION ALL` unless you need duplicates removed. Plain `UNION` sorts or hashes the whole result to find duplicates, which costs time on large sets.

Full detail: Chapter 28, section 28.13.

## 53.15 CASE and conditional expressions

- `CASE WHEN cond THEN value ... ELSE value END` is an if/else that returns a value. It works in `SELECT`, `WHERE`, `ORDER BY` and inside aggregates.
- Without `ELSE`, unmatched rows get `NULL`.
- Custom sort order: `ORDER BY CASE urgency WHEN 'critical' THEN 1 WHEN 'normal' THEN 2 ELSE 3 END`.

```sql
SELECT hospital,
       urgency,
       CASE
         WHEN status = 'open' AND needed_by < now() THEN 'overdue'
         WHEN status = 'open'                       THEN 'waiting'
         ELSE status
       END AS label
FROM blood_requests
ORDER BY CASE urgency WHEN 'critical' THEN 1 WHEN 'normal' THEN 2 ELSE 3 END;
```

> **Remember:** `CASE` checks its branches in order and stops at the first true one. Put the most specific condition first.

Full detail: Chapter 28, section 28.14.

## 53.16 Dates, times and time zones

- `timestamptz` stores an exact moment (internally in UTC) and shows it in the session's time zone. `timestamp` (without zone) is only a wall-clock reading with no zone attached.
- `date` is a calendar day. `interval` is a length of time, such as `interval '90 days'`.
- `date_trunc('month', ts)` cuts a timestamp down to the start of its month. `extract(dow FROM ts)` pulls out one part.
- `ts AT TIME ZONE 'Asia/Karachi'` converts a moment to Pakistan wall-clock time. Use full zone names, not `+05`.

```sql
-- Donors allowed to donate again (90-day rule)
SELECT id, last_donated_at
FROM donors
WHERE last_donated_at IS NULL
   OR last_donated_at <= current_date - interval '90 days';
```

> **Common mistake:** Filtering a day with `WHERE created_at::date = '2026-11-06'`. It ignores the index on `created_at` and uses the session time zone, so the "day" can be wrong for users in another zone. Write a half-open range instead: `created_at >= '2026-11-06 00:00+05' AND created_at < '2026-11-07 00:00+05'`.

Full detail: Chapter 28, section 28.15.

> **Looking ahead:** PostgreSQL 18, released in September 2025, added a built-in `uuidv7()` function. UUID version 7 starts with a timestamp, so new IDs sort roughly by creation time and fit B-tree indexes better than random UUIDs. Expect more teams to use time-ordered UUIDs as public keys instead of exposing sequential numbers. Learn how ID choice affects index size and insert speed now (Chapter 29, section 29.3).

## 53.17 String functions

- Join strings with `||` or `concat()`. `||` returns `NULL` if any part is `NULL`. `concat()` treats `NULL` as empty.
- Common functions: `lower`, `upper`, `trim`, `length`, `substring`, `replace`, `split_part`, `left`, `right`, `initcap`.
- A leading-wildcard search (`LIKE '%khan%'`) cannot use a normal B-tree index. The `pg_trgm` extension with a GIN index makes it fast.

```sql
SELECT full_name,
       split_part(full_name, ' ', 1)            AS first_name,
       lower(split_part(email, '@', 2))         AS email_domain,
       regexp_replace(phone, '^\+92', '0')      AS local_phone   -- +92300... -> 0300...
FROM users;
```

> **Common mistake:** Building a display label with `full_name || ' (' || phone || ')'`. When `phone` is `NULL`, the whole label becomes `NULL` and the name disappears from the screen. Use `concat()` or `COALESCE(phone, '')`.

Full detail: Chapter 28, section 28.16, and Chapter 29, section 29.14.

## 53.18 JSON and JSONB

- `jsonb` stores JSON in a parsed binary form. It is faster to query than `json` and can be indexed. Key order and duplicate keys are not kept.
- `->` returns JSON. `->>` returns text. `#>>` follows a path: `metadata #>> '{tags,0}'`.
- `@>` means "contains": `metadata @> '{"ward": "ICU"}'`. `?` tests whether a key exists.
- A GIN index (`USING gin (metadata)`) speeds up `@>` and `?`.
- If you filter, join or sort on a field all the time, make it a real column.

```sql
SELECT id,
       metadata ->> 'ward'                 AS ward,         -- text
       (metadata ->> 'patient_age')::int   AS age,          -- cast before maths
       jsonb_array_length(COALESCE(metadata -> 'tags', '[]')) AS tag_count
FROM blood_requests
WHERE metadata @> '{"ward": "ICU"}';
```

> **Difference:** **`->` vs `->>`.** `->` returns a `jsonb` value, so you can keep walking into it (`metadata -> 'tags' -> 0`). `->>` returns plain `text`, which you can compare with strings or cast to numbers. Comparing `metadata -> 'ward' = 'ICU'` fails because the right side is not valid JSON; use `->>` for that.

> **Remember:** `->>` always returns text. Cast it before maths or numeric comparison: `(metadata ->> 'patient_age')::int > 18`. Comparing the raw text compares strings, so `'9' > '18'` is true.

Full detail: Chapter 28, section 28.17.

> **Looking ahead:** PostgreSQL 17 added the SQL standard `JSON_TABLE` function, which turns a JSON document into rows and columns inside a query, and the SQL/JSON query functions `JSON_EXISTS`, `JSON_QUERY` and `JSON_VALUE`. Expect queries written in this standard style to work across more databases over the next few years. Keep using `jsonb` operators in PostgreSQL code today, and learn `JSON_TABLE` for loading API responses into tables.

> **Real-world example:** An online store like Daraz could keep product attributes that differ by category (screen size for phones, fabric for clothes) in a `jsonb` column, with a GIN index for filters such as `attributes @> '{"brand": "Samsung"}'`. Price, stock and category stay as real columns, because every listing page sorts and filters on them.

## 53.19 Views and materialized views

- A **view** is a saved query with a name. It stores no data. Each `SELECT` from it runs the query again, so it is always up to date.
- A **materialized view** stores the result on disk. It is fast to read but stale until you run `REFRESH MATERIALIZED VIEW`.
- `REFRESH MATERIALIZED VIEW CONCURRENTLY` lets readers keep reading during the refresh. It needs a unique index on the view.

```sql
CREATE MATERIALIZED VIEW city_stats AS
SELECT city, count(*) AS requests, sum(units_needed) AS units
FROM blood_requests GROUP BY city;

CREATE UNIQUE INDEX city_stats_city_idx ON city_stats (city);
REFRESH MATERIALIZED VIEW CONCURRENTLY city_stats;   -- e.g. every 10 minutes from a cron job
```

> **Difference:** **View vs materialized view.** A view is a stored query, always fresh, and as slow as the query behind it. A materialized view is a stored result, fast to read, and only as fresh as its last refresh. Use views to simplify and protect. Use materialized views for heavy dashboards that can be a few minutes old.

> **Common mistake:** Running `REFRESH MATERIALIZED VIEW CONCURRENTLY` without a unique index on the view. PostgreSQL refuses with an error. Create the unique index once, right after creating the view.

Full detail: Chapter 28, section 28.18.

## 53.20 SQL injection and parameterised queries

- **SQL injection** happens when user input is pasted into SQL text, so the input can change the query itself.
- The fix is **parameters**: the SQL text has placeholders, and values travel separately. The database never reads the value as code.
- Placeholders: `$1, $2` in node-postgres (`pg`), `%s` in psycopg (passed as a separate tuple), tagged template `` $queryRaw`...${value}` `` in Prisma.
- Parameters can only replace **values**. Table names, column names and `ASC`/`DESC` must come from a **whitelist** in your code.

```typescript
// donors.repository.ts: node-postgres
import { Pool } from 'pg';

const pool = new Pool({ connectionString: process.env.DATABASE_URL });

const SORTABLE = { name: 'u.full_name', city: 'u.city' } as const;  // whitelist

export async function findDonors(city: string, sort: keyof typeof SORTABLE) {
  const orderBy = SORTABLE[sort] ?? SORTABLE.name;                  // never raw input
  const { rows } = await pool.query(
    `SELECT u.full_name, d.blood_group
     FROM donors d JOIN users u ON u.id = d.user_id
     WHERE u.city = $1
     ORDER BY ${orderBy}`,
    [city],                                                          // value sent separately
  );
  return rows;
}
```

In Python with psycopg the same rule holds: `conn.execute("... WHERE city = %s", (city,))`, with the value in a separate tuple and never formatted into the string.

> **Common mistake:** Thinking every Prisma query is safe. In Prisma, `$queryRaw` with a tagged template is safe, but `$queryRawUnsafe` with a string you built yourself is not. Never pass user input to `$queryRawUnsafe` or to `Prisma.raw()`. The word "Unsafe" in the name is a real warning.

Full detail: Chapter 28, section 28.20.

> **From the past:** In June 2011 the hacker group **LulzSec** posted personal data of Sony Pictures website users and said it had got in with a single, basic SQL injection. The group also said the passwords were stored in plain text. The breach came only weeks after the much larger PlayStation Network intrusion, so it hurt Sony's reputation again. Two lessons came together: use parameters, and store passwords only as slow hashes (Chapter 24, NestJS in Production).

> **From the past:** In July 2012 a group posted about 450,000 email addresses and passwords taken from **Yahoo Voices**, a Yahoo content site. The group said it used a union-based SQL injection, which appends `UNION SELECT ...` to a vulnerable query to read other tables. The passwords were stored in plain text. Many people reused those passwords elsewhere, so the damage spread beyond Yahoo. This is why `UNION` appears in so many injection examples.

> **In one line:** Values go in parameters, names come from a whitelist, and SQL text is never built from raw user input.

## 53.21 Logical order of a query

- You **write** `SELECT ... FROM ... WHERE ... GROUP BY ... HAVING ... ORDER BY ... LIMIT`.
- The database **logically runs** it in a different order, shown below. The planner may reorder physical work, but results always behave as if it followed this order.
- This order explains common errors: a `SELECT` alias does not exist yet in `WHERE`, but does exist in `ORDER BY`.

```text
  1. FROM / JOIN     build the rows
  2. WHERE           keep rows
  3. GROUP BY        make groups
  4. HAVING          keep groups
  5. WINDOW          window functions
  6. SELECT          compute columns and aliases
  7. DISTINCT        remove duplicates
  8. ORDER BY        sort (aliases allowed here)
  9. LIMIT / OFFSET  cut the result
```

```sql
-- Fails: column "age" does not exist, because WHERE runs before SELECT
-- SELECT (metadata ->> 'patient_age')::int AS age FROM blood_requests WHERE age > 18;
SELECT id, (metadata ->> 'patient_age')::int AS age
FROM blood_requests
WHERE (metadata ->> 'patient_age')::int > 18   -- repeat the expression
ORDER BY age;                                  -- aliases are fine in ORDER BY
```

> **Remember:** FROM, WHERE, GROUP BY, HAVING, window, SELECT, DISTINCT, ORDER BY, LIMIT. Say it until you can recite it. It answers half of all "why does this query fail?" questions.

Full detail: Chapter 28, section 28.19.

> **In one line:** SQL runs FROM first and SELECT late, so aliases and window functions only exist after the stages that create them.

## 53.22 Indexes and EXPLAIN

- An **index** is a separate sorted structure that lets the database find rows without reading the whole table. The default type is a **B-tree**.
- Indexes speed up reads (`WHERE`, `JOIN`, `ORDER BY`) and slow down writes, because every insert and update must change the index too.
- A **composite index** on `(a, b)` helps queries on `a` or on `a` and `b`, but not on `b` alone (the **leftmost prefix** rule).
- Wrapping a column in a function (`lower(email)`, `created_at::date`) stops a plain index being used. Use an expression index or rewrite the condition.
- `EXPLAIN` shows the plan. `EXPLAIN ANALYZE` runs the query and shows real times and row counts. Look for `Seq Scan` on big tables and big gaps between estimated and actual rows.

```sql
CREATE INDEX blood_requests_open_idx
  ON blood_requests (blood_group, city)
  WHERE status = 'open';                 -- partial: only open requests

EXPLAIN ANALYZE
SELECT id, hospital
FROM blood_requests
WHERE status = 'open' AND blood_group = 'O+' AND city = 'Lahore';
```

| Plan node | Meaning |
|---|---|
| `Seq Scan` | Reads every row of the table |
| `Index Scan` | Walks the index, then fetches each row |
| `Nested Loop` | For each outer row, look up inner rows (good for few rows) |
| `Hash Join` | Builds a hash table of one side (good for many rows) |

> **Common mistake:** Adding an index and seeing `EXPLAIN` still choose `Seq Scan` on a tiny practice table. That is correct: for a few hundred rows, reading the whole table is cheaper than using the index. Test index choices on realistic data volumes, and run `ANALYZE` so the planner has fresh statistics.

Full detail: Chapter 29, sections 29.3, 29.4 and 29.5.

> **Looking ahead:** PostgreSQL 18 added asynchronous I/O, which lets the server ask the disk for several pages at once during sequential scans and some other reads. Expect large scans on cloud disks to get faster without changing your SQL. Expect also that "just add an index" stays the main lesson: the planner still needs good indexes and fresh statistics. Learn to read `EXPLAIN (ANALYZE, BUFFERS)` output now, because it shows where the time goes.

## 53.23 Transactions, isolation and locking

- PostgreSQL's default isolation level is **Read Committed**: each statement sees data committed before it started. MySQL InnoDB defaults to **Repeatable Read**.
- **Repeatable Read** gives the whole transaction one snapshot. **Serializable** also detects conflicts and makes one transaction fail, so your code must **retry** it.
- `SELECT ... FOR UPDATE` locks the selected rows until the transaction ends, so two requests cannot change the same row from stale data.
- `FOR UPDATE SKIP LOCKED` skips rows another worker has locked. It is the standard way to build a job queue in PostgreSQL.
- A **deadlock** happens when two transactions each wait for a lock the other holds. PostgreSQL cancels one. Lock rows in a fixed order to avoid it.

```sql
-- Assign the oldest open critical request to this worker, safely in parallel
BEGIN;

SELECT id
FROM blood_requests
WHERE status = 'open' AND urgency = 'critical'
ORDER BY created_at
LIMIT 1
FOR UPDATE SKIP LOCKED;          -- other workers skip this row

-- ... send notifications for that id, then:
COMMIT;
```

| Level | Dirty read | Non-repeatable read | Phantom read |
|---|---|---|---|
| Read Committed (PG default) | No | Possible | Possible |
| Repeatable Read | No | No | No in PostgreSQL |
| Serializable | No | No | No |

> **Remember:** "Read, compute in code, write back" loses updates under load. Either do the change in one statement (`UPDATE stock SET qty = qty - 1 WHERE id = $1 AND qty > 0`) or lock the row first with `FOR UPDATE`.

Full detail: Chapter 29, sections 29.6 and 29.7.

> **Real-world example:** In **BloodBridge**, two coordinators might accept the last unit for the same request at once. The accept endpoint runs `UPDATE blood_requests SET status = 'fulfilled' WHERE id = $1 AND status = 'open' RETURNING id`. Only one request gets a row back. The other sees zero rows and shows "already fulfilled", with no lock code in NestJS at all.

## 53.24 Classic interview query patterns

These come up again and again. Learn the shape, not the exact text.

### Second highest value

```sql
-- Second highest units_needed (NULL if there is none)
SELECT max(units_needed) AS second_highest
FROM blood_requests
WHERE units_needed < (SELECT max(units_needed) FROM blood_requests);
```

### Find and delete duplicates

```sql
-- Find them: GROUP BY lower(email) HAVING count(*) > 1
-- Keep the lowest id for each duplicate email (after lower-casing), delete the rest
DELETE FROM users u
USING (
  SELECT id, ROW_NUMBER() OVER (PARTITION BY lower(email) ORDER BY id) AS rn
  FROM users
) d
WHERE u.id = d.id AND d.rn > 1;
```

### Top N per group

```sql
-- Two most recent requests per city
SELECT city, id, hospital, created_at
FROM (
  SELECT r.*, ROW_NUMBER() OVER (PARTITION BY city ORDER BY created_at DESC) AS rn
  FROM blood_requests r
) t
WHERE rn <= 2
ORDER BY city, created_at DESC;
```

### Percentages

```sql
-- Share of notifications read, safe from division by zero
SELECT round(100.0 * count(read_at) / NULLIF(count(*), 0), 1) AS read_percent
FROM notifications;
```

> **Common mistake:** Writing `100 * count(read_at) / count(*)` and getting `50` instead of `50.0`, or `0` for small shares. Integer divided by integer is integer division in PostgreSQL. Write `100.0` to force a `numeric` result, and wrap the divisor in `NULLIF(..., 0)`.

Full detail: Chapter 28, sections 28.12 and 28.21.

> **Looking ahead:** PostgreSQL 15 added the standard `MERGE` statement, version 17 let `MERGE` use `RETURNING`, and version 18 lets `RETURNING` show both `OLD` and `NEW` values of updated rows. Expect upserts and sync jobs to use these features more, because they report exactly what changed in a single statement. Learn `INSERT ... ON CONFLICT` first, since it is still the most common PostgreSQL upsert, and then read the `MERGE` documentation.

> **Looking ahead:** The SQL:2023 standard added **SQL/PGQ**, a way to write graph pattern queries (paths through "follows" or "referred by" links) inside SQL, and some databases have begun adding support. AI assistants that turn plain questions into SQL are also common now. Expect to review generated SQL more often than you write it from scratch. That makes the skills in these notes more useful: you must spot a wrong join, a `NOT IN` with `NULL`s or a missing `WHERE` at a glance.

## SQL cheat sheet

| Goal | SQL |
|---|---|
| Insert and get the ID | `INSERT INTO t (a, b) VALUES ($1, $2) RETURNING id` |
| Upsert | `INSERT ... ON CONFLICT (key) DO UPDATE SET col = EXCLUDED.col` |
| Update from another table | `UPDATE t SET x = o.x FROM other o WHERE o.id = t.other_id` |
| Safe manual change | `BEGIN;` ... check row count ... `COMMIT;` or `ROLLBACK;` |
| Missing values | `col IS NULL` · `COALESCE(col, 'x')` · `NULLIF(a, 0)` |
| Case-insensitive match | `name ILIKE '%khan%'` |
| First row per group | `SELECT DISTINCT ON (g) ... ORDER BY g, t DESC` |
| Keyset page | `WHERE (t, id) < ($1, $2) ORDER BY t DESC, id DESC LIMIT 20` |
| Count per group | `SELECT g, count(*) FROM t GROUP BY g` |
| Filter groups | `GROUP BY g HAVING count(*) > 1` |
| Conditional count | `count(*) FILTER (WHERE cond)` |
| Has none | `WHERE NOT EXISTS (SELECT 1 FROM b WHERE b.a_id = a.id)` |
| Tree or chain | `WITH RECURSIVE r AS (anchor UNION ALL step) SELECT ...` |
| Rank within group | `ROW_NUMBER() OVER (PARTITION BY g ORDER BY x DESC)` |
| Previous row | `LAG(x) OVER (PARTITION BY g ORDER BY t)` |
| Running total | `sum(x) OVER (ORDER BY t, id)` |
| Month bucket | `date_trunc('month', ts AT TIME ZONE 'Asia/Karachi')` |
| Day range | `ts >= $1 AND ts < $1 + interval '1 day'` |
| JSON field | `doc ->> 'key'` · contains `doc @> '{"k": "v"}'` |
| Plan with real timings | `EXPLAIN (ANALYZE, BUFFERS) SELECT ...` |
| Parameters | `pg`: `$1` · psycopg: `%s` + tuple · Prisma: `` $queryRaw`${v}` `` |
| Logical order | FROM, WHERE, GROUP BY, HAVING, window, SELECT, DISTINCT, ORDER BY, LIMIT |

## Chapter summary

- SQL is declarative and set-based. You describe the result and the planner picks the steps. The logical order (FROM, WHERE, GROUP BY, HAVING, window, SELECT, DISTINCT, ORDER BY, LIMIT) explains most alias and aggregate errors.
- DDL shapes tables. Prefer identity keys, `text`, `numeric` for money, `timestamptz` for moments and `jsonb` for flexible extras. Constraints such as `NOT NULL`, `UNIQUE`, `CHECK` and foreign keys enforce rules in the database itself.
- `INSERT ... RETURNING` returns new rows, and `ON CONFLICT` gives atomic upserts. Write the `WHERE` first for `UPDATE` and `DELETE`, and run risky changes inside `BEGIN` and `ROLLBACK`.
- `NULL` is unknown: use `IS NULL`, `COALESCE`, `NULLIF` and `IS DISTINCT FROM`, and avoid `NOT IN` with nullable lists. Rows have no order without `ORDER BY`, and keyset pagination beats `OFFSET` for deep or live lists.
- `WHERE` filters rows before grouping, `HAVING` filters groups after it, and `FILTER` makes aggregates conditional.
- Inner joins keep matches, left joins keep all left rows, and right-table conditions in a left join belong in `ON`. `EXISTS`, `NOT EXISTS` and `LATERAL` handle "has any", "has none" and "top N per row".
- CTEs name steps, and recursive CTEs walk chains and trees. Window functions rank, compare neighbours and keep running totals without collapsing rows.
- Use `timestamptz`, full zone names and half-open ranges for dates. Read `jsonb` with `->>` and `@>`, and promote hot fields to real columns.
- Views save queries. Materialized views save results until refreshed. Indexes speed reads and cost writes. `EXPLAIN ANALYZE` shows what really happened.
- Read Committed is PostgreSQL's default. Use single-statement updates, `FOR UPDATE` or `SKIP LOCKED` to stay correct under concurrency. Prevent SQL injection with parameters for values and whitelists for names.

## Key terms

| Term | Simple meaning |
|---|---|
| Query planner | The part of the database that chooses how to run a query |
| DDL / DML | Statements that change structure / statements that change rows |
| Upsert | Insert a row, or update it if it already exists |
| Three-valued logic | Conditions can be true, false or unknown (`NULL`) |
| Keyset pagination | Paging by "rows after this key" instead of skipping rows |
| `HAVING` | A filter on groups, applied after `GROUP BY` |
| `LATERAL` | Lets a subquery in `FROM` use tables to its left |
| CTE | A named step in a query, written with `WITH` |
| Window function | Computes over related rows without collapsing them |
| Isolation level | How much one transaction sees of others' changes |
| `SKIP LOCKED` | Skips rows other transactions have locked |
| SQL injection | User input changing the meaning of a SQL statement |
| Parameterised query | SQL text with placeholders and values sent separately |

## Exercises

1. Write a query that lists every user with their blood group, showing `'not a donor'` for users without a donor profile. Use a `LEFT JOIN` and `COALESCE`.
2. Count users per city, with separate columns for donors and requesters, using `FILTER`. Show only cities with at least two users.
3. Find donors who are eligible to donate under the 90-day rule and whose user account is not soft-deleted.
4. Rewrite `SELECT id FROM users WHERE id NOT IN (SELECT referred_by FROM users)` so that it returns the correct users. Explain why the original returns no rows.
5. For each donor, list their donations with the number of days since their previous donation, using `LAG`.
6. Write a recursive CTE that shows the full referral path from user 1 to every user below them, as text like `Ayesha Khan > Bilal Ahmed > Sana Malik`.
7. Return the two most recent blood requests per city in two ways: with `ROW_NUMBER` and with `LATERAL`. Compare the `EXPLAIN ANALYZE` output.
8. Build a monthly report in Pakistan time for 2026 showing every month, including months with zero requests, using `generate_series`.
9. Create a partial index for open critical requests, then use `EXPLAIN ANALYZE` to check whether a matching query uses it. Insert 100,000 generated rows with `generate_series` and check again.
10. Write a NestJS repository method with `pg` that searches donors by city and blood group and lets the client choose the sort column. Make it safe from SQL injection, and write one test that passes `"city; DROP TABLE users;--"` as the sort value.

## Interview questions

> **Interview:** What is the difference between `WHERE` and `HAVING`?

`WHERE` filters individual rows before grouping, so it cannot use aggregate functions. `HAVING` filters groups after `GROUP BY` has built them, so it can test aggregates such as `count(*) > 1`. For example, `WHERE deleted_at IS NULL` removes deleted users first, then `GROUP BY city HAVING count(*) > 1` keeps cities with more than one remaining user. Put plain row conditions in `WHERE`, because it reduces the data before grouping and is faster.

> **Interview:** Explain the different types of joins.

An inner join returns only rows that match in both tables. A left join returns every row of the left table, with `NULL`s for right columns when there is no match. A right join is the mirror image and is usually rewritten as a left join. A full join returns all rows from both sides. A cross join returns every combination. A self join joins a table to itself with two aliases, for example users and the users who referred them. With outer joins, take care where conditions go: a filter on the right table in `WHERE` turns a left join into an inner join, so it belongs in `ON`.

> **Interview:** Why does `NOT IN` sometimes return no rows?

`x NOT IN (a, b, NULL)` means `x <> a AND x <> b AND x <> NULL`. The last comparison is unknown, so the whole condition is never true and every row is filtered out. This happens whenever the subquery can return a `NULL`, such as `SELECT referred_by FROM users`. The fix is `NOT EXISTS` with a correlated subquery, which handles `NULL`s correctly, or adding `WHERE col IS NOT NULL` inside the subquery.

> **Interview:** What is the difference between `ROW_NUMBER`, `RANK` and `DENSE_RANK`?

All three number rows within a window. `ROW_NUMBER` gives each row a unique number even when values tie: 1, 2, 3, 4. `RANK` gives tied rows the same number and then skips: 1, 2, 2, 4. `DENSE_RANK` gives tied rows the same number with no gap: 1, 2, 2, 3. Use `ROW_NUMBER` for "exactly N rows per group", `DENSE_RANK` for "the Nth highest distinct value", and `RANK` for competition-style rankings.

> **Interview:** How would you find the second highest salary?

One way is `SELECT max(salary) FROM employees WHERE salary < (SELECT max(salary) FROM employees)`, which returns `NULL` if there is no second value. A general way for the Nth highest is a subquery with `DENSE_RANK() OVER (ORDER BY salary DESC)` and `WHERE rnk = N`, which handles ties correctly. `ORDER BY salary DESC OFFSET 1 LIMIT 1` looks simpler, but it returns the top value again when two people share the highest salary, unless you add `DISTINCT`.

> **Interview:** What is a window function, and how is it different from `GROUP BY`?

A window function computes a value over a set of related rows defined by `OVER (PARTITION BY ... ORDER BY ...)`, while keeping every row in the output. `GROUP BY` collapses each group into one row. So "average fare per city" is `GROUP BY city`, but "each ride with its city's average beside it", "each driver's rank" or "the gap since the previous trip" are window functions. Window functions run after `HAVING`, so to filter on them you wrap the query in a subquery or CTE.

> **Interview:** How do you prevent SQL injection?

Never build SQL by concatenating user input. Use parameterised queries, where the SQL text has placeholders (`$1` in `pg`, `%s` in psycopg) and values are sent separately, so the database never treats them as code. ORMs such as Prisma parameterise for you, but raw helpers like `$queryRawUnsafe` do not. Parameters cannot replace identifiers, so table names, column names and sort directions must come from a whitelist in code. Add least-privilege database roles so a mistake cannot drop tables or read unrelated data.

> **Interview:** What is the logical order in which a `SELECT` runs?

FROM and joins, then WHERE, GROUP BY, HAVING, window functions, SELECT, DISTINCT, ORDER BY and finally LIMIT or OFFSET. This is the order in which results are defined, even if the planner does the physical work differently. It explains why an alias from `SELECT` cannot be used in `WHERE` but can be used in `ORDER BY`, and why aggregates are not allowed in `WHERE`.

> **Interview:** How does an index speed up a query, and when does it not help?

A B-tree index keeps column values sorted with pointers to rows, so the database can jump to matches instead of scanning the table. It does not help when the query wraps the column in a function, when a composite index is used without its leftmost column, when the condition matches a large share of the table, or when the table is tiny. Indexes also cost disk space and slow writes. Check with `EXPLAIN ANALYZE` rather than guessing.

> **Interview:** Two requests try to book the last item at the same time. How do you keep the data correct?

Make the check and the change one atomic statement, for example `UPDATE stock SET qty = qty - 1 WHERE id = $1 AND qty > 0 RETURNING qty`. If no row comes back, the item was already gone. When the logic needs several steps, start a transaction and lock the row with `SELECT ... FOR UPDATE`, or use the Serializable level and retry on serialization failures. A `UNIQUE` or `CHECK` constraint adds a final safety net that holds even if the app code has a bug.
