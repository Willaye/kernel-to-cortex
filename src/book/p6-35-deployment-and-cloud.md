# Chapter 35: Deployment, Hosting and the Cloud

An application that only runs on your laptop helps nobody. A blood donor in Lahore cannot open BloodBridge on `localhost:3000`, and a pharmacy owner cannot search Pillpoint while your computer is asleep. **Deployment** is the work of taking the code you wrote and running it on computers that are always on, reachable from the internet, secure, backed up and watched. Clients pay for this part. A freelancer who can build a feature but cannot ship it to a real domain with HTTPS, monitoring and backups has delivered half a project.

Deployment also scares many junior developers, because it mixes many topics at once: Linux, networking, DNS, certificates, databases, money and security. The good news is that each piece is small. A domain points to an IP address. A reverse proxy forwards traffic to your Node process. A certificate makes the connection encrypted. A process manager restarts your app when it crashes. Once you have seen each piece on its own, the whole system stops being mysterious.

This chapter starts with the question "what does deployment actually mean?", compares every common hosting model with its costs, and then deploys the reader's stack in three ways: Next.js on Vercel, NestJS and PostgreSQL on a platform such as Railway or Render, and everything by hand on a fresh Ubuntu server with Nginx, HTTPS and Socket.IO. We finish with object storage, the big cloud providers, secrets, zero-downtime releases, rollbacks, monitoring, backups, cost control and a launch checklist you can reuse for every client.

**What you will learn in this chapter**

- What deployment means: build, release and run, environments and artefacts
- The hosting models (static hosting, PaaS, containers, serverless, VPS, Kubernetes), with pros, cons and costs
- Deploying Next.js to Vercel: projects, environment variables, preview deployments, domains, runtimes and limits
- Deploying NestJS and PostgreSQL to Railway or Render, and choosing a managed database
- Setting up an Ubuntu VPS from scratch: users, SSH hardening, firewall, Node, PM2 or systemd
- Nginx as a reverse proxy, HTTPS with Let's Encrypt, and WebSocket proxying for Socket.IO
- Domains and DNS records, and how to point a domain at each kind of host
- Object storage and CDNs with S3 and Cloudflare R2, including presigned uploads
- AWS, Google Cloud and Azure, and how their core services map to each other
- Serverless functions and when they fit
- Environment management and secrets
- Zero-downtime deployments, rollbacks and safe database migrations
- Monitoring and observability: logs, metrics, uptime checks and Sentry error tracking
- Backups, disaster recovery and cost control
- A production launch checklist

> **Analogy:** Think of your application as a restaurant. Writing code is creating the recipes in your home kitchen. Deployment is opening the restaurant: you rent a building (the server or platform), put up a sign with the address (the domain and DNS), hire a doorman who checks everyone and sends them to the right table (the reverse proxy), install locks on the doors (HTTPS and the firewall), keep a manager on duty who calls for help if the chef collapses (the process manager and monitoring), and store copies of the recipe book somewhere safe in case of fire (backups). We will come back to this restaurant throughout the chapter.

## 35.1 What deployment means

**Deployment** is the process of making a specific version of your software available to its users in a target environment. The word "specific" matters. You do not deploy "the code"; you deploy one exact commit, built in one exact way, with one exact set of configuration values.

### Build, release, run

Almost every deployment, from a hand-made VPS to Vercel, has three stages.

```text
   source code (a Git commit)
            │
            ▼
   ┌─────────────────┐
   │      BUILD      │  install dependencies, compile TypeScript,
   │                 │  bundle Next.js, build a Docker image
   └────────┬────────┘
            │  produces an ARTEFACT
            │  (dist/ folder, .next/ folder, image, APK)
            ▼
   ┌─────────────────┐
   │     RELEASE     │  artefact + configuration for one
   │                 │  environment (env vars, secrets)
   └────────┬────────┘
            │  produces a RELEASE (gets an ID, can be rolled back)
            ▼
   ┌─────────────────┐
   │       RUN       │  start processes, route traffic to them,
   │                 │  restart them when they crash
   └─────────────────┘
```

| Stage | What happens | NestJS example | Next.js example |
|---|---|---|---|
| **Build** | Turn source into something runnable | `npm ci && npx prisma generate && npm run build` produces `dist/` | `npm ci && npm run build` produces `.next/` |
| **Release** | Combine the build with environment config | `dist/` + `DATABASE_URL`, `JWT_SECRET` for production | `.next/` + `NEXT_PUBLIC_API_URL` for production |
| **Run** | Start and supervise the processes | `node dist/main.js` under PM2 or systemd | `next start`, or Vercel functions |

An **artefact** (American spelling: *artifact*) is the output of the build: a folder, a zip file, a Docker image, an Android App Bundle. A good pipeline builds the artefact **once** and promotes the same artefact from staging to production. Rebuilding for each environment risks shipping something slightly different from what you tested.

> **The problem it solved:** In the early 2000s, deploying usually meant copying files to a server by FTP, editing configuration on the server by hand and hoping nothing broke. Every server slowly became different ("snowflake servers"), and nobody could say exactly what was running. In 2011, Adam Wiggins, a co-founder of the platform Heroku, published **The Twelve-Factor App**, a set of rules drawn from watching thousands of apps deployed on Heroku. Its most famous rules are: keep configuration in environment variables, treat backing services (databases, caches) as attached resources, strictly separate build, release and run, and run the app as stateless processes. Nearly every modern platform, from Vercel to Kubernetes, follows these ideas.

### The twelve factors in plain words

You do not need to memorise all twelve, but these six shape every decision in this chapter.

| Factor | Plain meaning | What it means for your stack |
|---|---|---|
| **Codebase** | One repository, many deploys | The same `bloodbridge-api` repo is deployed to staging and production |
| **Dependencies** | Declare them explicitly | `package.json` + lock file, `pubspec.yaml`, `requirements.txt` |
| **Config** | Store config in the environment | `DATABASE_URL` comes from an environment variable, never from code |
| **Backing services** | Databases are attached resources | Swapping a local PostgreSQL for a managed one only changes a URL |
| **Processes** | Run stateless processes | Do not keep uploads or sessions on the server's disk; use S3 and Redis |
| **Logs** | Treat logs as event streams | Write logs to stdout; the platform collects them |

### Environments

An **environment** is one complete, separate copy of your system with its own configuration and data.

| Environment | Who uses it | Data | Typical URL |
|---|---|---|---|
| **Local / development** | You, on your laptop | Fake seed data | `http://localhost:3000` |
| **Preview** | You and the client, for one branch or pull request | Seed or copied staging data | `https://pillpoint-git-search-ui.vercel.app` |
| **Staging** | The team and testers, before release | Realistic but not real | `https://staging.pillpoint.pk` |
| **Production** | Real users | Real, precious data | `https://pillpoint.pk` |

> **Difference:** **staging vs production.** Staging should be as close to production as possible: same code, same database engine and version, same kind of hosting. The only differences should be the data, the secrets and the size. Production is the environment real users depend on. A test that passes on staging gives you confidence about production only if the two are alike; a staging environment running SQLite while production runs PostgreSQL proves very little.

### Deploy vs release

Two words that sound the same describe different things.

> **Difference:** **deploying vs releasing.** **Deploying** means the new code is running on production servers. **Releasing** means users can see and use the new feature. With a **feature flag** (a configuration switch checked in code, such as `if (flags.newDonorSearch)`), you can deploy on Monday and release on Thursday, or release to 5% of users first. Separating the two makes deployments boring and safe, which is exactly what you want.

> **In one line:** Deployment turns one exact commit into a running, configured, supervised release in a specific environment.

## 35.2 Hosting models

There are six common ways to host an application. They differ in **how much you manage yourself** and **how much the provider manages for you**.

```text
  YOU MANAGE MORE                                 PROVIDER MANAGES MORE
  more control, more work                         less control, less work
  ◄──────────────────────────────────────────────────────────────────►

  Bare metal   VPS / VM    Kubernetes   Containers   PaaS     Serverless
  (own box)    (EC2,       (EKS, GKE)   (Cloud Run,  (Railway, (Lambda,
               Hetzner)                 Fargate)     Render)   Vercel fn)

                                                      Static hosting
                                                      (only files, no
                                                      server code)
```

### Static hosting

**Static hosting** serves files that do not change per request: HTML, CSS, JavaScript, images and fonts. There is no server code. The files are copied to a **CDN** (content delivery network: many servers around the world that keep copies of your files close to users), so pages load fast everywhere.

Examples: Vercel, Netlify, Cloudflare Pages, GitHub Pages, an S3 bucket with CloudFront.

What fits: a portfolio exported with `output: 'export'`, a Flutter web build (`flutter build web` produces static files), documentation sites, a React single-page app that calls a separate API.

### PaaS (Platform as a Service)

A **PaaS** takes your code or Docker image and runs it for you. You push to Git; the platform builds, deploys, restarts on crash, gives you logs, a URL and HTTPS. You never see the operating system.

Examples: Railway, Render, Fly.io, Heroku, Google App Engine, Azure App Service, AWS Elastic Beanstalk.

What fits: a NestJS API, a FastAPI service, a Socket.IO server, background workers, small to medium production apps.

### Containers as a service

You build a **Docker image** (Chapter 33, Docker and Docker Compose) and the provider runs it. You choose CPU, memory and how many copies. Some services scale to zero when there is no traffic.

Examples: Google Cloud Run, AWS ECS with Fargate, Azure Container Apps, Fly.io.

What fits: anything you can put in a container, when you want the cloud's scale and network features without managing servers.

### Serverless functions

With **serverless functions**, you upload individual functions. The provider starts an instance only when a request arrives, runs your function, and bills you for the time it ran. "Serverless" does not mean there are no servers; it means you never manage them.

Examples: AWS Lambda, Vercel Functions, Netlify Functions, Cloudflare Workers, Google Cloud Run functions, Azure Functions.

What fits: Next.js API routes and Server Actions, webhooks, scheduled jobs, image resizing, bursty traffic. What does not fit: long-lived WebSocket servers, long-running jobs, apps that need a steady database connection pool.

### VPS (Virtual Private Server)

A **VPS** is a virtual machine you rent: a slice of a physical server with its own operating system, IP address, CPU, memory and disk. You get root access and do everything yourself.

Examples: Hetzner Cloud, DigitalOcean Droplets, Linode (Akamai), Vultr, AWS EC2, AWS Lightsail, Google Compute Engine.

What fits: when you want low, predictable cost, full control, or many small apps on one machine. Also the best way to learn how everything works underneath.

### Kubernetes

**Kubernetes** runs containers across a group (a **cluster**) of machines. It schedules containers, restarts them, scales them, rolls out new versions and routes traffic between them (Chapter 33 gives an overview of pods, deployments and services).

Examples: Amazon EKS, Google GKE, Azure AKS, DigitalOcean Kubernetes, or a self-managed cluster.

What fits: many services, several teams, strict scaling and availability needs. What does not fit: a freelancer's first production app. Kubernetes has a large learning and operational cost.

### Comparing the models

| Model | You manage | Scales | Cost pattern | Good for | Main drawbacks |
|---|---|---|---|---|---|
| **Static hosting** | Only the files | Automatically, via CDN | Often free; pay for bandwidth | Portfolio, landing pages, Flutter web, docs | No server code |
| **Serverless** | Function code | Automatically, per request | Pay per request and duration; free tiers are generous | Next.js, webhooks, bursty APIs | Cold starts, time limits, no WebSocket servers, DB connection limits |
| **PaaS** | Code and config | Click or set replicas | Monthly per service, often usage-based | NestJS, FastAPI, Socket.IO, workers | Costs more than a VPS at scale; less control |
| **Containers as a service** | Image, CPU and memory | Automatically or by rules | Per vCPU-second and memory, can scale to zero | Containerised APIs, mixed languages | Cloud-specific setup and networking |
| **VPS** | Everything above the hardware | By hand: bigger server or more servers | Fixed monthly price | Low budgets, full control, learning | You patch, secure, back up and monitor everything |
| **Kubernetes** | Cluster, manifests, everything | Automatically, at very large scale | Cluster fee + nodes + people's time | Large systems, many teams | High complexity |

> **Difference:** **IaaS vs PaaS vs SaaS.** **Infrastructure as a Service** (IaaS) rents you raw building blocks: virtual machines, disks and networks (EC2, a Hetzner VPS). **Platform as a Service** (PaaS) rents you a ready platform that runs your code (Railway, Render, App Engine). **Software as a Service** (SaaS) rents you a finished application (Gmail, Sentry, Slack). In the restaurant analogy: IaaS is renting an empty building, PaaS is renting a fully equipped kitchen, SaaS is ordering takeaway.

### What it costs, roughly

Exact prices change often, so treat these as orders of magnitude and always check the provider's pricing page.

| Option | Typical starting cost | What you get |
|---|---|---|
| Static hosting (Vercel Hobby, Cloudflare Pages, GitHub Pages) | Free | Personal and small sites |
| Small VPS (Hetzner, DigitalOcean) | Roughly $4 to $12 a month | 1 to 2 vCPUs, 2 to 4 GB RAM, enough for several small apps |
| PaaS service (Railway, Render) | Small free or trial allowance, then roughly $5 to $25 a month per small service | Managed builds, deploys, logs and HTTPS |
| Managed PostgreSQL (Neon, Supabase free tiers; RDS, Cloud SQL paid) | Free tiers exist; small paid instances from roughly $15 to $30 a month | Backups, upgrades, monitoring done for you |
| Kubernetes cluster | Control plane fee plus nodes, typically $70+ a month before your apps | A platform for many services |

> **Real-world example:** For **Pillpoint**, a sensible first production setup is: the Next.js frontend on Vercel (free or Pro), the NestJS API on Railway or Render (one small service), and a managed PostgreSQL database (Neon, Supabase, Railway or Render Postgres). The client pays a few tens of dollars a month, gets automatic HTTPS and backups, and you avoid managing servers. If Pillpoint later grows to many cities and traffic becomes steady, moving the API to a VPS or Cloud Run can cut the cost.

### Choosing a model

```text
  Is it only static files (no server code)?
      │
      ├── yes ──► Static hosting (Vercel, Cloudflare Pages)
      │
      no
      │
  Is it a Next.js app?
      │
      ├── yes ──► Vercel (or a VPS / container with `next start`)
      │
      no
      │
  Does it need WebSockets, long jobs or a steady DB pool?
      │
      ├── yes ──► PaaS (Railway, Render, Fly.io) or a VPS
      │
      no
      │
  Is traffic bursty, small, or event driven (webhooks, cron)?
      │
      ├── yes ──► Serverless functions
      │
      no
      │
  Many services, many teams, big scale?
      │
      ├── yes ──► Kubernetes or containers as a service
      │
      no ───────► PaaS first; a VPS when cost or control matter
```

> **Tip:** Start with the most managed option that fits, and move down the control ladder only when you have a concrete reason: cost at scale, a feature the platform cannot provide, or a client requirement such as data staying in one country. Every step down buys control and costs time.

> **In one line:** Hosting models trade control for convenience; pick the most managed option that fits your app, and move to more control only for a real reason.

## 35.3 Vercel for Next.js

**Vercel** is a platform built by the company that maintains Next.js. It is the easiest place to deploy a Next.js app, because it understands every Next.js feature: Server Components, static pages, ISR (incremental static regeneration), Route Handlers, Server Actions, middleware and image optimisation.

> **The problem it solved:** Deploying a server-rendered React app used to mean configuring a Node server, a CDN in front of it, cache headers, and separate steps for static and dynamic pages. The company **ZEIT**, founded by Guillermo Rauch in 2015, released Next.js in 2016 and a deployment tool called `now`. In 2020 ZEIT renamed itself **Vercel**. Its idea was "push to Git and get a global URL": every push builds the app, splits it into static files on a CDN and serverless functions for dynamic code, and gives every branch its own preview URL.

### What happens when Vercel builds your app

```text
  git push
     │
     ▼
  Vercel clones the commit
     │
     ▼
  npm ci  (or pnpm / yarn / bun, detected from the lock file)
     │
     ▼
  next build
     │
     ├──► static pages, JS, CSS, images ──► global CDN (edge network)
     │
     ├──► dynamic routes, Route Handlers,  ──► Vercel Functions
     │    Server Actions, SSR pages            (Node.js runtime)
     │
     └──► middleware ──────────────────────► runs before each request
     │
     ▼
  A unique deployment URL, for example
  https://portfolio-a1b2c3d4-willaye.vercel.app
```

Every deployment is **immutable**: it never changes after it is built. A domain such as `willaye.dev` simply points at one of these deployments. Promoting or rolling back is just moving the pointer, which is why it takes seconds.

### Deploying from the dashboard

1. Push your project to GitHub (Chapter 32, Git and GitHub).
2. Sign in to vercel.com with GitHub and click **Add New → Project**.
3. Import the repository. Vercel detects Next.js and fills in the build settings.
4. Add environment variables (see below) and click **Deploy**.
5. From now on, every push to the **production branch** (usually `main`) deploys to production, and every push to any other branch creates a **preview deployment**.

### Deploying with the CLI

```bash
npm install -g vercel          # install the Vercel CLI
vercel login                   # sign in (opens the browser)
cd ~/Desktop/Portfolio
vercel link                    # connect this folder to a Vercel project (creates .vercel/)
vercel                         # build and create a PREVIEW deployment
vercel --prod                  # build and deploy to PRODUCTION
vercel ls                      # list recent deployments
vercel logs <deployment-url>   # show runtime logs of one deployment
vercel inspect <deployment-url> # show build details and status
```

> **Note:** `vercel link` creates a `.vercel/` folder with the project and team IDs. It is added to `.gitignore` automatically. It holds no secrets, but it is specific to your machine and account.

### Project settings that matter

| Setting | Meaning | Usual value for Next.js |
|---|---|---|
| **Framework Preset** | Tells Vercel how to build | Next.js (auto-detected) |
| **Root Directory** | Folder that contains the app, for monorepos | `.` or `apps/web` |
| **Build Command** | Command that builds the app | `next build` (default) |
| **Install Command** | Command that installs dependencies | Auto-detected from the lock file |
| **Output Directory** | Where the build is written | `.next` (leave the default) |
| **Node.js Version** | Version used for build and functions | The current LTS; match your `engines` field |
| **Production Branch** | Branch that deploys to production | `main` |

You can pin the Node.js version in `package.json`, and Vercel respects it:

```json
{
  "engines": {
    "node": "22.x"
  }
}
```

### Environment variables on Vercel

Vercel has three built-in environments, and each variable can be set for one or more of them:

| Vercel environment | When it is used |
|---|---|
| **Production** | Deployments of the production branch and `vercel --prod` |
| **Preview** | Every other branch and pull request |
| **Development** | Pulled to your laptop with `vercel env pull` |

```bash
vercel env add NEXT_PUBLIC_API_URL production   # prompts for the value
vercel env add NEXT_PUBLIC_API_URL preview
vercel env ls                                   # list variables (values hidden)
vercel env pull .env.local                      # download Development values for local work
vercel env rm OLD_VARIABLE production           # remove a variable
```

Remember how Next.js treats variables (Chapter 17, Next.js):

- Variables starting with **`NEXT_PUBLIC_`** are **inlined into the JavaScript bundle at build time**. Anyone can read them in the browser. Use them only for public values such as the API base URL or a Google Maps browser key restricted by domain.
- All other variables are available only on the server: in Server Components, Route Handlers, Server Actions and middleware.

> **Common mistake:** Changing an environment variable in the Vercel dashboard and expecting the live site to use it. Environment variables are read when a deployment is **built** (and `NEXT_PUBLIC_` values are baked into the bundle). The fix is to **redeploy** after changing a variable: open the latest deployment and choose **Redeploy**, or push a new commit.

> **Warning:** Never put a secret in a `NEXT_PUBLIC_` variable. `NEXT_PUBLIC_OPENAI_API_KEY` ends up in every visitor's browser, and someone will find it and spend your money. Keep secret keys in normal variables and call the external API from a Route Handler or Server Action, as Volume 2, Chapter 6 (Prompt Engineering and Building with LLM APIs) shows for ScamShield AI.

### Preview deployments

Every branch and pull request gets its own URL with its own build. Vercel comments the URL on the GitHub pull request. This changes how you work with clients: instead of "I will show you on Friday", you send a link to the exact change.

```text
  branch: feature/pharmacy-filters
       │
       ▼
  push ──► preview build ──► https://pillpoint-git-feature-pharmacy-
                             filters-willaye.vercel.app
       │
       ▼
  client reviews ──► merge to main ──► production deployment
```

> **Tip:** Point preview deployments at a **staging** API and database, never at production. Set `NEXT_PUBLIC_API_URL` to `https://staging-api.pillpoint.pk` for the Preview environment and to `https://api.pillpoint.pk` for Production. A reviewer clicking around a preview should never be able to change real data.

> **Note:** Preview deployments can be protected so only your team can open them (**Deployment Protection** in the project settings). Use this for client work that is not public yet.

### Domains

```bash
vercel domains add willaye.dev        # add a domain to your account
vercel domains ls                     # list domains
```

In the dashboard, open **Project → Settings → Domains** and add `willaye.dev` and `www.willaye.dev`. Vercel tells you exactly which DNS records to create at your registrar, usually:

| Domain | Record type | Value |
|---|---|---|
| `willaye.dev` (apex) | `A` | The IP address Vercel shows in the dashboard |
| `www.willaye.dev` | `CNAME` | The target Vercel shows, such as a `vercel-dns.com` host name |

Vercel then issues an HTTPS certificate automatically. Section 35.10 explains these record types. You choose one version as primary (for example `willaye.dev`) and redirect the other to it, so search engines see one canonical address. This matches the `site.siteUrl` field in the portfolio's `site.ts`.

### Edge runtime vs Node.js runtime

Vercel can run your server code in two runtimes.

| | **Node.js runtime** (default) | **Edge runtime** |
|---|---|---|
| Where it runs | Vercel Functions in a region you choose | Lightweight isolates close to users |
| APIs available | All of Node.js: `fs`, `crypto`, native modules, all npm packages | A subset of Web APIs: `fetch`, `Request`, `Response`, Web Crypto; no `fs`, many npm packages fail |
| Start-up | Fast, with occasional cold starts | Very fast |
| Good for | Almost everything: Prisma, database drivers, PDF generation, the OpenAI SDK | Simple redirects, header rewrites, A/B routing, geolocation checks |

You choose the runtime per route with a segment config export:

```typescript
// app/api/health/route.ts
export const runtime = 'nodejs'; // the default; 'edge' is the other option

export async function GET() {
  return Response.json({ status: 'ok', time: new Date().toISOString() });
}
```

> **Difference:** **edge vs Node.js runtime.** The Node.js runtime is a full Node environment that runs in one region, close to your database. The edge runtime is a restricted environment that runs near the user. For most apps the Node.js runtime is the better default, because the slow part of a request is usually the database, and a function running near the user but far from the database makes more round trips across the world. Use edge only for small logic that does not touch the database.

> **Tip:** Set your Vercel **function region** to the region closest to your database. If your Neon or Supabase database is in Frankfurt (`eu-central-1`), run functions in Frankfurt too. A Next.js page in the USA calling a database in Europe adds tens of milliseconds to every query.

> **Note:** Next.js 16 renamed the `middleware.ts` file convention to `proxy.ts`, which runs on the Node.js runtime. Next.js 15 projects, such as the portfolio, still use `middleware.ts`. Follow the docs for the version in your `package.json`.

### Vercel limits to know

Limits change between plans and over time, so check Vercel's limits page before a launch. The important ones to understand are:

| Limit | Why it matters |
|---|---|
| **Hobby plan is for personal, non-commercial use** | A paid client project should use the Pro plan |
| **Function maximum duration** | A Route Handler that calls a slow AI model or generates a big report can time out; move long jobs to a worker |
| **Request and response body size (about 4.5 MB for functions)** | Do not upload large files through a function; upload directly to S3 or R2 with a presigned URL (section 35.11) |
| **No long-lived WebSocket servers in functions** | A Socket.IO server must run elsewhere (Railway, Render, a VPS) |
| **Bandwidth, function invocations and image optimisations per month** | High-traffic sites can exceed free allowances and start costing money |

> **Real-world example:** **NOX** has a Flutter app and a NestJS backend that pushes live GPS positions over Socket.IO. Its web dashboard could live on Vercel, but the Socket.IO server cannot, because Vercel Functions finish after each request and cannot hold thousands of open connections. The dashboard on Vercel connects to `wss://realtime.nox.pk`, which is served by NestJS on a VPS or PaaS. Knowing a platform's limits tells you where each part of the system must live.

### Rollbacks on Vercel

```bash
vercel rollback                      # roll production back to the previous deployment
vercel rollback <deployment-url>     # roll back to a specific deployment
vercel promote <deployment-url>      # make a specific deployment the production one
```

In the dashboard, open **Deployments**, choose an older production deployment and select **Instant Rollback**. Because deployments are immutable, the domain simply points to the older build again within seconds.

> **Common mistake:** Rolling back the frontend but forgetting the database. If the new release ran a migration that dropped a column, the old frontend and API may break even after rollback. Section 35.15 shows how to write migrations that are safe to roll back.

> **In one line:** Vercel builds each Git push into an immutable deployment, serves static parts from a CDN and dynamic parts from functions, and gives every branch its own preview URL.

## 35.4 Railway and Render for NestJS and PostgreSQL

A NestJS API is a long-running Node.js process. It keeps a pool of database connections open, may hold Socket.IO connections, and may run scheduled jobs. That shape fits a **PaaS** better than serverless functions. **Railway** and **Render** are two popular platforms for this, with very similar ideas: connect a GitHub repository, add a PostgreSQL database, set environment variables, and every push deploys.

> **The problem it solved:** **Heroku**, founded in 2007, made `git push heroku main` the standard way to deploy a web app without touching a server. It introduced buildpacks (scripts that detect your language and build your app), add-ons for databases, and the idea of "dynos" as small running containers. When Heroku removed its free plans in 2022, many developers moved to newer platforms such as **Railway** and **Render**, which kept the "push and it runs" experience and added modern features: Docker support, private networks between services, usage-based pricing and infrastructure described in a config file.

### What your NestJS app must do to run on any platform

Platforms tell your app which port to listen on through the `PORT` environment variable, and they send traffic from their own network, so your app must listen on all network interfaces.

```typescript
// src/main.ts
import { ValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  app.setGlobalPrefix('api');
  app.useGlobalPipes(new ValidationPipe({ whitelist: true, transform: true }));
  app.enableCors({ origin: process.env.CORS_ORIGIN?.split(',') ?? [] });

  // Close DB connections and finish requests when the platform sends SIGTERM.
  app.enableShutdownHooks();

  const port = Number(process.env.PORT ?? 3000); // the platform sets PORT
  await app.listen(port, '0.0.0.0');             // listen on all interfaces, not only localhost
}
bootstrap();
```

You also need a **health check endpoint**: a cheap route that returns `200 OK` when the app is ready. Platforms call it during deployment to decide whether the new version is healthy before sending it traffic.

```typescript
// src/health/health.controller.ts
import { Controller, Get } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Controller('health')
export class HealthController {
  constructor(private readonly prisma: PrismaService) {}

  @Get()
  async check() {
    await this.prisma.$queryRaw`SELECT 1`; // fails (and returns 500) if the DB is unreachable
    return { status: 'ok' };
  }
}
```

> **Note:** Because of `setGlobalPrefix('api')`, this route is served at `/api/health`. For larger apps, the `@nestjs/terminus` package provides ready-made health indicators for the database, memory and disk.

And `package.json` scripts the platform can call:

```json
{
  "scripts": {
    "build": "nest build",
    "start:prod": "node dist/main.js",
    "prisma:generate": "prisma generate",
    "migrate:deploy": "prisma migrate deploy"
  }
}
```

> **Difference:** **`prisma migrate dev` vs `prisma migrate deploy`.** `migrate dev` is for your laptop: it creates new migration files from schema changes, may reset the database and runs seed scripts. `migrate deploy` is for staging and production: it only applies migration files that already exist in `prisma/migrations/`, in order, and never resets data. Never run `migrate dev` against a production database (Chapter 31, Prisma ORM).

### Railway step by step

```bash
npm install -g @railway/cli     # install the Railway CLI
railway login                   # sign in in the browser
cd ~/projects/pillpoint-api
railway init                    # create a new project (or `railway link` to an existing one)
railway add --database postgres # add a PostgreSQL service to the project
railway up                      # upload the current folder, build and deploy it
railway logs                    # stream logs of the deployed service
railway variables               # show the variables of the linked service
railway run npm run migrate:deploy  # run a local command with the service's variables
railway domain                  # generate a public *.up.railway.app domain
```

In the Railway dashboard, a project is a canvas of services. A typical Pillpoint project has two: `pillpoint-api` (your repo) and `Postgres`.

Railway lets one service read another's variables with **reference variables**. In the API service's variables, set:

```ini
DATABASE_URL=${{Postgres.DATABASE_URL}}
JWT_SECRET=a-long-random-value-generated-with-openssl
CORS_ORIGIN=https://pillpoint.pk,https://www.pillpoint.pk
NODE_ENV=production
```

`${{Postgres.DATABASE_URL}}` is filled in by Railway with the database's connection string. If the database password changes, the API picks up the new value on its next deploy.

You can keep the build and deploy settings in the repository with a `railway.json` file, so they are reviewed like code:

```json
{
  "$schema": "https://railway.com/railway.schema.json",
  "build": {
    "builder": "RAILPACK",
    "buildCommand": "npm ci && npx prisma generate && npm run build"
  },
  "deploy": {
    "preDeployCommand": ["npx prisma migrate deploy"],
    "startCommand": "node dist/main.js",
    "healthcheckPath": "/api/health",
    "restartPolicyType": "ON_FAILURE",
    "restartPolicyMaxRetries": 5
  }
}
```

| Field | Meaning |
|---|---|
| `builder` | How the image is built: Railway's automatic builder, or `DOCKERFILE` to use your own Dockerfile (Chapter 33) |
| `buildCommand` | Runs during the build stage |
| `preDeployCommand` | Runs once before the new version starts; the right place for database migrations |
| `startCommand` | Starts the process |
| `healthcheckPath` | Railway waits for this path to return 200 before switching traffic to the new version |
| `restartPolicyType` | Restart the process if it crashes |

> **Tip:** Services in the same Railway project can talk over a **private network** using internal host names such as `pillpoint-api.railway.internal`. Connect your API to the database over the private network where possible: it is faster, and you avoid paying for public network traffic.

### Render step by step

Render calls an always-running HTTP service a **Web Service**, a background process a **Background Worker**, a scheduled job a **Cron Job**, and a frontend a **Static Site**. You can create everything by clicking, or describe it in a `render.yaml` **Blueprint** at the root of your repository:

```yaml
# render.yaml
services:
  - type: web                    # a public HTTP service
    name: pillpoint-api
    runtime: node
    region: frankfurt            # put it in the same region as the database
    buildCommand: npm ci && npx prisma generate && npm run build
    preDeployCommand: npx prisma migrate deploy
    startCommand: node dist/main.js
    healthCheckPath: /api/health
    autoDeploy: true             # deploy on every push to the linked branch
    envVars:
      - key: NODE_ENV
        value: production
      - key: DATABASE_URL
        fromDatabase:            # read the value from the database below
          name: pillpoint-db
          property: connectionString
      - key: JWT_SECRET
        generateValue: true      # Render generates a random secret once
      - key: GOOGLE_MAPS_SERVER_KEY
        sync: false              # you type the value in the dashboard; never in Git

databases:
  - name: pillpoint-db
    region: frankfurt
    databaseName: pillpoint
    user: pillpoint
```

In the dashboard, choose **New → Blueprint**, select the repository, and Render creates the service and the database together.

> **Note:** Some features, such as `preDeployCommand`, are only available on paid instance types, and free web services on Render **spin down** after a period without traffic, so the first request after a pause takes several seconds. Free databases also have limits on size and lifetime. Free tiers are for demos; a client's production API should be on a paid plan.

### Railway vs Render vs Fly.io

| | **Railway** | **Render** | **Fly.io** |
|---|---|---|---|
| Model | Projects with services on a canvas | Services and Blueprints | Apps of Docker-based machines |
| Config file | `railway.json` / `railway.toml` | `render.yaml` | `fly.toml` |
| PostgreSQL | One-click Postgres service | Managed Render Postgres | Managed Postgres offering |
| Pricing | Usage-based (CPU, memory, network) | Fixed price per instance size | Usage-based per machine |
| WebSockets | Yes | Yes | Yes |
| Strengths | Very fast setup, private networking, reference variables | Clear pricing, Blueprints, cron jobs and workers | Many regions, apps close to users |

> **Real-world example:** **BloodBridge**'s NestJS API on Railway has three services: `api` (the NestJS web server), `worker` (a second service from the same repository with a different start command, `node dist/worker.js`, that processes the queue which sends Firebase FCM notifications to donors within 10 km), and `Postgres`. Both `api` and `worker` read `${{Postgres.DATABASE_URL}}`. Splitting the worker means a burst of 5,000 notifications never slows down login requests.

> **Common mistake:** Hard-coding `app.listen(3000)` or listening on `localhost`. The platform routes traffic to the port in `PORT`, from outside the process's own network namespace. The app starts, the logs look fine, but every request fails with a "502 Bad Gateway" or the health check times out. Always use `process.env.PORT` and `0.0.0.0`.

> **In one line:** A PaaS turns a Git repository plus environment variables into a running, restarted, logged service; your app's only duties are to read `PORT`, listen on `0.0.0.0`, expose a health check and shut down cleanly.

## 35.5 Managed databases

A **managed database** is a database server that a provider runs for you. You get a connection string; the provider handles installation, upgrades, backups, disk space, failover and monitoring.

> **The problem it solved:** Running PostgreSQL yourself means installing it, tuning it, applying security patches, taking backups, testing restores, watching disk space and replacing the server when it dies at 3 a.m. Amazon launched **RDS** (Relational Database Service) in 2009 so teams could rent a database rather than operate one. Since then, every cloud and most PaaS providers offer managed PostgreSQL, and newer "serverless Postgres" services such as **Neon** separate storage from compute so a database can scale down to nothing when idle and create instant copies (branches) for testing.

### Options for PostgreSQL

| Provider | Kind | Notable features |
|---|---|---|
| **Neon** | Serverless PostgreSQL | Scales to zero, database **branches** for previews, built-in connection pooler |
| **Supabase** | PostgreSQL plus a backend platform | Auth, storage, realtime and a dashboard around a normal Postgres database |
| **Railway / Render Postgres** | Database next to your PaaS services | Same dashboard and private network as your API |
| **AWS RDS / Aurora** | Big-cloud managed database | Multi-AZ failover, read replicas, point-in-time recovery |
| **Google Cloud SQL / AlloyDB** | Big-cloud managed database | Same ideas on Google Cloud |
| **Azure Database for PostgreSQL** | Big-cloud managed database | Same ideas on Azure |
| **DigitalOcean Managed Databases** | Simple managed database | Predictable prices, pairs well with Droplets |

> **Difference:** **managed database vs self-hosted database.** With a **managed** database, the provider patches, backs up and fails over the server, and you pay more per unit of CPU and memory. With a **self-hosted** database on your own VPS, it is cheaper and fully under your control, but every backup, upgrade and recovery is your job. For client projects with real user data, a managed database is almost always worth the price, because a lost database is the one mistake you cannot fix later.

### What to check before choosing

- **Region**: the database must be in the same region as your API. Every query crosses this distance.
- **Backups**: daily snapshots, and ideally **point-in-time recovery** (PITR), which lets you restore the database to any second within a window, such as "five minutes before the bad migration".
- **Connection limits**: small plans allow only a limited number of simultaneous connections.
- **Connection pooling**: is a pooler such as PgBouncer included?
- **High availability**: is there a standby copy that takes over automatically if the main server fails?
- **Extensions**: does it support PostGIS (for BloodBridge's 10 km radius search) and pgvector (Volume 2, Chapter 7)?
- **Data location**: some clients and laws require data to stay in a particular country or region.

### Connection strings and SSL

A PostgreSQL connection string has this shape:

```text
postgresql://USER:PASSWORD@HOST:PORT/DATABASE?sslmode=require
   │          │     │        │    │     │          │
 scheme      user  password  host port  database  options
```

Managed databases accept connections over the internet, so the connection must be encrypted. `sslmode=require` tells the driver to use TLS. Most providers add it to the strings they give you; keep it.

> **Warning:** A database connection string contains the password. Treat it exactly like a password: keep it in environment variables or a secret manager, never in Git, never in a screenshot to a client, never in a `NEXT_PUBLIC_` variable. If it leaks, rotate the password immediately.

### Connection pooling

Every PostgreSQL connection uses memory on the database server, so databases limit how many you can open. A long-running NestJS server opens a small pool once and reuses it. Serverless functions are different: each function instance may open its own connections, and hundreds of instances can exhaust the database in seconds.

```text
  WITHOUT A POOLER                      WITH A POOLER (PgBouncer)

  fn ─┐                                 fn ─┐
  fn ─┤                                 fn ─┤
  fn ─┼──► PostgreSQL                   fn ─┼──► PgBouncer ──► PostgreSQL
  fn ─┤    (300 connections,            fn ─┤    (300 client    (20 real
  fn ─┘     server overloaded)          fn ─┘     connections)   connections)
```

A **connection pooler** sits between your app and the database, accepts many client connections and shares a small number of real database connections among them. Neon, Supabase and others give you two connection strings: a **pooled** one (through the pooler) and a **direct** one.

```ini
# .env (production values come from the platform, not this file)
# Pooled: used by the running app
DATABASE_URL="postgresql://app:secret@ep-quiet-sky-123456-pooler.eu-central-1.aws.neon.tech/pillpoint?sslmode=require"
# Direct: used by Prisma Migrate, which needs a real session
DIRECT_URL="postgresql://app:secret@ep-quiet-sky-123456.eu-central-1.aws.neon.tech/pillpoint?sslmode=require"
```

With Prisma 6 and earlier, both URLs are declared in the `datasource` block of `schema.prisma`:

```text
datasource db {
  provider  = "postgresql"
  url       = env("DATABASE_URL")   // pooled, for queries
  directUrl = env("DIRECT_URL")     // direct, for migrations
}
```

> **Note:** Prisma 7 moved connection configuration out of `schema.prisma` into `prisma.config.ts` and uses driver adapters. The idea is the same: the app uses the pooled URL and migrations use the direct URL. Chapter 31 (Prisma ORM) shows the current setup.

> **Common mistake:** Running a Next.js app with Prisma on Vercel against a small database without a pooler. It works in testing, then during a traffic spike every function instance opens connections and users see "too many connections" errors. Use the provider's pooled connection string for serverless workloads.

> **Real-world example:** For **Pillpoint**'s pull requests, a Neon **branch** is created from the production database's schema for each preview deployment. The preview frontend on Vercel talks to a preview API, which talks to its own branch. Reviewers can test the "medicines near me" search on realistic data, and nothing they do touches production. When the pull request closes, the branch is deleted.

> **In one line:** A managed database rents you backups, upgrades and failover; choose one in your API's region, keep the connection string secret, and use a pooler for serverless code.

> **Looking ahead:** Neon and similar services already separate storage from compute, scale idle databases down to zero and can branch a full copy of a database in seconds. Expect more managed PostgreSQL offerings, including those of the big clouds, to add these features, and expect platforms to create a database branch for every pull request next to its preview deployment. What to learn now: keep every schema change in migrations and your test data in seed scripts, so that a fresh database branch can be prepared automatically.

## 35.6 A VPS from scratch: the server

Platforms hide the server. Now we open it up. In the next four sections you will take a brand-new Ubuntu server and turn it into a production host for a NestJS API with Socket.IO, behind Nginx, with HTTPS. Even if you use PaaS for most clients, doing this once teaches you what every platform does for you, and it is the cheapest way to host several small apps.

```text
  The finished VPS

  Internet
     │  ports 80 and 443 only (ufw firewall)
     ▼
  ┌──────────────────────────────────────────────┐
  │ Ubuntu 24.04 LTS                             │
  │                                              │
  │  Nginx  (reverse proxy, HTTPS via Certbot)   │
  │    │                                         │
  │    ├── api.bloodbridge.pk ──► 127.0.0.1:3000 │
  │    │                          NestJS (PM2)   │
  │    │                          + Socket.IO    │
  │    │                                         │
  │    └── bloodbridge.pk ──────► /var/www/site  │
  │                               static files   │
  │                                              │
  │  PostgreSQL on 127.0.0.1:5432 (or managed)   │
  │  user "deploy", SSH keys only, no root login │
  └──────────────────────────────────────────────┘
```

### Creating the server

At a provider such as Hetzner or DigitalOcean:

1. Choose **Ubuntu 24.04 LTS**. **LTS** (long-term support) releases receive security updates for five years, so you are not forced to upgrade every few months.
2. Choose a region close to your users and your database.
3. Choose a size. 2 vCPUs and 4 GB of RAM is comfortable for a NestJS API plus Nginx; 1 vCPU and 2 GB is enough for a small one.
4. **Add your SSH public key** (Chapter 3, The Terminal and Linux, section 3.12, shows how to create one with `ssh-keygen -t ed25519`). Do not choose password login.
5. Create the server and note its public IPv4 address, for example `203.0.113.10`.

> **Note:** IP addresses in the `203.0.113.x` range are reserved for documentation, as are domains ending in `.example`. Replace them with your own server's IP and domain.

### First login and updates

```bash
ssh root@203.0.113.10            # first login as root, using your SSH key

apt update                       # refresh the list of available packages
apt upgrade -y                   # install all security and bug-fix updates
timedatectl set-timezone Asia/Karachi   # or keep UTC; be consistent across servers
reboot                           # reboot if the kernel was updated
```

> **Tip:** Many teams keep every server in **UTC** and convert times only when showing them to users. Logs from servers, databases and Sentry then line up without mental arithmetic. Whichever you choose, use the same everywhere.

### A non-root user for daily work

Working as `root` means every typo has full power over the machine. Create a normal user with `sudo` rights for administration, and run your app as that user (or a separate one).

```bash
adduser deploy                   # create user "deploy" (asks for a password, used for sudo)
usermod -aG sudo deploy          # add deploy to the sudo group

# Copy root's authorised SSH keys to the new user so you can log in as deploy
rsync --archive --chown=deploy:deploy ~/.ssh /home/deploy
```

Open a **second terminal** and check that the new user works before you change anything else:

```bash
ssh deploy@203.0.113.10
sudo whoami                      # should print: root
```

> **Warning:** Always keep your current SSH session open while you change SSH or firewall settings, and test the new settings from a second terminal. If you lock yourself out, the only way back in is the provider's web console, and some providers do not offer one.

### Hardening SSH

**Hardening** means removing ways an attacker could get in. Every public server receives automated login attempts within minutes of being created. With key-only login and no root login, those attempts are useless.

On Ubuntu 24.04, put your settings in a drop-in file instead of editing the main file:

```bash
sudo nano /etc/ssh/sshd_config.d/99-hardening.conf
```

```ini
# /etc/ssh/sshd_config.d/99-hardening.conf
PermitRootLogin no               # nobody can log in directly as root
PasswordAuthentication no        # SSH keys only; password guessing becomes useless
KbdInteractiveAuthentication no  # disable the other password-style login method
PubkeyAuthentication yes         # allow key-based login
MaxAuthTries 3                   # disconnect after three failed attempts
AllowUsers deploy                # only this user may log in over SSH
```

```bash
sudo sshd -t                     # test the configuration; no output means no errors
sudo systemctl restart ssh       # on Ubuntu the service is called "ssh"
```

From the second terminal, confirm that `ssh deploy@203.0.113.10` still works and `ssh root@203.0.113.10` is refused.

> **Note:** Changing the SSH port from 22 to another number reduces log noise from bots but is not real security; key-only login is. On recent Ubuntu versions, SSH is started through systemd socket activation, so a port change also needs the `ssh.socket` unit updated. Leave the port at 22 unless you have a reason.

### The firewall with ufw

A **firewall** decides which network connections may reach the server. **ufw** ("uncomplicated firewall") is Ubuntu's simple front end to the Linux firewall.

```bash
sudo ufw default deny incoming   # block everything coming in by default
sudo ufw default allow outgoing  # allow the server to make outgoing connections
sudo ufw allow OpenSSH           # allow SSH (port 22) BEFORE enabling, or you lock yourself out
sudo ufw allow 80/tcp            # HTTP (needed for Let's Encrypt and redirects)
sudo ufw allow 443/tcp           # HTTPS
sudo ufw enable                  # turn the firewall on
sudo ufw status verbose          # check the rules
```

```text
  Status: active
  Default: deny (incoming), allow (outgoing)

  To                         Action      From
  --                         ------      ----
  OpenSSH                    ALLOW IN    Anywhere
  80/tcp                     ALLOW IN    Anywhere
  443/tcp                    ALLOW IN    Anywhere
```

Notice what is **not** open: port 3000 (your NestJS app) and port 5432 (PostgreSQL). Only Nginx is reachable from the internet. The app and the database listen on `127.0.0.1`, which only the server itself can reach.

> **Warning:** Docker writes its own firewall rules and **bypasses ufw**. If you run `docker run -p 5432:5432 postgres`, PostgreSQL is reachable from the whole internet even though ufw says port 5432 is closed. When using Docker on a VPS, publish ports only on localhost: `-p 127.0.0.1:5432:5432`, or do not publish database ports at all and use a Docker network (Chapter 33).

> **Tip:** Most providers also offer a **cloud firewall** configured in their dashboard, which blocks traffic before it reaches your server. Use both: the cloud firewall as the outer wall and ufw as the inner one.

### Automatic security updates and fail2ban

```bash
sudo apt install -y unattended-upgrades fail2ban
sudo dpkg-reconfigure --priority=low unattended-upgrades   # answer Yes to enable
sudo systemctl enable --now fail2ban
sudo fail2ban-client status sshd                           # see banned IP addresses
```

- **unattended-upgrades** installs security updates automatically every day.
- **fail2ban** watches logs and temporarily bans IP addresses that fail to log in many times. With key-only SSH it mostly reduces noise, and it can also protect Nginx endpoints.

### Swap for small servers

A server with 1 or 2 GB of RAM can run out of memory during `npm ci` or `next build`, and Linux then kills a process. A **swap file** gives the system emergency memory on disk.

```bash
sudo fallocate -l 2G /swapfile   # create a 2 GB file
sudo chmod 600 /swapfile         # only root may read it
sudo mkswap /swapfile            # format it as swap
sudo swapon /swapfile            # start using it
echo '/swapfile none swap sw 0 0' | sudo tee -a /etc/fstab   # keep it after reboot
free -h                          # check memory and swap
```

> **Common mistake:** Building a Next.js app on a 1 GB VPS and seeing the build stop with "Killed" and no other error. The Linux out-of-memory killer ended the process. Add swap, use a bigger server for the build, or better, build in CI (Chapter 34, CI/CD with GitHub Actions) and copy only the finished artefact or Docker image to the server.

> **In one line:** A safe VPS has a non-root user, SSH keys only, a firewall that opens only 22, 80 and 443, and automatic security updates, set up before any app is installed.

## 35.7 A VPS from scratch: running the app

The server is safe. Now install Node.js, get the code onto the server, configure it and keep it running.

### Installing Node.js with nvm

Ubuntu's own `nodejs` package is often several major versions old. **nvm** (Node Version Manager) installs any version for the current user, without `sudo`.

```bash
# Log in as deploy. Get the install command with the latest version number
# from the nvm README on GitHub (nvm-sh/nvm); it looks like this:
curl -o- https://raw.githubusercontent.com/nvm-sh/nvm/v0.40.3/install.sh | bash
source ~/.bashrc                 # load nvm into the current shell

nvm install --lts                # install the current LTS release of Node.js
nvm alias default 'lts/*'        # use it in every new shell
node -v && npm -v                # check the versions
```

> **Difference:** **nvm vs NodeSource vs the Ubuntu package.** **nvm** installs Node per user in `~/.nvm` and lets you switch versions per project; it is ideal for a deploy user who runs a few apps. The **NodeSource** repository installs a current Node system-wide with `apt`, at `/usr/bin/node`, which is simpler for systemd services. The **Ubuntu package** is the easiest but is usually old. Any of them works, but know where `node` lives (`which node`), because systemd and PM2 start-up scripts need the full path.

> **Common mistake:** A systemd service that fails with "node: command not found" even though `node -v` works in your terminal. nvm adds Node to `PATH` only in interactive shells, and systemd does not read `.bashrc`. Use the full path from `which node` in `ExecStart`, such as `/home/deploy/.nvm/versions/node/v22.12.0/bin/node`, or use PM2, whose start-up script records the path for you.

### Getting the code onto the server

There are three common ways, from simplest to most professional:

| Method | How | Trade-off |
|---|---|---|
| **Git pull and build on the server** | `git clone`, then `npm ci && npm run build` on the VPS | Simple; the server needs build tools and memory, and a failed build happens on production |
| **Build in CI, copy the artefact** | GitHub Actions builds `dist/` and copies it with `rsync` or `scp` | The server only runs code; builds are reproducible |
| **Build a Docker image in CI** | Push to GHCR, then `docker compose pull && docker compose up -d` on the server | Same image everywhere; needs Docker on the server (Chapter 33) |

For learning, start with the first. To pull a private repository, create a **deploy key**: an SSH key that belongs to the server and has read-only access to one repository.

```bash
ssh-keygen -t ed25519 -C "deploy@bloodbridge-vps" -f ~/.ssh/github_deploy -N ""
cat ~/.ssh/github_deploy.pub     # add this in GitHub: repo → Settings → Deploy keys (read-only)

# Tell SSH to use this key for github.com
cat >> ~/.ssh/config <<'CONF'
Host github.com
  IdentityFile ~/.ssh/github_deploy
  IdentitiesOnly yes
CONF

git clone git@github.com:willaye/bloodbridge-api.git ~/apps/bloodbridge-api
```

### Configuration on the server

```bash
cd ~/apps/bloodbridge-api
cp .env.example .env             # start from the committed template
nano .env                        # fill in real production values
chmod 600 .env                   # only the deploy user may read the secrets
```

```ini
# ~/apps/bloodbridge-api/.env  (never committed)
NODE_ENV=production
PORT=3000
DATABASE_URL=postgresql://bloodbridge:STRONG_PASSWORD@127.0.0.1:5432/bloodbridge
JWT_SECRET=paste-the-output-of-openssl-rand-base64-48
FCM_PROJECT_ID=bloodbridge-prod
CORS_ORIGIN=https://bloodbridge.pk
```

```bash
openssl rand -base64 48          # generate a strong random secret
```

Then build and run the migrations:

```bash
npm ci                           # exact versions from package-lock.json
npx prisma generate              # generate the Prisma client
npx prisma migrate deploy        # apply pending migrations to the production database
npm run build                    # compile TypeScript to dist/
node dist/main.js                # quick manual test; stop with Ctrl+C
curl http://127.0.0.1:3000/api/health   # in another terminal: should print {"status":"ok"}
```

> **Note:** If PostgreSQL runs on the same VPS, install it with `sudo apt install postgresql`, create a database user and database as in Chapter 28 (SQL in Depth), and keep it listening on `127.0.0.1` only (the default). A managed database is usually the better choice for real data (section 35.5).

### Keeping the app running: PM2

Running `node dist/main.js` in a terminal stops the moment you log out. A **process manager** starts the app in the background, restarts it if it crashes, starts it again after a reboot and collects its logs.

**PM2** is a process manager written for Node.js.

```bash
npm install -g pm2
```

Describe the app in an **ecosystem file** in the project root:

```javascript
// ecosystem.config.js
module.exports = {
  apps: [
    {
      name: 'bloodbridge-api',
      script: 'dist/main.js',
      cwd: '/home/deploy/apps/bloodbridge-api',
      instances: 1,              // or 'max' for one process per CPU core (see the note below)
      exec_mode: 'fork',         // 'cluster' when instances > 1
      env: {
        NODE_ENV: 'production',
      },
      max_memory_restart: '600M', // restart if memory grows past this (a safety net for leaks)
      kill_timeout: 10000,        // give the app 10 s to shut down gracefully on stop/reload
      time: true,                 // prefix log lines with timestamps
    },
  ],
};
```

> **Note:** NestJS loads `.env` itself through `@nestjs/config` (`ConfigModule.forRoot()`), so the secrets do not need to be in the ecosystem file. Keep them in `.env` with `chmod 600`.

```bash
pm2 start ecosystem.config.js    # start the app
pm2 status                       # list processes, CPU, memory, restarts
pm2 logs bloodbridge-api         # follow the logs (Ctrl+C to stop following)
pm2 monit                        # live dashboard in the terminal
pm2 restart bloodbridge-api      # stop and start (short downtime)
pm2 reload bloodbridge-api       # restart processes one by one (zero downtime in cluster mode)
pm2 stop bloodbridge-api         # stop it

pm2 startup                      # prints a sudo command; run it to start PM2 at boot
pm2 save                         # remember the current process list for the next boot
```

Logs grow forever unless you rotate them. Install the PM2 log rotation module:

```bash
pm2 install pm2-logrotate        # rotates logs daily and keeps a limited number of files
```

> **Warning:** Running Socket.IO in PM2 **cluster mode** (several processes) breaks connections unless you add two things: **sticky sessions**, so each client's polling requests reach the same process, and the **Redis adapter**, so an event emitted in one process reaches clients connected to another (Chapter 25, Real-Time Systems with WebSockets and Socket.IO). For NOX and BloodBridge, start with one process per server, and scale by adding the Redis adapter before adding processes.

### Keeping the app running: systemd

You can also use **systemd**, which is built into Ubuntu and supervises every service on the machine (Chapter 3, section 3.10).

```ini
# /etc/systemd/system/bloodbridge-api.service
[Unit]
Description=BloodBridge NestJS API
After=network-online.target postgresql.service
Wants=network-online.target

[Service]
Type=simple
User=deploy
WorkingDirectory=/home/deploy/apps/bloodbridge-api
EnvironmentFile=/home/deploy/apps/bloodbridge-api/.env
ExecStart=/home/deploy/.nvm/versions/node/v22.12.0/bin/node dist/main.js
Restart=always
RestartSec=5
KillSignal=SIGTERM
TimeoutStopSec=15
# Basic sandboxing: the service cannot write outside its folder or gain privileges
NoNewPrivileges=true
ProtectSystem=full
PrivateTmp=true

[Install]
WantedBy=multi-user.target
```

```bash
sudo systemctl daemon-reload                 # load the new unit file
sudo systemctl enable --now bloodbridge-api  # start now and at every boot
systemctl status bloodbridge-api             # is it running?
journalctl -u bloodbridge-api -f             # follow its logs
sudo systemctl restart bloodbridge-api       # restart after a deploy
```

> **Difference:** **PM2 vs systemd.** **PM2** is Node-specific, installed with npm, and gives you cluster mode, `pm2 reload` for zero-downtime restarts, memory-based restarts and a friendly `pm2 monit` dashboard. **systemd** is part of Linux, supervises any program (Node, Python, Go), writes logs to the journal and offers sandboxing options, but it runs one process per unit and has no built-in rolling reload. Choose PM2 for Node apps where you want easy reloads; choose systemd when you want one standard tool for everything on the machine, such as a FastAPI service run by `uvicorn` for ScamShield AI.

### A simple deploy script

Typing the same commands for every release invites mistakes. Put them in a script that stops at the first error (Chapter 3, section 3.14).

```bash
#!/usr/bin/env bash
# ~/apps/bloodbridge-api/deploy.sh: pull, build, migrate and reload
set -euo pipefail                 # stop on errors, unset variables and failed pipes

cd /home/deploy/apps/bloodbridge-api

echo "==> Fetching code"
git fetch --all --prune
git checkout main
git pull --ff-only               # refuse to deploy if history has diverged

echo "==> Installing and building"
npm ci
npx prisma generate
npm run build

echo "==> Running migrations"
npx prisma migrate deploy

echo "==> Reloading the app"
pm2 reload ecosystem.config.js --update-env

echo "==> Health check"
sleep 3
curl --fail --silent http://127.0.0.1:3000/api/health && echo " OK"
```

```bash
chmod +x deploy.sh
./deploy.sh
```

Section 35.15 improves this into a release-folder layout that makes rollbacks instant, and Chapter 34 shows how GitHub Actions can run it over SSH on every push to `main`.

> **In one line:** On a VPS you install Node with nvm, keep secrets in a `chmod 600` `.env`, build and migrate with a script, and let PM2 or systemd keep the process alive.

## 35.8 Nginx as a reverse proxy

Your NestJS app listens on `127.0.0.1:3000`, which the internet cannot reach. **Nginx** (pronounced "engine-x") listens on ports 80 and 443 and forwards requests to it. A server that receives requests from clients and forwards them to other servers is called a **reverse proxy**.

> **The problem it solved:** In the early 2000s, popular web servers such as Apache typically used a process or thread per connection, which used a lot of memory when thousands of slow clients were connected at once (the "C10K problem", Chapter 22). **Igor Sysoev** wrote Nginx to solve this for the Russian portal Rambler and released it publicly in 2004. Nginx uses an event-driven design: a few worker processes each handle thousands of connections. It became the standard front door for web apps: it serves static files fast, terminates HTTPS, compresses responses and forwards dynamic requests to application servers such as Node.js, Python and PHP.

> **Analogy:** In the restaurant, Nginx is the doorman. Guests (requests) never walk into the kitchen. The doorman checks them, sends `api.bloodbridge.pk` guests to the NestJS kitchen, sends `bloodbridge.pk` guests to the display counter of ready-made dishes (static files), and turns away anyone who does not belong.

### What a reverse proxy gives you

```text
  Client (Flutter app, browser)
     │  https://api.bloodbridge.pk/api/donors
     ▼
  ┌──────────────────────── Nginx :443 ─────────────────────────┐
  │ 1. TLS: decrypts HTTPS (the certificate lives here)         │
  │ 2. Chooses a server block by host name (server_name)        │
  │ 3. Chooses a location by path (/socket.io/, /, /static/)    │
  │ 4. Adds headers: X-Forwarded-For, X-Forwarded-Proto         │
  │ 5. Limits: body size, timeouts, rate limits                 │
  │ 6. Compresses responses (gzip)                              │
  └──────────────────────────────┬──────────────────────────────┘
                                 │ plain HTTP on the same machine
                                 ▼
                       NestJS on 127.0.0.1:3000
```

> **Difference:** **reverse proxy vs forward proxy.** A **forward proxy** acts for **clients**: an office proxy that sends employees' requests out to the internet, hiding who they are. A **reverse proxy** acts for **servers**: it receives requests from the internet and forwards them to the right internal app, hiding how many servers there are and where they run. Nginx, Caddy, Traefik, Cloudflare and cloud load balancers are all reverse proxies.

### Installing Nginx

```bash
sudo apt install -y nginx
sudo systemctl enable --now nginx
curl -I http://localhost          # should show "HTTP/1.1 200 OK" and "Server: nginx"
```

Visit `http://203.0.113.10` in the browser and you should see the "Welcome to nginx!" page.

### How Nginx configuration is organised on Ubuntu

```text
/etc/nginx/
├── nginx.conf              main file: worker settings, gzip, includes the rest
├── conf.d/                 extra http-level snippets (*.conf are included)
├── sites-available/        one file per site; written by you
│   ├── default             the welcome page
│   └── bloodbridge-api     your API site
├── sites-enabled/          symlinks to the sites that are switched on
│   └── bloodbridge-api -> ../sites-available/bloodbridge-api
└── snippets/               reusable pieces you can include
/var/log/nginx/
├── access.log              one line per request
└── error.log               errors: upstream down, bad config, timeouts
```

The configuration is made of **directives** (`name value;`) grouped into **blocks** (`name { ... }`). The main nesting is `http` → `server` (one per site, chosen by `server_name`) → `location` (chosen by the request path).

### A full configuration for a NestJS API with Socket.IO

First, define once for the whole server how to set the `Connection` header for WebSocket upgrades. A `map` must live at the `http` level, so put it in `conf.d`:

```nginx
# /etc/nginx/conf.d/websocket-upgrade.conf
# If the client sent "Upgrade: websocket", forward "Connection: upgrade";
# otherwise forward "Connection: close".
map $http_upgrade $connection_upgrade {
    default upgrade;
    ''      close;
}
```

Then the site itself:

```nginx
# /etc/nginx/sites-available/bloodbridge-api
server {
    listen 80;
    listen [::]:80;                       # IPv6
    server_name api.bloodbridge.pk;

    # Maximum request body size (uploads of donor documents, for example)
    client_max_body_size 10m;

    # Separate log files per site make debugging easier
    access_log /var/log/nginx/bloodbridge-api.access.log;
    error_log  /var/log/nginx/bloodbridge-api.error.log;

    # Socket.IO: long-lived WebSocket connections
    location /socket.io/ {
        proxy_pass http://127.0.0.1:3000;
        proxy_http_version 1.1;                          # WebSockets need HTTP/1.1
        proxy_set_header Upgrade $http_upgrade;          # pass the upgrade request on
        proxy_set_header Connection $connection_upgrade; # from the map above
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_read_timeout 3600s;                        # keep idle sockets open for an hour
        proxy_send_timeout 3600s;
        proxy_buffering off;                             # send events immediately
    }

    # Everything else: the REST API
    location / {
        proxy_pass http://127.0.0.1:3000;
        proxy_http_version 1.1;
        proxy_set_header Host $host;                     # the original host name
        proxy_set_header X-Real-IP $remote_addr;         # the client's real IP
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;      # http or https
        proxy_connect_timeout 5s;
        proxy_read_timeout 60s;
    }
}
```

| Directive | What it does |
|---|---|
| `listen 80;` | Accept connections on port 80 (IPv4); `[::]:80` is IPv6 |
| `server_name` | Which host names this block answers; Nginx matches it against the `Host` header |
| `client_max_body_size` | Largest request body allowed; the default is 1 MB, so uploads larger than that fail with `413` |
| `location /socket.io/` | Matches paths starting with `/socket.io/`, the default Socket.IO path |
| `proxy_pass` | Where to forward the request |
| `proxy_http_version 1.1` | Use HTTP/1.1 to the app; needed for WebSocket upgrades and keep-alive |
| `Upgrade` and `Connection` headers | Nginx does not forward these hop-by-hop headers by default; without them the WebSocket handshake fails |
| `X-Forwarded-For` / `X-Forwarded-Proto` | Tell the app the client's real IP and whether the original request used HTTPS |
| `proxy_read_timeout` | How long Nginx waits for data from the app; the default 60 s would close idle sockets |
| `proxy_buffering off` | Pass data through immediately instead of collecting it first |

Enable the site, test the configuration and reload:

```bash
sudo ln -s /etc/nginx/sites-available/bloodbridge-api /etc/nginx/sites-enabled/
sudo rm /etc/nginx/sites-enabled/default   # remove the welcome page
sudo nginx -t                              # test syntax; ALWAYS run before reloading
sudo systemctl reload nginx                # apply without dropping connections
```

> **Difference:** **`systemctl reload nginx` vs `systemctl restart nginx`.** **Reload** tells Nginx to read the new configuration and start new workers while old workers finish their current requests, so no connection is dropped; if the new configuration is invalid, Nginx keeps the old one. **Restart** stops Nginx completely and starts it again, which drops every open connection, including all Socket.IO clients. Use `nginx -t` and then `reload` for configuration changes.

> **Common mistake:** Socket.IO connects but keeps falling back to long polling, or WebSocket connections fail with a `400` error, when going through Nginx. The `Upgrade` and `Connection` headers were not forwarded, or `proxy_http_version 1.1` is missing. Copy the `/socket.io/` block above exactly. If a socket connects and then disconnects after exactly 60 seconds of silence, `proxy_read_timeout` is too short for your ping interval.

### Telling NestJS it is behind a proxy

Behind Nginx, every request seems to come from `127.0.0.1`. Express (which NestJS uses by default) can trust the `X-Forwarded-*` headers from the proxy, so `req.ip` and rate limiting use the client's real IP:

```typescript
// src/main.ts (excerpt)
import { NestFactory } from '@nestjs/core';
import { NestExpressApplication } from '@nestjs/platform-express';
import { AppModule } from './app.module';

async function bootstrap() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule);
  app.set('trust proxy', 1); // trust exactly one proxy hop: our Nginx
  app.enableShutdownHooks();
  await app.listen(Number(process.env.PORT ?? 3000), '127.0.0.1'); // only Nginx can reach it
}
bootstrap();
```

> **Warning:** Only trust proxy headers when a proxy you control is really in front. If the app is reachable directly and trusts `X-Forwarded-For`, an attacker can send a fake header and appear to come from any IP, bypassing IP-based rate limits.

### Serving a frontend from the same server

For a Next.js app run with `next start` (or the standalone output from Chapter 33) on port 3001, add another server block that proxies to it. For a purely static site, such as a Flutter web build or a Next.js static export, Nginx serves the files directly:

```nginx
# /etc/nginx/sites-available/bloodbridge-web
server {
    listen 80;
    listen [::]:80;
    server_name bloodbridge.pk www.bloodbridge.pk;

    root /var/www/bloodbridge-web;     # output of `flutter build web` or `next build` export
    index index.html;

    # Long cache for files whose names contain a content hash
    location ~* \.(?:js|css|woff2|png|jpg|jpeg|webp|svg|ico)$ {
        expires 1y;
        add_header Cache-Control "public, immutable";
        try_files $uri =404;
    }

    # Single-page app fallback: unknown paths return index.html
    location / {
        try_files $uri $uri/ /index.html;
    }
}
```

### Useful extras

```nginx
# Inside the server block: basic security headers
add_header X-Content-Type-Options "nosniff" always;
add_header Referrer-Policy "strict-origin-when-cross-origin" always;
add_header X-Frame-Options "DENY" always;
```

```nginx
# Rate limiting: define a zone at http level (conf.d/ratelimit.conf) ...
limit_req_zone $binary_remote_addr zone=login:10m rate=5r/m;
```

```nginx
# ... and apply it to one location inside the server block
location /api/auth/login {
    limit_req zone=login burst=5 nodelay;   # 5 login attempts per minute per IP
    proxy_pass http://127.0.0.1:3000;
    proxy_set_header Host $host;
    proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
    proxy_set_header X-Forwarded-Proto $scheme;
}
```

Reading the logs when something breaks:

```bash
sudo tail -f /var/log/nginx/bloodbridge-api.error.log
sudo tail -f /var/log/nginx/bloodbridge-api.access.log | grep " 50[0-9] "
```

| Error the client sees | Usual cause |
|---|---|
| **502 Bad Gateway** | Nginx could not reach the app: it is not running, crashed, or listens on a different port |
| **504 Gateway Timeout** | The app accepted the request but did not answer within `proxy_read_timeout` |
| **413 Request Entity Too Large** | The upload is bigger than `client_max_body_size` |
| **404 from Nginx** (an HTML page that says nginx) | No `server_name` or `location` matched, or a static file is missing |

> **Tip:** **Caddy** is a newer web server that obtains and renews HTTPS certificates automatically with a two-line configuration (`api.bloodbridge.pk { reverse_proxy 127.0.0.1:3000 }`), and proxies WebSockets without extra headers. Learn Nginx because you will meet it everywhere, but Caddy is a fine choice for your own servers.

> **In one line:** Nginx is the front door of a VPS: it terminates HTTPS, picks a site by host name and a location by path, and forwards requests, including WebSocket upgrades, to apps listening only on localhost.

## 35.9 HTTPS with Let's Encrypt and Certbot

**HTTPS** is HTTP inside an encrypted **TLS** connection (Chapter 2, How the Internet and the Web Work). To use it, your server needs a **certificate**: a file, signed by a trusted **certificate authority** (CA), that proves the server really owns the domain. Browsers mark plain HTTP sites as "Not secure", Android blocks plain HTTP traffic from apps by default, and service workers, geolocation and many other browser features only work on HTTPS. In production, HTTPS is required.

> **The problem it solved:** For years, certificates cost money and had to be requested, installed and renewed by hand, so many sites stayed on plain HTTP and certificates often expired unnoticed. **Let's Encrypt**, run by the non-profit Internet Security Research Group (ISRG) with backing from organisations including Mozilla and the Electronic Frontier Foundation, began issuing free certificates to the public in 2015. Its **ACME** protocol lets software prove domain ownership and obtain or renew a certificate automatically. **Certbot**, maintained by the EFF, is the most common ACME client. Free, automatic certificates are the main reason most of the web now uses HTTPS.

### How Let's Encrypt checks that you own the domain

```text
  1. Certbot on your server: "I want a certificate for api.bloodbridge.pk"
  2. Let's Encrypt: "Put this random token at
     http://api.bloodbridge.pk/.well-known/acme-challenge/<token>"
  3. Certbot places the token (Nginx serves it on port 80)
  4. Let's Encrypt fetches the URL over the internet
  5. Token matches ──► certificate issued, valid for a limited time
  6. Certbot installs it and renews it automatically before it expires
```

This is the **HTTP-01 challenge**. It needs two things to be true **before** you run Certbot: the domain's DNS `A` record already points to this server (section 35.10), and port 80 is open in the firewall.

> **Difference:** **HTTP-01 vs DNS-01 challenge.** In **HTTP-01**, Let's Encrypt downloads a token from your server on port 80; it is the easiest and works for normal host names. In **DNS-01**, you prove ownership by creating a `TXT` record in DNS; it works even when the server is not reachable from the internet, and it is the only way to get a **wildcard** certificate such as `*.bloodbridge.pk`. DNS-01 usually needs an API token for your DNS provider so renewals can be automated.

### Getting a certificate

```bash
sudo apt install -y certbot python3-certbot-nginx   # Certbot and its Nginx plugin
sudo certbot --nginx -d api.bloodbridge.pk          # obtain and install
# For the website, request both names on one certificate:
sudo certbot --nginx -d bloodbridge.pk -d www.bloodbridge.pk
```

> **Note:** The Certbot website recommends installing Certbot with **snap** (`sudo snap install --classic certbot`) to always get the newest version. The Ubuntu `apt` package works well too. Use one method, not both.

Certbot asks for an email address and whether to redirect HTTP to HTTPS (choose **redirect**). It then edits your Nginx site file. After it finishes, the server block looks like this:

```nginx
# /etc/nginx/sites-available/bloodbridge-api (after Certbot)
server {
    server_name api.bloodbridge.pk;
    client_max_body_size 10m;

    location /socket.io/ {
        # ... unchanged from section 35.8 ...
        proxy_pass http://127.0.0.1:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection $connection_upgrade;
        proxy_set_header Host $host;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_read_timeout 3600s;
    }

    location / {
        proxy_pass http://127.0.0.1:3000;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }

    listen [::]:443 ssl ipv6only=on; # managed by Certbot
    listen 443 ssl; # managed by Certbot
    ssl_certificate /etc/letsencrypt/live/api.bloodbridge.pk/fullchain.pem; # managed by Certbot
    ssl_certificate_key /etc/letsencrypt/live/api.bloodbridge.pk/privkey.pem; # managed by Certbot
    include /etc/letsencrypt/options-ssl-nginx.conf; # managed by Certbot
    ssl_dhparam /etc/letsencrypt/ssl-dhparams.pem; # managed by Certbot
}

server {
    if ($host = api.bloodbridge.pk) {
        return 301 https://$host$request_uri;   # redirect HTTP to HTTPS
    } # managed by Certbot

    listen 80;
    listen [::]:80;
    server_name api.bloodbridge.pk;
    return 404; # managed by Certbot
}
```

| File | What it is |
|---|---|
| `fullchain.pem` | Your certificate plus the CA's intermediate certificate; sent to every client |
| `privkey.pem` | The **private key**; never share it, never copy it off the server |
| `options-ssl-nginx.conf` | Certbot's recommended TLS versions and ciphers |
| `ssl-dhparams.pem` | Parameters for some key exchange methods |

> **Tip:** To enable HTTP/2, add `http2` to the `listen 443 ssl` lines (`listen 443 ssl http2;`) on Nginx versions before 1.25.1, which includes the version Ubuntu 24.04 ships. On Nginx 1.25.1 and later, use the separate directive `http2 on;` instead. Check your version with `nginx -v`.

### Automatic renewal

Let's Encrypt certificates are short-lived on purpose (90 days at the time of writing, with plans to make them shorter), so renewal must be automatic. The Certbot package installs a systemd timer that tries twice a day and renews certificates close to expiry.

```bash
systemctl list-timers | grep certbot     # the renewal timer should be listed
sudo certbot renew --dry-run             # simulate a renewal; fix any error it shows
sudo certbot certificates                # list certificates and their expiry dates
```

> **Common mistake:** Closing port 80 in the firewall "because we only use HTTPS". Renewal with the HTTP-01 challenge needs port 80, so three months later the certificate expires, every app and browser shows a security error, and the Flutter app stops working. Keep port 80 open; Nginx redirects it to HTTPS anyway. Add an uptime monitor that alerts on certificate expiry (section 35.16).

> **Looking ahead:** Certificate lifetimes keep getting shorter. Major browsers stopped trusting new public certificates valid for more than about 13 months in 2020, and the CA/Browser Forum, the group of browser makers and certificate authorities that sets the rules, has agreed to cut the maximum lifetime further in steps over the next few years. Let's Encrypt has also announced certificates that last only days. Expect a world where renewing certificates by hand is simply not possible. What to learn now: make renewal automatic, test it with `certbot renew --dry-run` and set up a monitor that warns you before any certificate expires.

### HSTS

**HSTS** (HTTP Strict Transport Security) is a response header that tells browsers "only ever use HTTPS for this domain, for the next N seconds". After the first visit, a browser will not even try plain HTTP, which protects users on hostile networks.

```nginx
# Inside the HTTPS server block, once HTTPS works reliably
add_header Strict-Transport-Security "max-age=31536000; includeSubDomains" always;
```

> **Warning:** HSTS is hard to undo. Once browsers have seen it, they refuse plain HTTP for the whole `max-age` period. Turn it on only when HTTPS works on the domain **and every subdomain** if you use `includeSubDomains`. Start with a short `max-age` such as 300 seconds, then increase it.

> **Real-world example:** **ScamShield AI** has a Flutter app that sends suspicious messages to a FastAPI service. On a VPS, `uvicorn` runs the API on `127.0.0.1:8000` under systemd, Nginx proxies `api.scamshield.pk` to it, and Certbot provides the certificate. The Flutter app only uses `https://` URLs, so messages users paste, which may contain their phone numbers and bank names, are encrypted all the way to the server.

> **In one line:** Let's Encrypt gives free certificates to anyone who proves domain ownership; Certbot obtains them, edits Nginx and renews them automatically, as long as DNS points to the server and port 80 stays open.

> **From the past:** On 30 September 2021 an old root certificate called **DST Root CA X3** expired. Let's Encrypt had relied on it in its early years so that its certificates would be trusted on older devices while its own root, ISRG Root X1, spread into operating systems. Let's Encrypt announced the change well in advance, but on the day many older phones, smart TVs and servers with outdated certificate stores or old OpenSSL versions started rejecting perfectly valid certificates, and some API clients stopped working. The lesson for you: HTTPS depends on the trust store of every client, not only on your server, so keep your servers' CA certificates updated and test your API from the oldest devices you support.

## 35.10 Domains and DNS setup

A **domain name** such as `bloodbridge.pk` is a human-friendly name. Computers connect using **IP addresses** such as `203.0.113.10`. **DNS** (Domain Name System) is the global, distributed directory that turns names into addresses (Chapter 2 explains the lookup process in detail). In the restaurant analogy, DNS is the listing in the city directory that tells people which street the restaurant is on.

> **The problem it solved:** In the early ARPANET, every computer had a single file, `HOSTS.TXT`, listing every host name and its address, copied regularly from a central server at Stanford Research Institute. As the network grew, the file became too big and changed too often. **Paul Mockapetris** designed DNS in 1983 as a hierarchy: root servers know who runs `.pk` and `.com`, those servers know who runs `bloodbridge.pk`, and the owner of `bloodbridge.pk` answers for its own names. Your `/etc/hosts` file is a living remnant of the old system.

### Registrar, registry and DNS host

| Role | What it does | Examples |
|---|---|---|
| **Registry** | Runs a top-level domain (`.com`, `.pk`, `.dev`) | Verisign for `.com`, PKNIC for `.pk`, Google Registry for `.dev` |
| **Registrar** | Sells you a domain and records you as its owner | Namecheap, Cloudflare Registrar, Porkbun, GoDaddy, local `.pk` resellers |
| **DNS host** (authoritative name servers) | Answers questions about your domain's records | Your registrar's DNS, Cloudflare DNS, AWS Route 53, Vercel DNS |

You can buy a domain at one company and host its DNS at another. You do this by changing the domain's **name servers** (`NS` records) at the registrar to the DNS host's name servers.

> **Difference:** **registrar vs DNS host.** The **registrar** is where you **own** the domain; you renew it there every year and can transfer it. The **DNS host** is where you **edit the records** that say where the domain points. They are often the same company, but they do not have to be. Many developers keep the registrar and move DNS hosting to Cloudflare for its fast DNS, free proxy and good API.

### The DNS records you will use

| Record | Points a name to | Example | Use it for |
|---|---|---|---|
| **A** | An IPv4 address | `api.bloodbridge.pk  A  203.0.113.10` | A VPS, a load balancer IP, Vercel's apex IP |
| **AAAA** | An IPv6 address | `api.bloodbridge.pk  AAAA  2001:db8::10` | The same, over IPv6 |
| **CNAME** | Another host name (an alias) | `www  CNAME  cname.vercel-dns.com.` | Platforms that give you a host name (Vercel, Render, Railway) |
| **MX** | Mail servers, with a priority | `@  MX  10 mail.provider.example.` | Receiving email for `@bloodbridge.pk` |
| **TXT** | Any text | `@  TXT  "v=spf1 include:_spf.google.com ~all"` | Domain verification, SPF, DKIM, DMARC, ACME DNS challenges |
| **CAA** | Which CAs may issue certificates | `@  CAA  0 issue "letsencrypt.org"` | Stopping other CAs from issuing certificates for your domain |
| **NS** | The name servers for a zone | `bloodbridge.pk  NS  ns1.dnshost.example.` | Delegating the domain (or a subdomain) to a DNS host |

In DNS dashboards, `@` means the domain itself (the **apex** or **root**, such as `bloodbridge.pk`), and a name such as `api` means the subdomain `api.bloodbridge.pk`.

> **Difference:** **A record vs CNAME record.** An **A** record maps a name **directly to an IP address**. A **CNAME** maps a name **to another name**, and the resolver then looks up that name's address. Use a CNAME when a platform gives you a host name, because the platform can change its IP addresses without you editing anything. The DNS standard does not allow a CNAME at the apex (`bloodbridge.pk`) alongside other records, so for the apex you use the A record the platform provides, or your DNS host's "CNAME flattening" or `ALIAS` feature, which Cloudflare and Route 53 offer.

### TTL and propagation

Every record has a **TTL** (time to live) in seconds: how long resolvers around the world may cache the answer. With a TTL of 3600, a change may take up to an hour to be seen everywhere. People call this delay **propagation**, although really it is caches expiring.

> **Tip:** A day before moving a domain to a new server, lower the TTL of its records to 300 seconds (5 minutes). After the move, when everything works, raise it again. If something goes wrong during the move, you can switch back within minutes instead of hours.

### Checking DNS from the terminal

```bash
dig api.bloodbridge.pk                 # full answer, including TTL
dig +short api.bloodbridge.pk          # just the IP address
dig +short www.pillpoint.pk CNAME      # just the CNAME target
dig +short bloodbridge.pk NS           # which name servers answer for the domain
dig +short bloodbridge.pk TXT          # verification and email records
dig @1.1.1.1 +short api.bloodbridge.pk # ask Cloudflare's public resolver directly
nslookup api.bloodbridge.pk            # an older tool, also available on Windows
```

### A complete DNS setup for BloodBridge

```text
  bloodbridge.pk zone (DNS hosted at Cloudflare)

  Name     Type    Value                          Purpose
  ───────  ──────  ─────────────────────────────  ──────────────────────
  @        A       76.76.21.21 (from Vercel)      website on Vercel
  www      CNAME   cname.vercel-dns.com.          website on Vercel
  api      A       203.0.113.10                   NestJS on the VPS
  staging  A       203.0.113.20                   staging VPS
  cdn      CNAME   (R2 custom domain target)      files from Cloudflare R2
  @        MX      (from the email provider)      receive email
  @        TXT     "v=spf1 include:... ~all"      SPF for sending email
  @        CAA     0 issue "letsencrypt.org"      only Let's Encrypt
```

> **Note:** The Vercel IP address shown above is only an example of the kind of value you will see. Always copy the exact records Vercel, Render or Railway shows in its dashboard for your project.

### Cloudflare's proxy

When your DNS is on Cloudflare, each `A` or `CNAME` record has a **proxy** switch (an orange cloud). When it is on, DNS returns Cloudflare's IP addresses instead of yours, and all traffic passes through Cloudflare's network first. You get a CDN, caching, protection from DDoS attacks (floods of traffic designed to take a site down) and the ability to hide your server's real IP. WebSockets work through the proxy.

> **Common mistake:** Turning on Cloudflare's proxy with the SSL/TLS mode set to **Flexible**. Cloudflare then talks to your server over plain HTTP, while your Nginx redirects HTTP to HTTPS, which creates an endless redirect loop ("too many redirects"). Use **Full (strict)** mode, which requires a valid certificate on your server, such as the one from Certbot.

> **Tip:** Email to and from your domain needs three `TXT`-based records to avoid the spam folder: **SPF** (which servers may send email for the domain), **DKIM** (a signature that proves an email was not changed), and **DMARC** (what receivers should do with emails that fail the checks). Your email provider (Google Workspace, Zoho, Resend, Postmark) gives you the exact values. Set these up before BloodBridge sends its first "your blood request was matched" email.

> **In one line:** DNS records point names at servers: `A` for IP addresses, `CNAME` for platform host names, `MX` and `TXT` for email and verification, and the TTL decides how long old answers are cached.

> **From the past:** On 21 October 2016 **Dyn**, a company that answered DNS queries for many large websites, was hit by waves of junk traffic from the **Mirai** botnet, a network of hacked home devices such as cameras and routers. For several hours many people, mostly in the United States, could not reach Twitter, Netflix, Reddit, GitHub and other sites. Those sites' own servers were running normally, but browsers could not turn their names into IP addresses. Afterwards many companies added a second DNS provider, so that the failure of one provider could not take them offline. The lesson for you: DNS is part of your uptime, so host it with a reliable provider, consider a second provider for important domains, and keep it separate from the systems it points to.

## 35.11 Object storage and CDNs

User uploads, such as Pillpoint's pharmacy photos, BloodBridge's donor documents or ScamShield AI's screenshots, should **not** be stored on your API server's disk. If you add a second server, it cannot see the first server's files. If you redeploy a container or the platform replaces your instance, the files can disappear. If the disk fills up, the API crashes. The answer is **object storage**.

> **The problem it solved:** Before object storage, storing files at scale meant buying disks, setting up shared network file systems and replicating data between data centres. In March 2006, Amazon launched **S3** (Simple Storage Service), one of the first AWS services: an API where you `PUT` a file under a name and `GET` it back, with the provider handling durability and capacity. The S3 API became an unofficial standard. Today Cloudflare R2, Google Cloud Storage (through its interoperability mode), Backblaze B2, DigitalOcean Spaces, Supabase Storage and the self-hosted MinIO all speak an S3-compatible API, so the same code works with any of them.

### How object storage works

```text
  Bucket: pillpoint-uploads          (a top-level container, unique name)
  │
  ├── pharmacies/42/storefront.webp   ◄── each file is an OBJECT
  ├── pharmacies/42/licence.pdf           with a KEY (its full name),
  └── pharmacies/97/storefront.webp       the bytes, and METADATA
                                          (content type, size, custom tags)
```

- A **bucket** holds objects. There are no real folders: `pharmacies/42/` is just part of the key, shown as a folder by dashboards.
- Objects are written whole and replaced whole; you do not edit the middle of a file.
- A bucket is **private by default**. You make files readable with a public bucket, a CDN in front, or **presigned URLs**.

> **Difference:** **object storage vs block storage vs file storage.** **Block storage** is a virtual disk attached to one server (AWS EBS, a VPS volume); fast, but only one machine uses it at a time. **File storage** is a shared network file system several servers can mount (AWS EFS, NFS). **Object storage** is an HTTP API for whole files (S3, R2); unlimited in size, very durable, reachable from anywhere, and the right place for uploads, backups and static assets.

### S3 vs Cloudflare R2

| | **AWS S3** | **Cloudflare R2** |
|---|---|---|
| API | The original S3 API | S3-compatible API |
| Storage price | Pay per GB per month | Pay per GB per month (similar range) |
| Egress (download) fees | Yes, you pay for data transferred out to the internet | **No egress fees** |
| Region | You choose a region, such as `eu-central-1` | `auto`; Cloudflare places data for you |
| Integrations | Everything in AWS (Lambda triggers, CloudFront, IAM) | Cloudflare CDN, Workers, custom domains |
| Free tier | Limited, mostly for new accounts | A free monthly allowance |

**Egress** means data leaving the provider's network to the internet, which happens every time a user downloads a file. For a media-heavy app, egress can cost more than storage. This is the main reason many small projects choose R2.

### Uploading directly from the client with presigned URLs

The worst design sends every upload through your API: the API receives 8 MB, holds it in memory, then sends it to S3. A better design lets the client upload **directly** to object storage, using a short-lived URL that your API signs.

```text
  Flutter / Next.js                NestJS API                  R2 / S3
       │                               │                          │
       │ 1. POST /uploads/presign      │                          │
       │    {fileName, contentType}    │                          │
       │──────────────────────────────►│                          │
       │                               │ 2. check auth, type,     │
       │                               │    size; build key;      │
       │                               │    sign a PUT URL        │
       │ 3. { uploadUrl, key }         │    (valid 5 minutes)     │
       │◄──────────────────────────────│                          │
       │                                                          │
       │ 4. PUT uploadUrl  (the file bytes go straight to R2)     │
       │─────────────────────────────────────────────────────────►│
       │                                                          │
       │ 5. POST /pharmacies/42/photo { key }  (save key in DB)   │
       │──────────────────────────────►│                          │
```

A **presigned URL** contains a signature made with your secret key. Anyone holding the URL can perform exactly one action (here, upload one object with one key) until it expires. The secret key itself never leaves the server.

Install the AWS SDK v3 packages, which work with S3 and R2:

```bash
npm install @aws-sdk/client-s3 @aws-sdk/s3-request-presigner
```

```typescript
// src/uploads/storage.service.ts
import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { GetObjectCommand, PutObjectCommand, S3Client } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import { randomUUID } from 'node:crypto';

@Injectable()
export class StorageService {
  private readonly s3: S3Client;
  private readonly bucket: string;

  constructor(config: ConfigService) {
    this.bucket = config.getOrThrow<string>('S3_BUCKET');
    this.s3 = new S3Client({
      region: config.get<string>('S3_REGION') ?? 'auto', // 'auto' for R2, e.g. 'eu-central-1' for S3
      // For R2: https://<ACCOUNT_ID>.r2.cloudflarestorage.com ; leave undefined for AWS S3
      endpoint: config.get<string>('S3_ENDPOINT'),
      credentials: {
        accessKeyId: config.getOrThrow<string>('S3_ACCESS_KEY_ID'),
        secretAccessKey: config.getOrThrow<string>('S3_SECRET_ACCESS_KEY'),
      },
    });
  }

  /** Returns a URL the client can PUT one file to, valid for 5 minutes. */
  async createUploadUrl(pharmacyId: number, contentType: string) {
    const extension = contentType === 'image/png' ? 'png' : 'webp';
    const key = `pharmacies/${pharmacyId}/${randomUUID()}.${extension}`; // never trust client names
    const command = new PutObjectCommand({
      Bucket: this.bucket,
      Key: key,
      ContentType: contentType, // the client must send the same Content-Type header
    });
    const uploadUrl = await getSignedUrl(this.s3, command, { expiresIn: 300 });
    return { uploadUrl, key };
  }

  /** Returns a temporary download link for a private object. */
  async createDownloadUrl(key: string) {
    const command = new GetObjectCommand({ Bucket: this.bucket, Key: key });
    return getSignedUrl(this.s3, command, { expiresIn: 600 });
  }
}
```

```typescript
// src/uploads/uploads.controller.ts
import { BadRequestException, Body, Controller, Post, UseGuards } from '@nestjs/common';
import { IsIn, IsInt } from 'class-validator';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { StorageService } from './storage.service';

class PresignDto {
  @IsInt()
  pharmacyId!: number;

  @IsIn(['image/webp', 'image/png']) // allow-list of file types
  contentType!: string;
}

@Controller('uploads')
@UseGuards(JwtAuthGuard) // only logged-in users may ask for upload URLs
export class UploadsController {
  constructor(private readonly storage: StorageService) {}

  @Post('presign')
  async presign(@Body() dto: PresignDto) {
    if (!dto.pharmacyId) throw new BadRequestException('pharmacyId is required');
    // In a real app, also check that the user owns this pharmacy.
    return this.storage.createUploadUrl(dto.pharmacyId, dto.contentType);
  }
}
```

The client then uploads the bytes with a plain HTTP `PUT`:

```typescript
// In a Next.js client component
async function uploadPhoto(file: File, pharmacyId: number, token: string) {
  const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/uploads/presign`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    body: JSON.stringify({ pharmacyId, contentType: file.type }),
  });
  const { uploadUrl, key } = await res.json();

  // Upload straight to R2/S3; the API server never sees the file bytes
  await fetch(uploadUrl, { method: 'PUT', headers: { 'Content-Type': file.type }, body: file });
  return key; // send this key to the API to save it on the pharmacy record
}
```

> **Note:** A browser uploading directly to a bucket triggers a CORS check (Chapter 2). Add a CORS rule on the bucket that allows `PUT` from your site's origin, such as `https://pillpoint.pk`. Without it, the upload fails in the browser even though the URL is valid. Flutter apps on Android and iOS do not apply CORS.

> **Warning:** Never make a bucket that holds private documents public, and never ship storage access keys inside a Flutter or browser app. Leaked keys let anyone read, overwrite or delete every object, and download terabytes at your expense. Give the API's keys the narrowest permissions possible (one bucket, only the actions it needs), and use presigned URLs for clients.

### CDNs

A **CDN** (content delivery network) is a network of servers in many cities that cache copies of your files. A user in Karachi downloads the pharmacy photo from a nearby CDN server instead of from a bucket in Frankfurt.

```text
  User in Karachi ──► CDN edge (nearby)
                         │
                 cached? ├── yes ──► return it in a few ms
                         │
                         └── no ──► fetch from the ORIGIN
                                    (R2 bucket, S3, your Nginx),
                                    store a copy, return it
```

Examples: Cloudflare, AWS CloudFront, Google Cloud CDN, Azure Front Door, Fastly, and the CDN built into Vercel.

What the CDN caches, and for how long, is controlled by the **`Cache-Control`** header sent by the origin:

| Header value | Meaning | Use it for |
|---|---|---|
| `public, max-age=31536000, immutable` | Anyone may cache it for a year; it never changes | Files with a content hash in the name: `main.3f9a2c.js`, `photo-<uuid>.webp` |
| `public, max-age=60, s-maxage=600` | Browsers cache 1 minute, shared caches (CDNs) 10 minutes | Public API responses that change slowly |
| `no-cache` | Cache it, but check with the origin before every use | HTML pages that must update quickly |
| `private, no-store` | Never store it anywhere | Responses with personal data, such as a donor's profile |

> **Common mistake:** Uploading a new file under the same name, `logo.png`, and seeing the old one for days. Browsers and the CDN cached it under its URL. Use **unique names** for changing content (a hash or UUID in the key, as in the code above), or **purge** the CDN cache after the change. Next.js and Vite already put content hashes in their JavaScript and CSS file names for this reason.

> **Real-world example:** The **portfolio site** on Vercel needs none of this for its own images: `next/image` and Vercel's CDN resize and cache `public/willaye.jpg` and `willaye-cutout.webp` automatically. **Pillpoint**, however, has thousands of pharmacy photos uploaded by users. They go to an R2 bucket via presigned URLs, are served from `https://cdn.pillpoint.pk` (an R2 custom domain behind Cloudflare's CDN), and the database stores only the object key.

> **In one line:** Put user files in object storage, let clients upload directly with short-lived presigned URLs, and serve them through a CDN with cache headers that match how often they change.

## 35.12 The big cloud providers

Three companies run most of the world's public cloud: **Amazon Web Services (AWS)**, **Google Cloud Platform (GCP)** and **Microsoft Azure**. Each offers hundreds of services, but a full-stack developer uses perhaps fifteen of them. Once you understand the categories, the names are just vocabulary.

> **The problem it solved:** Before the public cloud, launching an app meant buying servers, waiting weeks for delivery and paying for capacity you needed on your busiest day. Amazon had built internal infrastructure for its shop and in 2006 began renting it out: S3 for storage in March and EC2 (Elastic Compute Cloud) for virtual machines in August. You could now rent a server by the hour with an API call. Google launched App Engine in 2008 and grew it into Google Cloud. Microsoft announced Windows Azure in 2008 and launched it in 2010, later renaming it Microsoft Azure. Renting infrastructure by the hour made it possible for a single developer to run a global application.

### Regions and availability zones

```text
  Region: eu-central-1 (Frankfurt)           a geographic area
  ├── Availability Zone eu-central-1a        one or more separate
  ├── Availability Zone eu-central-1b        data centres, with their
  └── Availability Zone eu-central-1c        own power and network
```

A **region** is a geographic location. An **availability zone** (AZ) is an isolated data centre (or group of them) inside a region. Spreading servers and database replicas across several AZs keeps the app running if one data centre loses power. Choosing a region near your users reduces latency; choosing one region for everything reduces cost and complexity.

> **Note:** AWS, Google Cloud and Azure all have regions in the Middle East and South Asia (for example, AWS Mumbai `ap-south-1` and Bahrain `me-south-1`). For users in Pakistan, a region in Mumbai, the Gulf or Europe usually gives acceptable latency. Measure from where your users are before deciding.

> **From the past:** On 28 February 2017 a large part of **Amazon S3** in the `us-east-1` region (Northern Virginia) stopped working for about four hours. An engineer debugging a slow billing system ran a command to remove a small number of servers, but one input was entered incorrectly and a much larger set was removed, including systems S3 needed to work at all. Many websites and apps that kept their files in that one region failed, and for part of the outage the AWS status page could not show the problem because it also depended on S3. AWS changed the tool so it removes capacity more slowly and refuses to go below a safe minimum. The lesson for you: a whole region can fail, so know which of your services sit in a single region and decide on purpose whether that risk is acceptable.

### Core services mapped to each other

| Category | AWS | Google Cloud | Azure |
|---|---|---|---|
| **Virtual machines** | EC2, Lightsail (simple VPS) | Compute Engine | Virtual Machines |
| **PaaS for web apps** | Elastic Beanstalk | App Engine | App Service |
| **Serverless containers** | ECS on Fargate | Cloud Run | Container Apps |
| **Kubernetes** | EKS | GKE | AKS |
| **Serverless functions** | Lambda | Cloud Run functions | Azure Functions |
| **Object storage** | S3 | Cloud Storage | Blob Storage |
| **Block storage** | EBS | Persistent Disk | Managed Disks |
| **Managed relational DB** | RDS, Aurora | Cloud SQL, AlloyDB | Azure Database for PostgreSQL / MySQL, Azure SQL |
| **NoSQL / document DB** | DynamoDB, DocumentDB | Firestore, Bigtable | Cosmos DB |
| **Cache** | ElastiCache | Memorystore | Azure Cache for Redis |
| **Queues and messaging** | SQS, SNS, EventBridge | Pub/Sub, Cloud Tasks | Service Bus, Queue Storage, Event Grid |
| **CDN** | CloudFront | Cloud CDN | Azure Front Door |
| **DNS** | Route 53 | Cloud DNS | Azure DNS |
| **Load balancer** | Elastic Load Balancing (ALB, NLB) | Cloud Load Balancing | Load Balancer, Application Gateway |
| **Container registry** | ECR | Artifact Registry | Container Registry |
| **Secrets** | Secrets Manager, SSM Parameter Store | Secret Manager | Key Vault |
| **Identity and access** | IAM | IAM | Microsoft Entra ID and Azure RBAC |
| **Logs and metrics** | CloudWatch | Cloud Logging, Cloud Monitoring | Azure Monitor |
| **Email sending** | SES | (use a third-party provider) | Azure Communication Services |
| **AI platform and models** | Bedrock, SageMaker | Vertex AI | Azure AI Foundry, Azure OpenAI |
| **Push notifications** | SNS (via FCM/APNs) | Firebase Cloud Messaging | Notification Hubs |

> **Note:** Firebase, which BloodBridge uses for push notifications (Chapter 21), is part of Google Cloud. Every Firebase project is also a Google Cloud project, which is why you can see it in the Google Cloud console.

### IAM: who can do what

**IAM** (Identity and Access Management) controls who may perform which action on which resource. It is the most important service in any cloud, because every other service depends on it.

- A **user** or **identity** is a person or program.
- A **role** is a set of permissions that can be assumed by a user, a server or a function.
- A **policy** is a document that lists allowed (or denied) actions on resources.

```json
{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Sid": "PillpointUploadsOnly",
      "Effect": "Allow",
      "Action": ["s3:PutObject", "s3:GetObject"],
      "Resource": "arn:aws:s3:::pillpoint-uploads/*"
    }
  ]
}
```

This AWS policy lets its holder upload and download objects in one bucket and nothing else. It cannot list other buckets, delete objects, or touch any other service. (The `Version` value `2012-10-17` is the current policy language version, not a date you change.)

> **Warning:** Never use the cloud account's **root user** for daily work, and never create access keys for it. Turn on **multi-factor authentication** (MFA) for the root user, lock it away, and create individual users or SSO identities with only the permissions they need. Leaked root keys on GitHub are a classic way people lose thousands of dollars overnight to crypto-mining bots.

> **Difference:** **the big clouds vs developer platforms.** **AWS, GCP and Azure** give you building blocks for anything, at any scale, with fine-grained control, but you must assemble, secure and pay for each block, and their consoles are complex. **Developer platforms** such as Vercel, Railway, Render, Fly.io, Supabase and Neon are built on top of (or alongside) such infrastructure and package it into simple products. Many developer platforms actually run on AWS or Google Cloud underneath. Start on developer platforms; learn the big clouds for the jobs and clients that require them.

> **Tip:** If you want to learn one big cloud first, pick the one your target employers or clients use. The concepts transfer: once you understand EC2, S3, RDS, Lambda and IAM on AWS, Compute Engine, Cloud Storage, Cloud SQL, Cloud Run functions and IAM on Google Cloud take days, not months.

> **In one line:** AWS, Google Cloud and Azure offer the same core building blocks under different names: compute, storage, databases, serverless, queues, networking and IAM, spread across regions and availability zones.

## 35.13 Serverless functions

A **serverless function** is a piece of code that the provider runs on demand. You do not start or stop it; an event (an HTTP request, a file upload, a schedule, a queue message) triggers it, and you pay only while it runs.

> **The problem it solved:** Even with the cloud, a small API had to run on a server all day, costing money while it sat idle at night. AWS announced **Lambda** in 2014: upload a function, connect it to an event, and AWS runs as many copies as needed, from zero to thousands, billing per request and per millisecond of compute. The idea spread to every cloud and to platforms such as Vercel, Netlify and Cloudflare (whose Workers run on lightweight V8 isolates rather than containers).

### How a function runs

```text
  request ──► is a warm instance free?
                 │
                 ├── yes ──► run the handler            (fast: "warm start")
                 │
                 └── no ──► start a new instance:        (slower: "cold start")
                            load runtime, load your code,
                            run module-level code once,
                            then run the handler
                                │
                                ▼
                  instance stays warm for a while, then
                  the provider removes it (scale to zero)
```

A **cold start** is the extra delay when a new instance must be created. Its length depends on the runtime, the size of your code and what you do at start-up. Heavy imports and large dependencies make it longer.

### An AWS Lambda function in TypeScript

```typescript
// handler.ts: an AWS Lambda behind a function URL or API Gateway
import type { APIGatewayProxyEventV2, APIGatewayProxyResultV2 } from 'aws-lambda';

// Module-level code runs once per instance (on cold start) and is reused while warm.
const startedAt = new Date().toISOString();

export const handler = async (
  event: APIGatewayProxyEventV2,
): Promise<APIGatewayProxyResultV2> => {
  const name = event.queryStringParameters?.name ?? 'world';
  return {
    statusCode: 200,
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ message: `Hello, ${name}`, instanceStartedAt: startedAt }),
  };
};
```

> **Note:** The `aws-lambda` types come from the `@types/aws-lambda` package (`npm install -D @types/aws-lambda`). You deploy Lambda functions with tools such as the AWS SAM CLI, the Serverless Framework, SST or the AWS CDK, which package the code and create the triggers.

### A scheduled function on Vercel

On Vercel, any Next.js Route Handler is already a serverless function. Vercel **Cron Jobs** call a route on a schedule, defined in `vercel.json`:

```json
{
  "crons": [
    { "path": "/api/cron/cleanup-expired-requests", "schedule": "0 3 * * *" }
  ]
}
```

```typescript
// app/api/cron/cleanup-expired-requests/route.ts
export const runtime = 'nodejs';

export async function GET(request: Request) {
  // Vercel sends the CRON_SECRET you configured as a bearer token; reject anyone else.
  if (request.headers.get('authorization') !== `Bearer ${process.env.CRON_SECRET}`) {
    return new Response('Unauthorized', { status: 401 });
  }
  // ... delete blood requests older than 30 days via the API or database ...
  return Response.json({ ok: true });
}
```

The schedule uses cron syntax (Chapter 3, section 3.14): `0 3 * * *` means every day at 03:00 UTC.

### Where serverless fits, and where it does not

| Good fit | Poor fit |
|---|---|
| Next.js pages, Route Handlers and Server Actions | Socket.IO and other long-lived WebSocket servers |
| Webhooks (Stripe, GitHub, WhatsApp) | Jobs that run for many minutes, such as video processing |
| Scheduled tasks (cleanup, reports) | Apps that need a steady pool of database connections, without a pooler |
| Processing an uploaded file (thumbnails) | Very steady, high traffic, where an always-on server is cheaper |
| Bursty or unpredictable traffic | Apps that keep state in memory between requests |

> **Difference:** **serverless functions vs a long-running server.** A **long-running server** (NestJS under PM2, a container on Railway) starts once, keeps memory, caches and connections between requests, and costs money even when idle. A **serverless function** may start fresh for any request, must treat every invocation as independent, scales automatically and costs nothing when idle. Design for serverless by keeping functions small, stateless and quick, and keeping state in a database, Redis or object storage.

> **Common mistake:** Storing data in a global variable in a serverless function, such as an in-memory rate-limit counter or a session map, and seeing it "randomly" reset. Each instance has its own memory, many instances run at once, and instances disappear when idle. Store shared state in Redis (for example Upstash) or the database.

> **Real-world example:** **ScamShield AI** keeps its main FastAPI service on a PaaS, because it holds model clients and caches in memory. One small part is serverless: a function triggered when a user uploads a screenshot to R2, which shrinks the image before the API sends it to the OpenAI vision model. Image traffic is bursty in the evenings and almost zero at night, so paying per invocation is cheaper than an always-on worker.

> **In one line:** Serverless functions run on demand and scale to zero, which suits short, stateless, bursty work, but not WebSockets, long jobs or in-memory state.

> **Looking ahead:** The gap between serverless functions and containers is shrinking. Google Cloud Run already runs ordinary container images that scale with traffic and down to zero when idle, and serverless platforms keep raising their time limits and adding support for longer-running work. Expect more teams to build one container image that can run on a server, in a cluster or as a scale-to-zero service, choosing the model per environment instead of rewriting code. What to learn now: write stateless services that read configuration from the environment, start quickly and shut down cleanly, because that code fits every one of these models.

## 35.14 Environment management and secrets

**Configuration** is everything that changes between environments: URLs, feature flags, log levels. A **secret** is configuration that grants access: database passwords, JWT signing keys, API keys for OpenAI, Google Maps and Firebase. Twelve-factor apps read both from environment variables. The hard part is getting the right values to the right place without leaking them.

### The files, and what belongs in Git

```text
bloodbridge-api/
├── .env.example     COMMITTED: every variable name, with fake values
├── .env             NOT committed: your local values
├── .env.test        NOT committed (or committed if it holds no secrets)
└── .gitignore       contains .env, .env.local, .env.*.local
```

```ini
# .env.example: documents what the app needs; safe to commit
NODE_ENV=development
PORT=3000
DATABASE_URL=postgresql://postgres:postgres@localhost:5432/bloodbridge
JWT_SECRET=change-me
FCM_PROJECT_ID=
CORS_ORIGIN=http://localhost:3001
```

In production, the values come from the platform (Vercel, Railway, Render variables), a secret manager, or a `chmod 600` file on a VPS. Never from Git.

### Validate configuration at start-up

An app that starts with a missing `DATABASE_URL` and crashes on the first request is harder to debug than an app that refuses to start with a clear message. Validate the environment once, at boot, with Zod, the same library the portfolio uses to validate `site.ts`:

```typescript
// src/config/env.ts
import { z } from 'zod';

const EnvSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']),
  PORT: z.coerce.number().int().positive().default(3000),
  DATABASE_URL: z.string().url(),
  JWT_SECRET: z.string().min(32, 'JWT_SECRET must be at least 32 characters'),
  CORS_ORIGIN: z.string().min(1),
  SENTRY_DSN: z.string().url().optional(),
});

export type Env = z.infer<typeof EnvSchema>;

export function validateEnv(raw: Record<string, unknown>): Env {
  const result = EnvSchema.safeParse(raw);
  if (!result.success) {
    // Print which variables are wrong, but never print their values.
    console.error('Invalid environment:', result.error.flatten().fieldErrors);
    throw new Error('Invalid environment variables');
  }
  return result.data;
}
```

```typescript
// src/app.module.ts (excerpt)
import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { validateEnv } from './config/env';

@Module({
  imports: [ConfigModule.forRoot({ isGlobal: true, validate: validateEnv })],
})
export class AppModule {}
```

### Where secrets live

| Option | How it works | Good for |
|---|---|---|
| **Platform variables** | Set in Vercel / Railway / Render, injected at build or run time | Most projects |
| **File on the server** | `.env` with `chmod 600`, owned by the app user | A single VPS |
| **Cloud secret manager** | AWS Secrets Manager, GCP Secret Manager, Azure Key Vault; the app or platform reads secrets via IAM | Apps on the big clouds, rotation, audit logs |
| **Secrets platform** | Doppler, Infisical, 1Password: one place that syncs secrets to every environment | Teams and many projects |
| **CI secrets** | GitHub Actions secrets and environments (Chapter 34) | Deploy keys and tokens used by pipelines |

> **Difference:** **configuration vs secrets.** **Configuration** such as `NEXT_PUBLIC_API_URL` or `LOG_LEVEL` is not dangerous if seen; it can live in `.env.example` with real values and even in a public bundle. **Secrets** such as `DATABASE_URL`, `JWT_SECRET` or `OPENAI_API_KEY` give power to whoever reads them; they must be encrypted at rest, restricted to the processes that need them, kept out of logs, and rotated when people leave or a leak is suspected.

> **Warning:** If a secret is ever committed to Git, assume it is compromised, even if you delete the commit a minute later. Bots scan public GitHub pushes within seconds. **Rotate** the secret (create a new one, deploy it, revoke the old one) first; cleaning Git history comes second. Turn on GitHub's secret scanning and push protection to block such commits.

> **Common mistake:** Logging the whole configuration or request at start-up, such as `console.log(process.env)` or `logger.info(config)`, to "debug a deploy". The secrets now live in the log provider, which more people can read and which keeps data for weeks. Log variable **names** and whether they are set, never their values.

> **Tip:** Use **different secrets in every environment**. If staging's JWT secret leaks, production tokens stay safe, and a token signed on staging is rejected by production.

> **In one line:** Commit a `.env.example` with names, keep real values in the platform or a secret manager, validate them at start-up, and rotate anything that leaks.

## 35.15 Zero-downtime deployments and rollbacks

**Downtime** is any period when users cannot use the app. A naive deploy (stop the old version, start the new one) causes a few seconds of errors every time, and a failed start can cause much more. **Zero-downtime deployment** means the new version starts and proves itself healthy before the old version stops taking traffic.

### Deployment strategies

```text
  RECREATE           stop v1 ──► start v2       (downtime in between)

  ROLLING            [v1][v1][v1] ──► [v2][v1][v1] ──► [v2][v2][v1]
                     ──► [v2][v2][v2]          (replace one at a time)

  BLUE-GREEN         blue (v1) ◄── all traffic
                     green (v2) started, tested
                     switch: green (v2) ◄── all traffic
                     blue kept for instant rollback

  CANARY             v1 ◄── 95% of traffic
                     v2 ◄──  5% of traffic, watched closely,
                     then 25%, 50%, 100%
```

| Strategy | Downtime | Extra resources | Rollback | Typical use |
|---|---|---|---|---|
| **Recreate** | Yes | None | Redeploy the old version | Dev servers, maintenance windows |
| **Rolling** | No | Small | Roll forward or back gradually | PM2 cluster reload, Kubernetes default |
| **Blue-green** | No | Double, briefly | Switch traffic back instantly | Vercel deployments, two servers behind a load balancer |
| **Canary** | No | Small | Send the small share back to v1 | Large apps where a bad release is costly |

> **Difference:** **blue-green vs canary.** **Blue-green** switches **all** traffic from the old version to the new one at once, after testing the new one in isolation; the old one stays ready as an instant rollback. **Canary** sends a **small share** of real users to the new version first and increases it while watching error rates; it catches problems that only appear with real traffic, at the cost of running two versions side by side for longer.

> **From the past:** On 19 July 2024 the security company **CrowdStrike** pushed a faulty content update to its Falcon sensor, software that runs deep inside Windows. The update went to every connected Windows machine running the sensor at once instead of going first to a small group, and Microsoft estimated that about 8.5 million computers crashed and could not restart normally. Airlines, hospitals, banks and broadcasters were disrupted, and many machines had to be repaired by hand. CrowdStrike later said it would release such updates in stages, starting with a small canary group. The lesson for you: a change that goes everywhere at once fails everywhere at once, so roll out gradually and watch the health of the first group before you continue.

### Graceful shutdown

Zero downtime also requires the old process to stop **gracefully**: stop accepting new connections, finish requests already in progress, close database connections, then exit. Platforms send **SIGTERM** first and **SIGKILL** some seconds later (Chapter 3).

```typescript
// src/prisma/prisma.service.ts
import { Injectable, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { PrismaClient } from '@prisma/client';

@Injectable()
export class PrismaService extends PrismaClient implements OnModuleInit, OnModuleDestroy {
  async onModuleInit() {
    await this.$connect();
  }

  // Called on SIGTERM because main.ts calls app.enableShutdownHooks()
  async onModuleDestroy() {
    await this.$disconnect();
  }
}
```

> **Note:** For Socket.IO, a graceful shutdown cannot keep connections alive; clients are disconnected and reconnect to the new process. Socket.IO clients reconnect automatically, so design your Flutter app to re-join rooms and re-sync state on reconnect (Chapter 25).

### Release folders and instant rollback on a VPS

A professional layout keeps each release in its own folder and points a `current` symlink at the live one. A rollback is just moving the symlink back.

```text
/home/deploy/apps/bloodbridge-api/
├── releases/
│   ├── 20261101-0930-a1b2c3d/    older release
│   ├── 20261105-1415-e4f5a6b/    previous release
│   └── 20261107-2100-c7d8e9f/    newest release
├── current -> releases/20261107-2100-c7d8e9f
└── shared/
    └── .env                      one config file, linked into each release
```

```bash
#!/usr/bin/env bash
# deploy-release.sh <git-sha>: build a new release, switch to it, keep the last 5
set -euo pipefail

APP=/home/deploy/apps/bloodbridge-api
SHA=${1:?usage: deploy-release.sh <git-sha>}
RELEASE="$APP/releases/$(date +%Y%m%d-%H%M)-${SHA:0:7}"

git clone --quiet git@github.com:willaye/bloodbridge-api.git "$RELEASE"
cd "$RELEASE"
git checkout --quiet "$SHA"
ln -s "$APP/shared/.env" .env               # same secrets for every release

npm ci
npx prisma generate
npm run build
npx prisma migrate deploy                   # migrations must be backward compatible

ln -sfn "$RELEASE" "$APP/current"           # atomically point "current" at the new release
pm2 reload bloodbridge-api --update-env     # PM2's cwd and script use the "current" path

sleep 3
curl --fail --silent http://127.0.0.1:3000/api/health > /dev/null && echo "Deployed $SHA"

# Keep only the five newest releases
ls -1dt "$APP"/releases/* | tail -n +6 | xargs -r rm -rf
```

```bash
# Rollback: point "current" at the previous release and reload
ln -sfn /home/deploy/apps/bloodbridge-api/releases/20261105-1415-e4f5a6b \
        /home/deploy/apps/bloodbridge-api/current
pm2 reload bloodbridge-api
```

For this to work, set `cwd: '/home/deploy/apps/bloodbridge-api/current'` in `ecosystem.config.js`.

### Database migrations without downtime

Code can be rolled back in seconds. Data cannot. During a rolling or blue-green deploy, **old and new code run against the same database at the same time**, so every migration must work with both. The standard method is **expand and contract**:

```text
  Goal: rename donors.phone to donors.phone_number

  Release 1 (EXPAND)    add column phone_number (nullable)
                        code writes BOTH columns, reads the old one
                        backfill: copy phone into phone_number

  Release 2 (MIGRATE)   code reads phone_number, still writes both

  Release 3 (CONTRACT)  code stops using phone
                        migration drops column phone
```

> **Common mistake:** Renaming or dropping a column in the same release as the code change. For a few seconds (or the whole time, if you roll back), the old code runs against a database without the column it expects, and every request fails. Add first, switch the code, remove later. Never drop or rename in one step on a live system.

> **Warning:** Back up the database (or confirm point-in-time recovery is active) **before** any migration that deletes or rewrites data. A rollback of the code does not bring back a dropped column.

> **Tip:** When a release is broken, roll back first and investigate second. Users care that the app works; you can debug the bad version calmly on staging. "Roll forward" (deploying a quick fix) is only better when the fix is tiny and certain, or when a migration makes rolling back unsafe.

> **In one line:** Start the new version, check its health, then shift traffic; shut old processes down gracefully; and make every migration compatible with both the old and new code so a rollback is always possible.

## 35.16 Monitoring and observability

After launch, the question changes from "does it work on my machine?" to "is it working **right now** for users, and if not, why?". **Monitoring** tells you **that** something is wrong. **Observability** is how well you can find out **why** from the data your system produces.

> **Analogy:** In the restaurant, monitoring is the smoke alarm and the manager checking that the doors are open. Observability is the CCTV, the order receipts and the kitchen thermometer log that let you work out exactly why table seven waited forty minutes.

### The three pillars

| Pillar | What it is | Example question it answers | Tools |
|---|---|---|---|
| **Logs** | Timestamped records of events | "What happened in request `abc123` at 21:04?" | Platform logs, `journalctl`, Better Stack, Grafana Loki, Datadog, CloudWatch |
| **Metrics** | Numbers measured over time | "How many requests per second, and how many failed, in the last hour?" | Prometheus + Grafana, Datadog, CloudWatch, platform dashboards |
| **Traces** | The path of one request through every service, with timings | "Which part of this 3-second request was slow: Nginx, NestJS, PostgreSQL or OpenAI?" | OpenTelemetry, Sentry performance, Jaeger, Honeycomb, Datadog |

> **Difference:** **logs vs metrics vs traces.** **Logs** are detailed stories about individual events; great for finding out what happened, expensive to store in bulk. **Metrics** are cheap numbers aggregated over time; great for graphs and alerts, but they do not say which user was affected. **Traces** follow one request across services; great for finding where time went. You use metrics to notice a problem, traces to locate it, and logs to understand it.

### Structured logs

Write logs as **JSON**, one object per line, to stdout. Log tools can then filter by field (`level = error AND userId = 42`) instead of searching text.

```bash
npm install nestjs-pino pino-http
npm install -D pino-pretty     # human-readable logs in development only
```

```typescript
// src/app.module.ts (excerpt)
import { Module } from '@nestjs/common';
import { LoggerModule } from 'nestjs-pino';

@Module({
  imports: [
    LoggerModule.forRoot({
      pinoHttp: {
        level: process.env.NODE_ENV === 'production' ? 'info' : 'debug',
        // Pretty output locally; plain JSON in production for the log platform
        transport: process.env.NODE_ENV === 'production' ? undefined : { target: 'pino-pretty' },
        redact: ['req.headers.authorization', 'req.headers.cookie'], // never log tokens
      },
    }),
  ],
})
export class AppModule {}
```

```typescript
// src/main.ts (excerpt): use pino as Nest's logger
import { Logger } from 'nestjs-pino';
// ...
const app = await NestFactory.create(AppModule, { bufferLogs: true });
app.useLogger(app.get(Logger));
```

A production log line then looks like this:

```json
{"level":30,"time":1794067200000,"req":{"method":"GET","url":"/api/donors?radiusKm=10"},"res":{"statusCode":200},"responseTime":42,"msg":"request completed"}
```

### What to measure: the four golden signals

| Signal | Meaning | Example alert |
|---|---|---|
| **Latency** | How long requests take (watch p95 and p99, not only the average) | p95 of `/api/donors/nearby` above 800 ms for 10 minutes |
| **Traffic** | How much demand: requests per second, active sockets | Socket connections drop by half in five minutes |
| **Errors** | Share of requests that fail | 5xx responses above 2% for 5 minutes |
| **Saturation** | How full the system is: CPU, memory, disk, DB connections | Disk above 85%, DB connections above 80% of the limit |

**p95** latency is the time within which 95% of requests finish. Averages hide the slow requests that real users complain about.

### Uptime monitoring

An **uptime monitor** is an outside service that requests your health URL every minute from several places in the world and alerts you if it fails. It catches problems your own server cannot report, such as the server being completely down or DNS being broken.

Examples: UptimeRobot, Better Stack, Pingdom, Checkly, Grafana Cloud synthetic monitoring.

Set up at least: the website home page, `https://api.bloodbridge.pk/api/health`, a Socket.IO or WebSocket check if the tool supports it, and **certificate expiry** alerts. Send alerts somewhere you will see them at night: a phone push, SMS or a WhatsApp or Slack channel.

### Error tracking with Sentry

**Sentry** is an error tracking service. When an unhandled error happens in your NestJS API, Next.js app, Flutter app or FastAPI service, the SDK sends the stack trace, the request, the release version, the user ID and the steps that led to it (breadcrumbs). Sentry groups identical errors into **issues** and alerts you when a new one appears.

> **The problem it solved:** Before error trackers, production errors were lines lost in log files, and developers learned about bugs from angry users. Sentry began in 2008 as a small open-source plugin by David Cramer for logging exceptions in Django apps, and grew into a service supporting most languages and frameworks. Error tracking turned "a user said it crashed" into "this exact line failed 312 times for 41 users since release 1.4.2".

NestJS setup, following the official `@sentry/nestjs` SDK:

```bash
npm install @sentry/nestjs
```

```typescript
// src/instrument.ts: must be imported before anything else
import * as Sentry from '@sentry/nestjs';

Sentry.init({
  dsn: process.env.SENTRY_DSN,                 // the project's DSN from Sentry settings
  environment: process.env.NODE_ENV,           // production, staging...
  release: process.env.RELEASE_SHA,            // set by the deploy pipeline
  tracesSampleRate: 0.1,                       // send 10% of traces for performance data
  sendDefaultPii: false,                       // do not send IPs and personal data by default
});
```

```typescript
// src/main.ts
import './instrument'; // FIRST import, so Sentry can instrument everything after it
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  await app.listen(Number(process.env.PORT ?? 3000), '0.0.0.0');
}
bootstrap();
```

```typescript
// src/app.module.ts (excerpt)
import { Module } from '@nestjs/common';
import { APP_FILTER } from '@nestjs/core';
import { SentryGlobalFilter, SentryModule } from '@sentry/nestjs/setup';

@Module({
  imports: [SentryModule.forRoot()],
  providers: [{ provide: APP_FILTER, useClass: SentryGlobalFilter }], // report unhandled errors
})
export class AppModule {}
```

For the other parts of the stack:

```bash
npx @sentry/wizard@latest -i nextjs    # Next.js: the wizard adds config files and source maps
flutter pub add sentry_flutter         # Flutter: wrap runApp with SentryFlutter.init
pip install "sentry-sdk[fastapi]"      # FastAPI: sentry_sdk.init(...) before creating the app
```

```dart
// lib/main.dart (Flutter)
import 'package:flutter/material.dart';
import 'package:sentry_flutter/sentry_flutter.dart';
import 'app.dart';

Future<void> main() async {
  await SentryFlutter.init(
    (options) {
      options.dsn = const String.fromEnvironment('SENTRY_DSN'); // passed with --dart-define
      options.tracesSampleRate = 0.1;
    },
    appRunner: () => runApp(const BloodBridgeApp()),
  );
}
```

```python
# main.py (FastAPI)
import os

import sentry_sdk
from fastapi import FastAPI

sentry_sdk.init(
    dsn=os.environ.get("SENTRY_DSN"),
    environment=os.environ.get("APP_ENV", "production"),
    traces_sample_rate=0.1,
)

app = FastAPI()  # the FastAPI integration is enabled automatically
```

> **Tip:** Upload **source maps** for Next.js and debug symbols for Flutter release builds (the Sentry wizard and `sentry_dart_plugin` do this). Without them, production stack traces show minified names such as `a.b is not a function` at `main.3f9a2c.js:1:20391`, which are almost useless.

> **Warning:** Error reports can contain personal data: request bodies, emails, phone numbers and GPS positions. For NOX and BloodBridge, keep `sendDefaultPii` off, scrub fields such as `phone`, `cnic` and `location` with Sentry's `beforeSend` hook or server-side data scrubbing, and tell clients which data leaves their system.

> **Common mistake:** Setting up alerts for everything. When the team receives fifty alerts a day, they stop reading them and miss the real outage. Alert only on symptoms users feel (site down, error rate up, latency up, certificate expiring, disk nearly full), and send everything else to a dashboard you check during working hours.

> **Real-world example:** In **NOX**, a monitoring dashboard tracks the number of connected devices, GPS updates per minute, and alerts delivered. One evening, updates per minute dropped by 40% while the API's error rate stayed at zero. A trace showed Socket.IO events waiting on a slow PostgreSQL insert, because a missing index had become a problem as the `locations` table grew. Without metrics, nobody would have noticed until customers called about "frozen" vehicles on the map.

> **In one line:** Log in structured JSON, measure latency, traffic, errors and saturation, watch the site from outside with an uptime monitor, and send every unhandled error to Sentry with its release version.

> **Looking ahead:** **OpenTelemetry**, a vendor-neutral standard for traces, metrics and logs run by the Cloud Native Computing Foundation, is becoming the common way to collect telemetry, and most monitoring vendors already accept its data. Expect frameworks and hosting platforms to emit OpenTelemetry data out of the box, so that moving to another monitoring tool means changing an endpoint instead of rewriting code. Expect monitoring tools to add AI assistants that summarise an incident from its traces and logs. What to learn now: add OpenTelemetry tracing to one service, follow a single request from Nginx to the database, and learn to read the result.

## 35.17 Backups and disaster recovery

A **backup** is a copy of data stored separately, so you can restore it after loss. **Disaster recovery** (DR) is the whole plan for getting the system working again after something serious: a deleted table, a hacked server, a provider outage, a ransomware attack or a developer running a migration on the wrong database.

### Two numbers that define your plan

| Term | Question | Example for BloodBridge |
|---|---|---|
| **RPO** (Recovery Point Objective) | How much data can we afford to lose? | 5 minutes: point-in-time recovery is required |
| **RTO** (Recovery Time Objective) | How long can we be down? | 1 hour: the restore must be scripted and practised |

> **Difference:** **RPO vs RTO.** **RPO** is measured **backwards** from the disaster: a nightly backup means up to 24 hours of lost donations and requests. **RTO** is measured **forwards**: the time from "it is broken" to "it works again". Smaller numbers cost more money and effort, so agree them with the client in writing.

### The 3-2-1 rule

Keep **3** copies of your data, on **2** different kinds of storage, with **1** copy in another location (another provider or region). For a small project this can be: the live managed database, the provider's automatic backups, and a nightly `pg_dump` uploaded to an R2 bucket in a different account.

### A nightly PostgreSQL backup to object storage

```bash
#!/usr/bin/env bash
# /home/deploy/bin/backup-db.sh: dump PostgreSQL, upload to R2, keep 14 days
set -euo pipefail

source /home/deploy/backup.env      # DATABASE_URL, R2_ENDPOINT, AWS_* keys (chmod 600)

STAMP=$(date -u +%Y%m%dT%H%M%SZ)
FILE="/tmp/bloodbridge-$STAMP.dump"

# -Fc = custom format: compressed, and restorable table by table with pg_restore
pg_dump --format=custom --no-owner --dbname="$DATABASE_URL" --file="$FILE"

# The AWS CLI works with R2 through --endpoint-url
aws s3 cp "$FILE" "s3://bloodbridge-backups/postgres/$STAMP.dump" \
  --endpoint-url "$R2_ENDPOINT"

rm -f "$FILE"
echo "Backup $STAMP uploaded"
```

```bash
chmod +x /home/deploy/bin/backup-db.sh
crontab -e
# every day at 02:15, append output to a log
15 2 * * * /home/deploy/bin/backup-db.sh >> /home/deploy/backup.log 2>&1
```

Delete old backups with a **lifecycle rule** on the bucket (for example "delete objects under `postgres/` after 14 days"), which R2 and S3 both support, instead of deleting them from the script.

> **Note:** The `pg_dump` version must be the same as, or newer than, the server's PostgreSQL major version. On Ubuntu, install the matching client from the PostgreSQL apt repository if the default one is older (Chapter 29, PostgreSQL in Production).

### Restoring, and testing the restore

```bash
# Restore into a NEW, empty database, never straight over production
createdb --host=127.0.0.1 --username=postgres bloodbridge_restore_test
pg_restore --no-owner --dbname="postgresql://postgres:secret@127.0.0.1/bloodbridge_restore_test" \
  bloodbridge-20261107T021500Z.dump
psql "postgresql://postgres:secret@127.0.0.1/bloodbridge_restore_test" \
  -c "SELECT count(*) FROM donors;"
```

> **Common mistake:** Having backups that have never been restored. Backup jobs fail silently (an expired key, a full disk, a changed password), and dumps can be incomplete. A backup you have not restored is a hope, not a backup. Restore into a scratch database every month, check row counts, and alert when the nightly job fails or the newest backup is older than 26 hours.

> **Warning:** Backups contain all your users' personal data. Store them in a **private** bucket, in a separate account or with separate keys from production, ideally with **object lock** or versioning so an attacker who controls your server cannot delete them too.

### What else to back up

- **Uploaded files**: enable versioning on the bucket, or replicate it to another bucket.
- **Configuration and secrets**: kept in a password manager or secret manager, not only on the server.
- **Infrastructure**: Nginx configs, systemd units, `render.yaml`, `railway.json` and deploy scripts in Git, so a new server can be rebuilt from the repository.
- **DNS records**: export the zone file from your DNS host.

> **In one line:** Agree RPO and RTO, follow 3-2-1, automate dumps to a separate private bucket, and practise restores, because an untested backup is not a backup.

> **From the past:** In June 2014 an attacker got into the Amazon Web Services control panel of **Code Spaces**, a company that hosted source code for other developers, and demanded money. When the staff tried to lock the attacker out, the attacker began deleting the company's servers, storage and data. The backups could be reached from the same account, so they were deleted too. Within about a day Code Spaces announced that it could not recover and was closing down. The lesson for you: keep backups where the credentials that run production cannot reach them, in a separate account or with separate keys, and turn on versioning or object lock so that even an attacker cannot erase them.

## 35.18 Cost control

Cloud bills grow quietly. A forgotten test database, a log level left on `debug`, or a bucket serving large files to the internet can cost more than the client's whole hosting budget.

### Where the money goes

| Cost source | Why it surprises people | How to control it |
|---|---|---|
| **Always-on compute** | Idle servers bill 24 hours a day | Right-size; scale staging to zero at night; delete old instances |
| **Managed databases** | Priced by size even when idle; replicas double it | Start small; scale when metrics say so |
| **Egress (data out)** | Each download of a file or API response is billed | Use a CDN, compress responses, consider R2 for media |
| **Logs and metrics** | Billed per GB stored and ingested | Log at `info` in production, sample traces, set retention periods |
| **Serverless at scale** | Cheap per call, expensive at millions of calls | Cache responses; watch invocation counts |
| **NAT gateways and load balancers** (big clouds) | Hourly fees plus per-GB data processing | Learn the pricing before you add them |
| **Third-party APIs** | OpenAI, Google Maps and SMS are billed per use | Set hard usage limits and budget alerts in each dashboard (Volume 2, Chapter 6) |

### Habits that save money

- Set a **budget alert** on every cloud account on day one (AWS Budgets, GCP budgets, Azure Cost Management, spend limits on Vercel and Railway).
- **Tag** resources with the project and environment, so you can see what each client costs.
- Shut down or delete **preview and staging** resources you no longer need.
- Prefer **fixed-price** plans (a VPS, a fixed-size Render instance) when the client needs a predictable monthly bill.
- Review the bill **every month**, line by line, for the first few months of any project.

> **Warning:** A leaked API key or cloud access key is a cost risk, not only a security risk. Attackers use stolen keys for crypto mining or to resell AI API access, and bills in the thousands of dollars can appear within a day. Spending limits and budget alerts are your safety net.

> **Tip:** When you quote a freelance project, list hosting costs separately, as a monthly figure the client pays directly to the providers, with accounts in the client's name. You avoid paying their bills from your income, and the client keeps ownership if you part ways.

> **In one line:** Set budget alerts and spending limits on day one, watch egress, logs and idle resources, and review the bill monthly.

> **Looking ahead:** Cloud bills have become one of the largest costs for many software companies, and some, such as 37signals, the makers of Basecamp, have publicly moved workloads from the cloud back to their own servers to save money. AI features add new costs, such as GPU time and per-token API fees, that grow quickly with usage. Expect cost to be treated as a design requirement, with budgets, per-feature cost tracking and alerts set up at the start of a project. What to learn now: estimate the monthly cost of each service before you launch it, and compare that estimate with the real bill after the first month.

## 35.19 Putting it all together: launching BloodBridge

Here is a complete, realistic production setup for **BloodBridge**, combining every section of this chapter. The Flutter app and a Next.js admin dashboard talk to a NestJS API with Socket.IO, backed by PostgreSQL with PostGIS for the 10 km radius search, and Firebase FCM for push notifications.

```text
                     ┌────────────────────┐
                     │ Cloudflare DNS     │  bloodbridge.pk zone
                     └─────────┬──────────┘
          ┌────────────────────┼─────────────────────┐
          ▼                    ▼                     ▼
  admin.bloodbridge.pk  api.bloodbridge.pk    cdn.bloodbridge.pk
  Vercel (Next.js)      VPS: Nginx + Certbot  R2 bucket + CDN
          │                    │                     ▲
          │ HTTPS              ▼                     │ presigned
          └──────────► NestJS under PM2 ─────────────┘ uploads
                       REST + Socket.IO
  Flutter app ───────► (same API, wss://)
                               │
          ┌────────────────────┼──────────────────┐
          ▼                    ▼                  ▼
  Managed PostgreSQL     Firebase FCM       Sentry, uptime
  + PostGIS, PITR        push messages      monitor, logs
          │
          ▼
  nightly pg_dump ──► separate R2 backup bucket
```

### Step by step

1. **Domains and DNS.** Register `bloodbridge.pk`, move DNS to Cloudflare, set TTLs to 300 seconds during setup, and add a `CAA` record for Let's Encrypt.
2. **Database.** Create a managed PostgreSQL instance in the same region as the VPS, enable PostGIS and point-in-time recovery, and create separate staging and production databases with different passwords.
3. **Server.** Create an Ubuntu 24.04 VPS, create the `deploy` user, harden SSH, enable ufw with ports 22, 80 and 443, enable unattended upgrades and fail2ban (section 35.6).
4. **Runtime.** Install Node LTS with nvm and PM2, add the deploy key, set up the `releases/`, `current` and `shared/.env` layout (sections 35.7 and 35.15).
5. **Proxy and HTTPS.** Add the `api.bloodbridge.pk` `A` record, the Nginx site with the `/socket.io/` block, run Certbot, and test with `certbot renew --dry-run` (sections 35.8 and 35.9).
6. **First deploy.** Run `deploy-release.sh <sha>`, which builds, applies migrations with `prisma migrate deploy`, switches the symlink and checks `/api/health`.
7. **Admin dashboard.** Import the Next.js repo into Vercel, set `NEXT_PUBLIC_API_URL` per environment, add `admin.bloodbridge.pk`, and point previews at the staging API (section 35.3).
8. **Files.** Create the R2 bucket with a CORS rule for the admin origin, a custom domain `cdn.bloodbridge.pk`, and scoped access keys for the API (section 35.11).
9. **Observability.** Add `nestjs-pino`, Sentry in NestJS, Next.js and Flutter with release versions, and uptime checks for the API health URL, the dashboard and certificate expiry (section 35.16).
10. **Backups.** Install the nightly backup cron job, a bucket lifecycle rule, and do one full restore test before launch (section 35.17).
11. **Automation.** Add a GitHub Actions workflow that tests every pull request and, on merge to `main`, connects over SSH and runs the deploy script (Chapter 34).
12. **Mobile app.** Build the Flutter release with `--dart-define=API_URL=https://api.bloodbridge.pk` and `SENTRY_DSN`, and release it through the stores (Chapter 21).

### Verifying the deployment

```bash
dig +short api.bloodbridge.pk                       # DNS points to the VPS
curl -I http://api.bloodbridge.pk                   # 301 redirect to https
curl -s https://api.bloodbridge.pk/api/health       # {"status":"ok"}
curl -s -o /dev/null -w "%{http_code} %{time_total}s\n" https://api.bloodbridge.pk/api/health
# Socket.IO handshake over polling: should return a 0{"sid":...} packet
curl -s "https://api.bloodbridge.pk/socket.io/?EIO=4&transport=polling"
echo | openssl s_client -connect api.bloodbridge.pk:443 -servername api.bloodbridge.pk \
  2>/dev/null | openssl x509 -noout -dates          # certificate validity dates
sudo ufw status                                     # only 22, 80 and 443 open
pm2 status                                          # online, low restart count
```

> **Real-world example:** On BloodBridge's launch day, a hospital campaign brought ten times the usual traffic. The uptime monitor stayed green, but the dashboard showed p95 latency on `/api/donors/nearby` climbing past one second and the database's CPU at 90%. Because the release folders made rollback safe and the metrics pointed straight at the query, the fix was a PostGIS GiST index added in a small migration, deployed in minutes with no downtime. Every piece of this chapter played a part: metrics found the problem, the expand-only migration was safe, and the deploy script made shipping the fix boring.

## 35.20 A production launch checklist

Copy this list into every client project and tick each item before launch.

### Code and configuration

- The production build passes lint, type-check and tests in CI
- Every environment variable is documented in `.env.example` and validated at start-up
- No secrets in Git, in `NEXT_PUBLIC_` variables, or in the Flutter app
- Different secrets for staging and production
- `NODE_ENV=production`; debug logs and stack traces are not returned to clients
- CORS allows only the real frontend origins

### Infrastructure and security

- HTTPS everywhere, HTTP redirects to HTTPS, certificate renewal tested
- Firewall allows only the needed ports; the database is not public (or is restricted by IP and SSL)
- SSH keys only, no root login, automatic security updates
- The app runs as a non-root user under a process manager that restarts it
- Rate limiting on login, registration, OTP and AI endpoints
- Upload size limits and file type checks

### Data

- Migrations applied with `migrate deploy`, and all are backward compatible
- Automatic backups and point-in-time recovery enabled
- A restore has been tested from a real backup
- Off-site backup copy in a separate private bucket or account

### Observability and operations

- Health check endpoint used by the platform and the uptime monitor
- Uptime alerts for the site, the API and certificate expiry reach a phone
- Sentry (or similar) in every app, with environment and release set
- Structured logs with a retention period; no secrets or personal data in logs
- Rollback steps written down and tried once
- Budget alerts and API usage limits set

### Domain and launch

- DNS records correct, TTLs back to normal, `www` redirects to the primary domain
- Email records (SPF, DKIM, DMARC) if the app sends email
- SEO basics for web apps: titles, `sitemap.xml`, `robots.txt`, correct canonical URL (for the portfolio, `site.siteUrl`)
- Privacy policy and terms, especially for apps with location or health data
- Client has owner access to domain, hosting, database and store accounts

## Deployment cheat sheet

| Task | Command |
|---|---|
| Deploy a preview to Vercel | `vercel` |
| Deploy to production on Vercel | `vercel --prod` |
| Pull Vercel env vars locally | `vercel env pull .env.local` |
| Roll back on Vercel | `vercel rollback` |
| Deploy the current folder to Railway | `railway up` |
| Run a command with Railway variables | `railway run npm run migrate:deploy` |
| Apply Prisma migrations in production | `npx prisma migrate deploy` |
| Test SSH config before restarting | `sudo sshd -t` |
| Allow a port in the firewall | `sudo ufw allow 443/tcp` |
| Show firewall rules | `sudo ufw status verbose` |
| Start an app with PM2 | `pm2 start ecosystem.config.js` |
| Zero-downtime reload with PM2 | `pm2 reload <name>` |
| Start PM2 at boot | `pm2 startup` then `pm2 save` |
| Follow a systemd service's logs | `journalctl -u <service> -f` |
| Test and reload Nginx | `sudo nginx -t && sudo systemctl reload nginx` |
| Get a certificate | `sudo certbot --nginx -d api.example.com` |
| Test certificate renewal | `sudo certbot renew --dry-run` |
| Look up a DNS record | `dig +short api.example.com` |
| Generate a strong secret | `openssl rand -base64 48` |
| Back up PostgreSQL | `pg_dump --format=custom --dbname="$DATABASE_URL" --file=db.dump` |
| Restore PostgreSQL | `pg_restore --no-owner --dbname="$TARGET_URL" db.dump` |
| Check a certificate's dates | `echo \| openssl s_client -connect host:443 2>/dev/null \| openssl x509 -noout -dates` |

## Chapter summary

- Deployment turns one exact commit into a running release through three stages: build (an artefact), release (artefact plus environment config) and run (supervised processes). The Twelve-Factor App rules, especially config in environment variables and stateless processes, shape every modern platform.
- Hosting models trade control for convenience: static hosting, serverless, PaaS, containers as a service, VPS and Kubernetes. Start with the most managed option that fits and move down only for a concrete reason.
- Vercel builds every Git push into an immutable deployment, gives every branch a preview URL, and supports instant rollback. `NEXT_PUBLIC_` variables are public and fixed at build time; redeploy after changing variables. Vercel Functions cannot host a Socket.IO server.
- Railway and Render run NestJS and PostgreSQL from a repository plus variables. Your app must read `PORT`, listen on `0.0.0.0`, expose a health check, shut down gracefully, and run `prisma migrate deploy` before starting.
- Managed databases provide backups, PITR, upgrades and failover. Keep them in the API's region, keep connection strings secret, and use a pooler for serverless workloads.
- A secure VPS has a non-root user, SSH keys only, ufw allowing only 22, 80 and 443, and automatic updates. Docker bypasses ufw unless ports are bound to localhost.
- On a VPS, Node is installed with nvm, the app is kept alive by PM2 or systemd, and Nginx is the reverse proxy in front. Socket.IO needs `proxy_http_version 1.1`, the `Upgrade` and `Connection` headers and a long `proxy_read_timeout`.
- Certbot obtains free Let's Encrypt certificates and renews them automatically, as long as DNS points to the server and port 80 stays open.
- DNS maps names to servers: `A`/`AAAA` for IPs, `CNAME` for platform host names, `MX`/`TXT` for email and verification. Lower the TTL before migrations.
- User files belong in object storage (S3, R2), uploaded directly by clients with presigned URLs and served through a CDN with suitable `Cache-Control` headers.
- AWS, Google Cloud and Azure offer the same core categories under different names. IAM with least privilege and MFA on the root account comes first.
- Serverless functions suit short, stateless, bursty work and scale to zero, but not WebSockets, long jobs or in-memory state.
- Zero-downtime deploys start the new version, check health, then shift traffic. Release folders make rollbacks instant, and expand-and-contract migrations keep rollbacks safe.
- Observability combines structured logs, metrics (latency, traffic, errors, saturation) and traces, plus uptime monitoring and Sentry error tracking.
- Backups follow RPO, RTO and the 3-2-1 rule, and only count once a restore has been tested. Budget alerts and spending limits protect against surprise bills.

## Key terms

| Term | Simple meaning |
|---|---|
| **Deployment** | Making one specific version of your software run for users in an environment |
| **Artefact** | The output of a build: a `dist/` folder, a Docker image, an app bundle |
| **Environment** | A complete separate copy of the system: development, preview, staging, production |
| **Twelve-Factor App** | A set of rules for apps that deploy and scale cleanly on modern platforms |
| **PaaS** | A platform that runs your code for you (Railway, Render, App Engine) |
| **VPS** | A rented virtual machine with its own operating system and root access |
| **Serverless function** | Code the provider runs on demand and bills per invocation |
| **Cold start** | The extra delay when a new serverless instance has to be created |
| **Preview deployment** | A separate deployment with its own URL for a branch or pull request |
| **Edge runtime** | A restricted, fast-starting JavaScript runtime that runs close to users |
| **Managed database** | A database server operated, patched and backed up by a provider |
| **Connection pooler** | A service that shares a few real database connections among many clients |
| **Point-in-time recovery (PITR)** | Restoring a database to any moment within a retention window |
| **Reverse proxy** | A server that receives client requests and forwards them to internal apps |
| **Nginx** | A fast, event-driven web server widely used as a reverse proxy |
| **ufw** | Ubuntu's simple firewall tool |
| **PM2** | A process manager for Node.js apps with restarts, clustering and reloads |
| **systemd** | Linux's system and service manager |
| **TLS certificate** | A signed file that proves a server owns a domain and enables HTTPS |
| **Let's Encrypt / ACME** | A free certificate authority and the protocol used to automate certificates |
| **HSTS** | A header telling browsers to use only HTTPS for a domain |
| **DNS record** | An entry such as `A`, `CNAME`, `MX` or `TXT` that says where a name points |
| **TTL** | How long DNS answers may be cached |
| **Object storage** | An HTTP API for storing whole files in buckets (S3, R2) |
| **Presigned URL** | A short-lived, signed URL that allows one specific storage action |
| **CDN** | A network of servers that cache content close to users |
| **Egress** | Data sent out of a provider's network, often billed per GB |
| **IAM** | The cloud service that controls who can do what on which resource |
| **Region / availability zone** | A geographic cloud location / an isolated data centre inside it |
| **Blue-green deployment** | Running a new version beside the old one and switching all traffic at once |
| **Canary release** | Sending a small share of traffic to a new version first |
| **Expand and contract** | Changing a database schema in backward-compatible steps |
| **Observability** | How well you can explain a system's behaviour from its logs, metrics and traces |
| **RPO / RTO** | Maximum acceptable data loss / maximum acceptable downtime |

## Exercises

1. For each of these, choose a hosting model and explain why in two sentences: the portfolio site, the Pillpoint API, the NOX Socket.IO server, a nightly cleanup job, a Flutter web demo.
2. Deploy any Next.js project to Vercel. Add `NEXT_PUBLIC_API_URL` with different values for Preview and Production, push a branch, and show that the preview uses the preview value.
3. Change a `NEXT_PUBLIC_` variable on Vercel without redeploying and observe that the live site does not change. Redeploy and confirm that it does. Explain why.
4. Prepare a NestJS project for any PaaS: read `PORT`, listen on `0.0.0.0`, add `/api/health` that runs `SELECT 1`, enable shutdown hooks, and write a `railway.json` or `render.yaml` that runs `prisma migrate deploy` before start.
5. Deploy the NestJS project and a PostgreSQL database to Railway or Render, using a reference variable or `fromDatabase` for `DATABASE_URL`. Break the database URL on purpose and read the failing health check in the logs.
6. In a local Ubuntu virtual machine or a cheap VPS, create a `deploy` user, set up key-only SSH with no root login, and enable ufw. Prove from a second terminal that root login and password login are refused.
7. Run a NestJS app on the server under PM2, reboot the server, and show with `pm2 status` that it came back. Then write the equivalent systemd unit file and explain one advantage of each.
8. Configure Nginx as a reverse proxy for the app, including the `/socket.io/` location. Connect a Socket.IO client and show in the browser's network tab that the transport upgrades to WebSocket.
9. Point a real domain or subdomain at the server, obtain a certificate with Certbot, confirm the HTTP-to-HTTPS redirect with `curl -I`, and run `certbot renew --dry-run`.
10. Use `dig` to list the `A`, `CNAME`, `MX`, `TXT` and `NS` records of your own domain (or a well-known one) and explain what each record does.
11. Implement presigned uploads to R2 or S3 from a NestJS endpoint, with a content-type allow-list, and upload an image from a Next.js page. Then add the missing CORS rule that makes the browser upload succeed.
12. Add `nestjs-pino` and Sentry to a NestJS app. Throw an error from a test route and find it in Sentry with the environment and release set.
13. Write and schedule the nightly `pg_dump` backup script, then restore the newest dump into a new database and compare row counts with the original.
14. Plan an expand-and-contract migration to split `donors.name` into `first_name` and `last_name` without downtime. Write the three releases, the Prisma migrations and the code changes for each.

## Interview questions

> **Interview:** What is the difference between build, release and run?

Build turns source code into an artefact, such as compiled JavaScript or a Docker image, with no environment-specific configuration. Release combines one artefact with the configuration for one environment and gives it an identifier. Run starts and supervises processes from a release. Keeping them separate means you build once, promote the same tested artefact through staging to production, and roll back by switching to a previous release instead of rebuilding.

> **Interview:** Why can't you run a Socket.IO server on Vercel, and where would you run it instead?

Vercel Functions are serverless: they start to handle a request and finish when it is done, with a maximum duration, so they cannot keep thousands of long-lived WebSocket connections open or share in-memory room state. A Socket.IO server needs a long-running process, so it belongs on a PaaS such as Railway, Render or Fly.io, a container service, or a VPS behind Nginx with WebSocket proxying. The Next.js frontend can stay on Vercel and connect to that server's `wss://` URL. To run several Socket.IO instances, you add the Redis adapter and sticky sessions.

> **Interview:** What does a reverse proxy such as Nginx do in front of a Node.js app?

It receives all traffic on ports 80 and 443, terminates TLS with the certificate, selects the right app by host name and path, and forwards requests to the app on localhost with headers such as `X-Forwarded-For` and `X-Forwarded-Proto`. It can also serve static files, compress responses, limit body sizes and request rates, and handle WebSocket upgrades. This keeps the Node process off the public internet, lets several apps share one server and IP, and lets you reload configuration without dropping connections.

> **Interview:** How do you proxy WebSocket connections through Nginx?

WebSockets start as an HTTP/1.1 request with `Upgrade: websocket` and `Connection: Upgrade` headers. Nginx treats these as hop-by-hop headers and does not forward them by default, so the location needs `proxy_http_version 1.1`, `proxy_set_header Upgrade $http_upgrade` and `proxy_set_header Connection` set to `upgrade`, usually through a `map` on `$http_upgrade`. You should also raise `proxy_read_timeout` above the default 60 seconds so idle sockets are not closed, and disable buffering so events are sent immediately.

> **Interview:** How would you secure a fresh Ubuntu VPS before deploying an application?

Update all packages, create a non-root user with sudo, and copy the SSH key to it. Disable root login and password authentication in the SSH configuration, test it with `sshd -t`, and confirm from a second session that key login works. Enable ufw with a default deny for incoming traffic and allow only SSH, 80 and 443. Enable unattended security upgrades and optionally fail2ban. Then run the app as an unprivileged user, bind it and the database to localhost, keep secrets in files with `600` permissions, and remember that Docker-published ports bypass ufw.

> **Interview:** How do you achieve a zero-downtime deployment, and how do you handle database migrations during it?

Start the new version alongside the old one, wait until its health check passes, then shift traffic to it, using a rolling reload, blue-green switching or a canary; meanwhile the old processes shut down gracefully on SIGTERM by finishing in-flight requests and closing connections. Because old and new code share the database during the switch, migrations must be backward compatible. I use expand and contract: first add new columns or tables and write to both, then move reads to the new structure, and only in a later release remove the old one. That way a rollback of the code never meets a schema it cannot handle.

> **Interview:** What is the difference between an A record and a CNAME record?

An A record maps a name directly to an IPv4 address, such as `api.example.com` to a VPS's IP. A CNAME maps a name to another host name, which is then resolved to an address, so it is ideal when a platform such as Vercel or Render gives you a host name and may change its IPs. A CNAME cannot sit at the zone apex alongside other required records, so for the apex you use the provider's A record or a DNS feature such as CNAME flattening or ALIAS records.

> **Interview:** What is a presigned URL and why would you use it for uploads?

A presigned URL is a storage URL that includes a signature created with the server's secret key, allowing one specific action, such as uploading one object under one key, until it expires. The API checks the user's permissions, the file type and size, then returns the URL, and the client uploads directly to S3 or R2. The API server does not have to stream large files through its memory, request size limits on platforms like Vercel are avoided, and storage credentials never leave the server.

> **Interview:** What are RPO and RTO, and how do they affect a backup strategy?

The Recovery Point Objective is the maximum amount of data, measured in time, the business can afford to lose; the Recovery Time Objective is the maximum time the system may be down while recovering. A daily dump gives an RPO of up to 24 hours, so a lower RPO needs point-in-time recovery or replication. A low RTO needs scripted, practised restores and possibly a standby replica. Both should be agreed with the client, met with the 3-2-1 rule, and verified by regularly restoring backups into a test database.

> **Interview:** What would you monitor for a production API, and how?

I would monitor the four golden signals: latency (p95 and p99, not just the average), traffic, error rate and saturation such as CPU, memory, disk and database connections. I would add an external uptime monitor on the health endpoint and certificate expiry, Sentry for unhandled errors tagged with environment and release, and structured JSON logs with request IDs, redacted secrets and a retention period. Alerts go only on user-facing symptoms, so the team trusts them, while detailed metrics and traces sit on dashboards for investigation.
