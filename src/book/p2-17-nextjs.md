# Chapter 17: Next.js

React (Chapter 16) gives you components and state, but a real website needs much more: URLs and routing, pages that search engines can read, fast first loads on slow phones, images in the right size, fonts that do not flash, forms that save data, API endpoints, authentication and a way to deploy all of it. **Next.js** is the React framework that answers all of these questions in one project. Your own portfolio site is a Next.js app, and so is the Pillpoint web dashboard.

Next.js also changes where your code runs. In a Vite app, every component runs in the browser. In Next.js, most components run on the **server**, read data directly, and send finished HTML and a small amount of JavaScript to the browser. Knowing which code runs where, when it runs (at build time or per request), and what gets cached is the core skill of a Next.js developer. Most confusing Next.js bugs, such as "window is not defined", hydration mismatches, stale data after an update or a secret leaking into the browser, come from getting one of those three questions wrong.

This chapter uses the current stable release, **Next.js 16** (16.4 at the time of writing), with React 19. Your portfolio runs on Next.js 15.5, so the chapter points out every difference between 15 and 16 that you will meet when you upgrade it. We start with why Next.js exists and finish by building the Pillpoint medicine search end to end: a searchable, cached, streamed page that talks to a NestJS API, with a Server Action, a Route Handler and a protected dashboard.

**What you will learn in this chapter**

- What problems a React single-page app has, and how Next.js solves them
- Creating a project with `create-next-app` and what every file is for
- App Router file conventions: `page`, `layout`, `loading`, `error`, `not-found`, `route` and more
- Dynamic segments, route groups, parallel routes and intercepting routes
- Server Components and Client Components in Next.js, and the `"use client"` boundary
- Rendering strategies: SSR, SSG, ISR, CSR, streaming and Partial Prerendering
- Data fetching and caching: Cache Components with `"use cache"`, and the previous caching model
- Server Actions for forms and mutations
- Route Handlers (`route.ts`) as an API
- Proxy (`proxy.ts`, formerly middleware)
- The Metadata API and SEO: titles, Open Graph images, sitemap and robots
- `next/image`, `next/font`, `next/link`, `next/script` and `next/dynamic`
- Environment variables and `NEXT_PUBLIC_`
- Authentication patterns, and connecting to a NestJS backend
- `next.config.ts`, project structure, building and deploying to Vercel
- Core Web Vitals, and the common errors (hydration mismatch and others) with their fixes

> **Analogy:** Throughout this chapter, think of a Next.js app as **a restaurant with a kitchen and a dining room**. The **server** is the kitchen: it has the ingredients (database, secrets) and prepares the dishes (HTML). The **browser** is the dining room: guests can only interact with what is brought to their table. **Server Components** are dishes cooked fully in the kitchen. **Client Components** are table-side dishes that need a waiter at the table (JavaScript) to finish, such as a sizzling plate. **Caching** is keeping popular dishes ready on the pass so they are served instantly. **Build time** is the morning prep before the doors open; **request time** is cooking to order.

## 17.1 The problem Next.js solved

A React app built with a plain bundler is a **single-page application (SPA)** rendered on the client, which is called **client-side rendering (CSR)**. The server sends an almost empty HTML file:

```html
<!doctype html>
<html>
  <head><title>Pillpoint</title></head>
  <body>
    <div id="root"></div>                         <!-- empty until JavaScript runs -->
    <script type="module" src="/assets/index-4f2a.js"></script>
  </body>
</html>
```

Then the browser must download the JavaScript bundle, run React, fetch data from the API, and only then draw the page.

```text
CSR (plain React SPA)
  browser ── GET / ──────────────────► server
          ◄── empty HTML
          ── GET bundle.js (300 KB) ─►
          ◄── bundle.js
     run React (blank screen)
          ── GET /api/medicines ─────►
          ◄── JSON
     render content (finally visible)

Server rendering (Next.js)
  browser ── GET / ──────────────────► server fetches data, renders HTML
          ◄── full HTML (content visible at once)
          ── small JS ───────────────► hydrate the buttons
```

That causes four real problems:

| Problem | Why it happens | Who suffers |
|---|---|---|
| **Slow first view** | Nothing shows until the bundle downloads, runs and fetches data | Users on mid-range phones and slow 3G/4G networks |
| **Weak SEO and link previews** | Crawlers and link-preview bots may see an empty `<div id="root">` | Your portfolio on Google, Pillpoint links shared on WhatsApp |
| **Request waterfalls** | Code must load before the data request can even start | Every first visit |
| **Everything is DIY** | Routing, code splitting, image optimisation, API endpoints and server rendering are separate tools you must wire together | You, on every project |

> **The problem it solved:** Server-rendered pages were normal in the PHP and Rails era, but by the mid-2010s frontends had moved to client-rendered React, losing fast first loads and SEO. Rendering React on the server was possible but hard to set up. In **October 2016**, the company **ZEIT** (renamed **Vercel** in 2020), led by **Guillermo Rauch**, released **Next.js**: a zero-configuration framework where each file in a `pages/` folder became a server-rendered route. It added static generation (`getStaticProps`) and **Incremental Static Regeneration** in 2020. In 2022, Next.js 13 introduced the **App Router** (`app/` folder), built on React Server Components, and it became stable in 13.4 in 2023. Next.js 15 (2024) moved to React 19 and stopped caching data by default. Next.js 16 (October 2025) made Turbopack the default bundler, renamed middleware to **proxy**, and introduced **Cache Components** with the `"use cache"` directive.

> **Difference:** **App Router vs Pages Router.** The **Pages Router** (`pages/` folder) is the original Next.js model: every page is a Client Component, and data is fetched with special functions such as `getServerSideProps` and `getStaticProps`. The **App Router** (`app/` folder) uses React Server Components, nested layouts, streaming, Server Actions and the newer caching model. The Pages Router is still supported for old projects, but all new work, including this chapter and your portfolio, uses the App Router.

> **In one line:** Next.js is a React framework that renders on the server, so pages load fast and are visible to search engines, and it bundles routing, data fetching, APIs and optimisation into one project.

> **Looking ahead:** Next.js is no longer the only framework built around server rendering for React. React Router (which absorbed the Remix framework) and newer projects such as TanStack Start offer similar features, and several of them are adding support for React Server Components. Expect the core ideas of this chapter, Server Components, streaming, server functions and explicit caching, to become normal across React frameworks rather than a Next.js speciality. The file names and config options will differ from one framework to another. What to learn now: the server and client boundary, how data flows from server to browser, and how caching works, because those ideas will carry over to whichever framework a future client uses.

## 17.2 Creating a project

### `create-next-app`

```bash
npx create-next-app@latest pillpoint-web
```

You are asked one question first:

```text
Would you like to use the recommended Next.js defaults?
    Yes, use recommended defaults - TypeScript, ESLint, No React Compiler,
         Tailwind CSS, No src/ directory, App Router, Cache Components,
         AGENTS.md
    No, reuse previous settings
    No, customize settings - Choose your own preferences
```

If you choose to customise, the prompts are:

| Prompt | Recommended answer | What it does |
|---|---|---|
| TypeScript? | Yes | Creates `tsconfig.json` and `.tsx` files |
| Linter? | ESLint | ESLint flat config with Next.js rules (`next lint` was removed in 16; run `eslint` directly) |
| React Compiler? | Optional | Automatic memoisation (Chapter 16, section 16.11); slower builds |
| Tailwind CSS? | Yes | Tailwind v4 with `@import "tailwindcss"` (Chapter 13) |
| `src/` directory? | Your choice | Puts `app/` inside `src/` (the portfolio uses `src/`) |
| App Router? | Yes | Uses `app/` instead of `pages/` |
| Cache Components? | Yes for new apps | Enables `cacheComponents` and the `"use cache"` model (section 17.8) |
| Import alias? | `@/*` | Lets you write `@/components/Nav` instead of `../../components/Nav` |
| AGENTS.md? | Yes if you use AI coding tools | A file that points coding agents to the docs bundled for your exact version |

The same choices as flags, for scripts and CI:

```bash
npx create-next-app@latest pillpoint-web --ts --tailwind --eslint --app --src-dir \
  --import-alias "@/*" --use-npm
```

```bash
cd pillpoint-web
npm run dev        # development server with Turbopack, http://localhost:3000
npm run build      # production build (type-checks and prerenders)
npm run start      # serve the production build
npm run lint       # ESLint
```

Next.js 16 needs **Node.js 20.9 or newer** and TypeScript 5.1 or newer.

> **Tip:** Since Next.js 16.3, the `next` package ships its documentation inside `node_modules/next/dist/docs/`, matching your installed version exactly. When a blog post or an AI assistant shows you an API that does not seem to exist, check those files: they are the truth for your version.

### The project tree

```text
pillpoint-web/
├── src/
│   └── app/
│       ├── layout.tsx       root layout: <html>, <body>, fonts, metadata
│       ├── page.tsx         the page at "/"
│       ├── globals.css      Tailwind import and global styles
│       └── favicon.ico      becomes /favicon.ico automatically
├── public/                  static files served from the site root (/next.svg)
├── next.config.ts           Next.js configuration
├── next-env.d.ts            Next.js type references (generated; do not edit)
├── tsconfig.json            TypeScript configuration with the "next" plugin
├── eslint.config.mjs        ESLint flat config with Next.js rules
├── postcss.config.mjs       PostCSS with @tailwindcss/postcss (when used)
├── package.json             scripts and dependencies
├── AGENTS.md                guidance for AI coding agents (optional)
├── .gitignore               ignores node_modules, .next, .env*.local, .vercel
└── .next/                   build output and caches (generated; never commit)
```

### `package.json`

```json
{
  "name": "pillpoint-web",
  "private": true,
  "scripts": {
    "dev": "next dev",
    "build": "next build",
    "start": "next start",
    "lint": "eslint"
  },
  "dependencies": {
    "next": "16.4.5",
    "react": "19.3.0",
    "react-dom": "19.3.0"
  },
  "devDependencies": {
    "@types/node": "^20",
    "@types/react": "^19",
    "@types/react-dom": "^19",
    "eslint": "^9",
    "eslint-config-next": "16.4.5",
    "tailwindcss": "^4",
    "typescript": "^5"
  }
}
```

`next` and `eslint-config-next` are pinned to the same exact version; keep them in step when you upgrade. The App Router uses React's newest features, so always upgrade `react` and `react-dom` together with `next`.

### `tsconfig.json` additions

```json
{
  "compilerOptions": {
    "jsx": "react-jsx",
    "moduleResolution": "bundler",
    "plugins": [{ "name": "next" }],
    "paths": { "@/*": ["./src/*"] }
  },
  "include": ["next-env.d.ts", "**/*.ts", "**/*.tsx", ".next/types/**/*.ts"]
}
```

- The `next` **plugin** gives your editor warnings for Next-specific mistakes, such as using a hook in a Server Component.
- `.next/types/**/*.ts` includes **generated route types**. Next.js generates global helpers `PageProps<"/route">` and `LayoutProps<"/route">` from your folders, so `params` is typed correctly for each route (section 17.4).
- `"paths"` defines the `@/` alias. Your portfolio uses exactly `"@/*": ["./src/*"]`.

### Upgrading an existing app (your portfolio)

Your portfolio's `package.json` pins `"next": "15.5.28"` and `"react": "19.2.0"`. To move it to Next.js 16:

```bash
npx @next/codemod@canary upgrade latest   # upgrades packages and rewrites known patterns
npm run build                             # then fix whatever the build reports
```

| Change in Next.js 16 | What to do in the portfolio |
|---|---|
| `middleware.ts` renamed to `proxy.ts` | Not used in the portfolio; use `proxy.ts` for new code |
| Turbopack is the default for `dev` and `build` | Nothing; use `--webpack` only for custom webpack setups |
| Synchronous `params`, `searchParams`, `cookies()`, `headers()` removed | Always `await` them (already required style in 15) |
| `next lint` removed, `next build` no longer lints | Keep `"lint": "eslint ."` (the portfolio already does) |
| Parallel route slots need `default.tsx` | Add one per slot if you add parallel routes |
| `revalidateTag(tag)` needs a second argument | Use `revalidateTag(tag, "max")` or `updateTag(tag)` |
| `next/image` defaults changed (`qualities` is `[75]`, longer cache TTL, local `src` with query strings needs `images.localPatterns`) | Check any `quality` props and query-string image URLs |
| Automatic `scroll-behavior: smooth` during navigation removed | Add `data-scroll-behavior="smooth"` to `<html>` if you rely on it |

> **Note:** Next.js 15 is still supported for a while after 16, so upgrading the portfolio is not urgent. Cache Components (`cacheComponents: true`) is a separate, opt-in change: an existing app can run on Next.js 16 with the previous caching model and migrate route by route later.

## 17.3 App Router file conventions

In the App Router, **folders define routes** and **special file names define what each route shows**. A folder becomes a URL segment only when it contains a `page.tsx` (or a `route.ts`).

```text
src/app/
├── layout.tsx                 wraps every page
├── page.tsx                   /
├── not-found.tsx              shown for unknown URLs and notFound()
├── global-error.tsx           catches errors in the root layout itself
├── medicines/
│   ├── layout.tsx             wraps /medicines and its children
│   ├── page.tsx               /medicines
│   ├── loading.tsx            instant loading UI (a Suspense boundary)
│   ├── error.tsx              error UI for this segment (an error boundary)
│   └── [id]/
│       └── page.tsx           /medicines/m1, /medicines/m2 ...
└── api/
    └── health/
        └── route.ts           GET /api/health (no UI, an HTTP endpoint)
```

| File | Purpose | Server or client |
|---|---|---|
| `page.tsx` | The UI unique to a route; makes the route public | Server by default |
| `layout.tsx` | UI shared by a segment and its children; **keeps state** across navigation | Server by default |
| `template.tsx` | Like a layout, but **re-mounted** on every navigation | Server by default |
| `loading.tsx` | Loading UI shown instantly while the segment's content streams in | Server by default |
| `error.tsx` | Error UI for the segment, with a retry button | **Must be client** |
| `global-error.tsx` | Error UI when the root layout fails; must render `<html>` and `<body>` | **Must be client** |
| `not-found.tsx` | UI for `notFound()` and unmatched URLs | Server by default |
| `forbidden.tsx`, `unauthorized.tsx` | UI for `forbidden()` / `unauthorized()` (experimental, behind `authInterrupts`) | Server by default |
| `route.ts` | An HTTP endpoint (GET, POST, ...) instead of a page | Server only |
| `default.tsx` | Fallback for a parallel route slot (section 17.5) | Server by default |

Special **metadata files** also live in `app/`: `favicon.ico`, `icon.png`, `apple-icon.png`, `opengraph-image.tsx`, `twitter-image.tsx`, `sitemap.ts`, `robots.ts` and `manifest.ts` (section 17.12).

### How the files nest

For one segment, Next.js wraps the files in this fixed order:

```text
<Layout>
  <Template>
    <ErrorBoundary fallback={<Error />}>          ← error.tsx
      <Suspense fallback={<Loading />}>           ← loading.tsx
        <ErrorBoundary fallback={<NotFound />}>   ← not-found.tsx
          <Page />                                ← page.tsx
        </ErrorBoundary>
      </Suspense>
    </ErrorBoundary>
  </Template>
</Layout>
```

Nested segments repeat this structure inside the parent's `page` slot, so `/medicines/m1` renders the root layout, then the medicines layout, then the `[id]` page.

> **Common mistake:** Expecting `error.tsx` to catch an error thrown in the `layout.tsx` of the **same** folder. As the tree shows, the error boundary sits **inside** the layout, so it cannot catch it. Errors in a layout go to the parent segment's `error.tsx`; errors in the root layout need `global-error.tsx`.

### Layouts

```tsx
// src/app/layout.tsx: the ROOT layout (required, must render <html> and <body>)
import type { Metadata } from "next";
import { Geist } from "next/font/google";
import Link from "next/link";
import "./globals.css";

const geist = Geist({ subsets: ["latin"], variable: "--font-geist", display: "swap" });

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000"),
  title: { default: "Pillpoint", template: "%s · Pillpoint" },
  description: "Find which nearby pharmacy has your medicine in stock.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={geist.variable}>
      <body className="min-h-dvh font-sans">
        <header className="border-b p-4">
          <nav className="flex gap-4">
            <Link href="/">Pillpoint</Link>
            <Link href="/medicines">Search</Link>
          </nav>
        </header>
        <main className="mx-auto max-w-3xl p-4">{children}</main>
      </body>
    </html>
  );
}
```

`children` is the page (or nested layout) for the current URL. When the user navigates from `/medicines` to `/medicines/m1`, the root layout is **not** re-rendered or re-mounted: its state, scroll position and any open menus stay as they are. Only the part that changed is fetched and swapped.

> **Difference:** **`layout.tsx` vs `template.tsx`.** A layout **persists** across navigations between its child routes: it is rendered once and keeps state. A template is **re-created** on every navigation: state resets and effects run again. Use a layout for navbars and sidebars; use a template only when you want something to reset each time, such as an enter animation or a per-page analytics effect.

> **Real-world example:** The portfolio's `src/app/layout.tsx` is a textbook root layout. It loads six fonts with `next/font/google` and puts their CSS variables on `<html>`, defines site-wide `metadata` and `viewport`, injects JSON-LD structured data in `<head>`, and renders site-wide pieces that must appear on every page: a skip link, decorative glow elements, the `ScrollProgress` bar, the `CursorSpot` effect and the `Toast` container. The home page (`page.tsx`) and the CV page (`cv/page.tsx`) only render their own content.

### Pages

```tsx
// src/app/page.tsx: the page at "/"
export default function HomePage() {
  return (
    <section className="grid gap-4">
      <h1 className="text-3xl font-bold">Find your medicine nearby</h1>
      {/* A plain HTML form: works with no JavaScript; submits to /medicines?q=... */}
      <form action="/medicines" className="flex gap-2">
        <input name="q" placeholder="e.g. Panadol" className="flex-1 rounded border p-2" />
        <button className="rounded bg-emerald-700 px-4 text-white">Search</button>
      </form>
    </section>
  );
}
```

> **In one line:** In the App Router, folders are URL segments and special files (`page`, `layout`, `loading`, `error`, `not-found`, `route`) decide what each segment renders and how it loads and fails.

## 17.4 Routing in depth

### Dynamic segments

A folder name in square brackets is a **dynamic segment**: it matches any value and passes it to the page as `params`.

| Folder | Matches | `params` |
|---|---|---|
| `app/medicines/[id]/page.tsx` | `/medicines/m1` | `{ id: "m1" }` |
| `app/[city]/[medicine]/page.tsx` | `/lahore/panadol` | `{ city: "lahore", medicine: "panadol" }` |
| `app/docs/[...slug]/page.tsx` (catch-all) | `/docs/a/b/c` | `{ slug: ["a", "b", "c"] }` |
| `app/docs/[[...slug]]/page.tsx` (optional catch-all) | `/docs` and `/docs/a/b` | `{ slug: undefined }` or `{ slug: ["a", "b"] }` |

```tsx
// src/app/medicines/[id]/page.tsx
import { notFound } from "next/navigation";
import { getMedicine } from "@/lib/api";

export default async function MedicinePage({ params }: PageProps<"/medicines/[id]">) {
  const { id } = await params;                // params is a Promise: await it
  const med = await getMedicine(id);
  if (!med) notFound();                       // stops rendering, shows not-found.tsx

  return (
    <article>
      <h1 className="text-2xl font-bold">{med.name}</h1>
      <p>{med.pharmacy}, {med.city} · Rs {med.priceRs}</p>
    </article>
  );
}
```

`PageProps<"/medicines/[id]">` is a global type generated from your folders, so `params` is typed as `Promise<{ id: string }>`. Without it you would write the type by hand: `{ params: Promise<{ id: string }> }`.

> **Common mistake:** Reading `params.id` directly, as in old tutorials. Since Next.js 15, `params` and `searchParams` are **Promises**, and Next.js 16 removed the temporary synchronous access. You must `await params` in a Server Component, or call `use(params)` in a Client Component.

### `generateStaticParams`

To prerender known dynamic pages at build time, export `generateStaticParams`:

```tsx
// Prerender the most popular medicines at build; others render on first request
export async function generateStaticParams() {
  const popular = await fetch(`${process.env.API_URL}/medicines/popular`).then((r) => r.json());
  return popular.map((m: { id: string }) => ({ id: m.id }));
}
```

### Search parameters

`searchParams` holds the query string (`/medicines?q=panadol&page=2`). Each value is `string`, `string[]` (for repeated keys) or `undefined`.

```tsx
export default async function MedicinesPage({ searchParams }: PageProps<"/medicines">) {
  const { q, page } = await searchParams;
  const query = typeof q === "string" ? q : "";             // narrow string | string[]
  const pageNo = Math.max(1, Number(page) || 1);
  return <p>Searching “{query}”, page {pageNo}</p>;
}
```

Reading `searchParams` makes the page depend on the request, so it cannot be fully prerendered. With Cache Components, put that part inside `<Suspense>` (section 17.7).

### Route groups and private folders

| Folder pattern | Effect |
|---|---|
| `(marketing)/about/page.tsx` | **Route group**: the folder name in brackets is **not** part of the URL (`/about`). Use it to organise routes or give a group its own layout. |
| `_components/Button.tsx` | **Private folder**: an underscore prefix means "never a route". Use it to keep components next to the routes that use them. |

```text
app/
├── (marketing)/
│   ├── layout.tsx           marketing layout: big header, footer
│   ├── page.tsx             /
│   └── pricing/page.tsx     /pricing
├── (dashboard)/
│   ├── layout.tsx           dashboard layout: sidebar, user menu
│   └── dashboard/
│       ├── page.tsx         /dashboard
│       └── stock/page.tsx   /dashboard/stock
└── _lib/
    └── format.ts            not a route
```

### Linking and navigating

```tsx
import Link from "next/link";

// Client-side navigation: no full page reload; the target is prefetched
<Link href="/medicines/m1">Panadol</Link>
<Link href={{ pathname: "/medicines", query: { q: "panadol" } }}>Search Panadol</Link>
<Link href="/dashboard" prefetch={false}>Dashboard</Link>   {/* no prefetch */}
```

`<Link>` renders a normal `<a>` tag, so it works without JavaScript and is crawlable. When it scrolls into view, Next.js **prefetches** the target route's static parts in the background, so clicking it feels instant.

In Client Components, the `next/navigation` hooks give you the router:

```tsx
"use client";
import { usePathname, useRouter, useSearchParams } from "next/navigation";

export function SortSelect() {
  const router = useRouter();
  const pathname = usePathname();            // "/medicines"
  const searchParams = useSearchParams();    // read-only URLSearchParams

  function setSort(sort: string) {
    const params = new URLSearchParams(searchParams);
    params.set("sort", sort);
    router.push(`${pathname}?${params}`);    // also: router.replace, router.back, router.refresh
  }

  return (
    <select
      defaultValue={searchParams.get("sort") ?? "distance"}
      onChange={(e) => setSort(e.target.value)}
    >
      <option value="distance">Nearest</option>
      <option value="price">Cheapest</option>
    </select>
  );
}
```

In Server Components and Server Actions, use `redirect("/login")` and `notFound()` from `next/navigation` instead.

> **Difference:** **`<Link>` vs `router.push` vs `redirect`.** `<Link>` is for navigation the user clicks; it is an accessible link, crawlable and prefetched. `router.push()` is for navigating from client code after something happens, such as a successful form submit. `redirect()` runs on the **server** (in a Server Component, Server Action or Route Handler) and sends the user somewhere else before any page is shown.

> **Common mistake:** Importing `useRouter` from `next/router` in the App Router. That is the **Pages Router** hook and throws "NextRouter was not mounted". In `app/`, always import from `next/navigation`.

> **In one line:** Square brackets create dynamic segments whose `params` you must `await`, round brackets group routes without changing URLs, and `<Link>` gives prefetched client-side navigation.

> **Looking ahead:** Browsers have shipped the **View Transitions API**, which animates smoothly from one page state to the next without a heavy animation library. React has been working on a `<ViewTransition>` component, and Next.js has an experimental option to use it during navigation. Expect animated page changes, such as a medicine card growing into its detail page, to become a built-in feature of routing instead of custom code. Support across browsers is still growing, so these animations should stay an extra layer on top of a page that works without them. What to learn now: how client-side navigation and layouts work, and the basic CSS of view transitions, so you can add them when they become stable.

## 17.5 Parallel and intercepting routes

These two advanced conventions are often used together to build modals that have their own URL.

### Parallel routes: slots

A folder starting with `@` is a **slot**. A layout receives each slot as a prop next to `children`, and can render several pages side by side at the same time.

```text
app/(dashboard)/dashboard/
├── layout.tsx         receives { children, stats, alerts }
├── page.tsx           the main content (children)
├── @stats/
│   ├── page.tsx       a stock statistics panel
│   └── default.tsx    fallback when the slot has no match
└── @alerts/
    ├── page.tsx       low-stock alerts panel
    └── default.tsx
```

```tsx
// app/(dashboard)/dashboard/layout.tsx
export default function DashboardLayout({ children, stats, alerts }: LayoutProps<"/dashboard">) {
  return (
    <div className="grid gap-4 md:grid-cols-3">
      <div className="md:col-span-2">{children}</div>
      <aside className="grid gap-4">{stats}{alerts}</aside>
    </div>
  );
}
```

Each slot loads, streams and fails independently, with its own `loading.tsx` and `error.tsx`. A slow alerts query does not hold back the stats panel.

> **Warning:** Since Next.js 16, **every** slot must have a `default.tsx`, or the build fails. `default.tsx` is what the slot shows when the current URL has no matching page inside it (for example after a full page reload on a sub-route). Return `null` to show nothing.

### Intercepting routes: a modal with a URL

**Intercepting routes** let a route be shown "inside" the current page during client navigation, while a direct visit or a reload shows the full page. The folder prefix says which level to intercept: `(.)` same level, `(..)` one level up, `(..)(..)` two levels up, `(...)` from the root.

```text
app/
├── layout.tsx                   renders {children} and {modal}
├── pharmacies/[id]/page.tsx     the full pharmacy page
└── @modal/
    ├── default.tsx              returns null: no modal by default
    └── (.)pharmacies/[id]/
        └── page.tsx             the same URL, shown as a modal
```

```tsx
// app/layout.tsx (excerpt): render the slot next to the page
export default function RootLayout({ children, modal }: LayoutProps<"/">) {
  return (
    <html lang="en">
      <body>
        {children}
        {modal}
      </body>
    </html>
  );
}
```

```tsx
// components/Modal.tsx
"use client";
import { useRouter } from "next/navigation";
import type { ReactNode } from "react";

export function Modal({ children }: { children: ReactNode }) {
  const router = useRouter();
  return (
    <div role="dialog" aria-modal="true" className="fixed inset-0 grid place-items-center bg-black/50">
      <div className="rounded-xl bg-white p-6">
        {children}
        <button onClick={() => router.back()}>Close</button>   {/* back = close */}
      </div>
    </div>
  );
}
```

```tsx
// app/@modal/(.)pharmacies/[id]/page.tsx
import { Suspense } from "react";
import { Modal } from "@/components/Modal";

export default function PharmacyModal({ params }: PageProps<"/pharmacies/[id]">) {
  return (
    <Modal>
      <Suspense fallback={<p>Loading…</p>}>
        <QuickView params={params} />
      </Suspense>
    </Modal>
  );
}

async function QuickView({ params }: Pick<PageProps<"/pharmacies/[id]">, "params">) {
  const { id } = await params;
  return <h2>Pharmacy {id}: quick view</h2>;
}
```

Now clicking a pharmacy in the search results opens a modal and changes the URL to `/pharmacies/p7`. The user can share that URL; opening it directly shows the full pharmacy page. The back button closes the modal.

> **In one line:** Parallel routes (`@slot`) render several pages in one layout, and intercepting routes (`(.)folder`) show a route inside the current page, together giving you shareable modals.

## 17.6 Server Components and Client Components in Next.js

Chapter 16 (section 16.19) introduced the idea. In the App Router it is the everyday reality: **every component is a Server Component unless you opt out**.

### What each kind can do

| Need | Server Component | Client Component |
|---|---|---|
| Fetch data from a database or API close to the source | ✅ | via an API call or a Server Function |
| Use secrets (`API_URL`, `JWT_SECRET`) | ✅ | ❌ never |
| Keep large libraries out of the browser bundle | ✅ | ❌ shipped to the browser |
| `async`/`await` directly in the component | ✅ | ❌ (use `use()` or a library) |
| `useState`, `useReducer`, `useEffect`, `useRef` | ❌ | ✅ |
| Event handlers (`onClick`, `onChange`) | ❌ | ✅ |
| Browser APIs (`window`, `localStorage`, `navigator`) | ❌ | ✅ (in effects or handlers) |
| Context providers and consumers | ❌ | ✅ |

### The `"use client"` boundary

Put `"use client"` as the very first line of a file to make that file, **and everything it imports**, part of the client bundle.

```tsx
// src/app/cv/DownloadButton.tsx (from your portfolio)
"use client";

export function DownloadButton() {
  return (
    <button type="button" className="btn btn-primary btn-sm" onClick={() => window.print()}>
      Download PDF
    </button>
  );
}
```

```tsx
// src/app/cv/page.tsx (a Server Component) imports it like any component
import { DownloadButton } from "./DownloadButton";

export default function CvPage() {
  return (
    <main>
      <h1>Curriculum Vitae</h1>
      <DownloadButton />   {/* the only part of this page that needs JavaScript */}
    </main>
  );
}
```

The CV page's text, experience list and skills are rendered on the server and arrive as HTML with no component JavaScript. Only the tiny `DownloadButton` ships code, because `onClick` and `window.print()` need the browser.

```text
CvPage (server)
├── Nav (client: menu state)          "use client" in Nav.tsx
├── Reveal (client: IntersectionObserver)
├── <h1>, cv sections (server: plain HTML)
├── DownloadButton (client: onClick)  "use client" in DownloadButton.tsx
└── Footer (server)
```

> **Key idea:** Push `"use client"` **down** to the smallest interactive leaf. Making a whole page a Client Component because one button needs `onClick` ships the entire page's code to the browser and loses direct server data access.

### Passing data across the boundary

Props from a Server Component to a Client Component are **serialised** (turned into data and sent over the network), so they must be serialisable: strings, numbers, booleans, `null`, plain objects, arrays, `Date`, `Map`, `Set`, Promises, JSX, and Server Functions. Ordinary functions and class instances are not allowed.

```tsx
// ❌ Error: functions cannot be passed to Client Components
<ContactButton onContact={(id) => console.log(id)} />

// ✅ Pass data; let the client component own its handlers
<ContactButton donorId={donor.id} />

// ✅ Or pass a Server Function (marked "use server"), which the client can call
<ReserveForm action={reserveMedicine} />
```

### Server Components inside Client Components

A Client Component **cannot import** a Server Component (the import would pull it into the client bundle). But it **can render** one that a Server Component passes in as `children` or another prop.

```tsx
// components/Collapsible.tsx
"use client";
import { useState, type ReactNode } from "react";

export function Collapsible({ title, children }: { title: string; children: ReactNode }) {
  const [open, setOpen] = useState(false);
  return (
    <section>
      <button aria-expanded={open} onClick={() => setOpen((o) => !o)}>{title}</button>
      {open && children}
    </section>
  );
}
```

```tsx
// app/medicines/[id]/page.tsx (server)
<Collapsible title="Side effects">
  <SideEffects medicineId={id} />   {/* a Server Component that queries the API */}
</Collapsible>
```

`SideEffects` is rendered on the server; the client only receives its output and decides whether to show it.

### Keeping server code on the server

```typescript
// src/lib/api.ts
import "server-only";   // importing this file from a Client Component fails the BUILD
```

```bash
npm install server-only
```

`server-only` turns an accidental leak of server code (and its secrets) into a build error instead of a security incident. The opposite package, `client-only`, protects browser-only modules.

### Client-only code: `next/dynamic` with `ssr: false`

Client Components are still **pre-rendered to HTML on the server** for the first load (SSR, Chapter 16). Code that touches `window` during render, or a library that cannot run in Node, must be loaded only in the browser:

```tsx
// src/components/hero/Hero.tsx (from your portfolio)
"use client";
import dynamic from "next/dynamic";

// Client-only, code-split canvas module (never rendered on the server)
const ParticleCore = dynamic(() => import("./ParticleCore"), { ssr: false });
```

> **Real-world example:** In the portfolio, `ParticleCore` is a hand-written Canvas 2D particle engine. Loading it with `dynamic(..., { ssr: false })` has two benefits: the server never tries to run canvas code, and its JavaScript is split into a separate chunk that loads **after** the hero HTML is visible, so it does not delay the Largest Contentful Paint. The README records the result: about 132 KB of first-load JavaScript on the home page, inside a 150 KB budget. Note that `ssr: false` is allowed only inside a Client Component.

> **Difference:** **Client Component vs client-only rendering.** A Client Component (`"use client"`) is still rendered to HTML on the server on first load, then hydrated in the browser. Client-only rendering (`dynamic(..., { ssr: false })`, or code inside `useEffect`) skips the server completely, so the server HTML contains only a placeholder. Use the second only for code that truly cannot run on the server.

> **In one line:** In the App Router everything is a Server Component by default; add `"use client"` only to small interactive leaves, pass them serialisable props, and guard server code with `server-only`.

> **From the past:** Server Components were not the only sign that the industry was moving work back to the server. In 2019 the Elixir framework **Phoenix** released **LiveView**, which renders pages on the server and sends small HTML updates over a WebSocket. In December 2020 **Basecamp** released **Hotwire** together with its email app HEY, built on the same idea: send HTML over the wire instead of JSON, and keep most logic on the server. Developers had spent the previous decade moving everything into large client-side JavaScript apps, and many found those apps slow to load and hard to maintain. The lesson for you: the line between server and client keeps moving with fashion and with real costs, so learn why each side exists. In Next.js you draw that line yourself with `"use client"`, and good apps keep it as close to the leaves of the tree as possible.

## 17.7 Rendering strategies

"Rendering" here means **turning components into HTML**. The question is **when** and **where** that happens.

| Strategy | When HTML is made | Where | Data freshness | Typical use |
|---|---|---|---|---|
| **CSR** (client-side rendering) | In the browser, after JS loads | Browser | Live | Highly interactive app behind a login |
| **SSG** (static site generation) | At **build** time | Build server | As old as the last deploy | Portfolio, docs, marketing pages |
| **SSR** (server-side rendering) | On **every request** | Server | Always fresh | Personalised pages, search results |
| **ISR** (incremental static regeneration) | At build, then **regenerated** in the background after a time or an event | Server | Fresh within minutes | Product pages, medicine pages, blogs |
| **Streaming** | Per request, sent in **chunks** as parts finish | Server | Fresh | Pages with slow sections |
| **PPR** (Partial Prerendering) | A static **shell** at build, dynamic **holes** streamed per request | Both | Mixed | Most real pages |

> **Analogy:** **SSG** is cooking everything in the morning prep and keeping it warm. **SSR** is cooking every order from scratch. **ISR** is cooking in the morning, but replacing a dish with a fresh batch every hour or when a supplier calls. **Streaming** is bringing the bread and salad first while the main course finishes. **Partial Prerendering** is a pre-set table (cutlery, bread, menu) waiting when you arrive, with the hot dishes brought out as they are ready.

> **Difference:** **SSR vs SSG vs ISR vs CSR.** SSG renders once at build time: fastest, but data is frozen until the next deploy. SSR renders on every request: always fresh, but every visitor waits for the server. ISR serves a static page and regenerates it in the background after a time limit or an on-demand trigger: almost as fast as SSG, almost as fresh as SSR. CSR sends an empty shell and renders in the browser: fine for private dashboards, poor for first load and SEO.

### How Next.js decides

During `next build`, Next.js tries to **prerender** each route. Anything that can be computed without a request becomes static. Code that needs request-time information makes that part **dynamic**:

- **Runtime APIs**: `cookies()`, `headers()`, `searchParams`, `connection()`, and `params` values not listed in `generateStaticParams`.
- **Uncached data**: a `fetch` or database query that is not cached.
- **Non-deterministic values** such as `Math.random()` or `new Date()` in the render path (with Cache Components, these must be inside a cached scope or after a runtime API).

The build output shows the result for every route:

```text
Route (app)
┌ ○ /                         ○  Static: prerendered at build time
├ ◐ /dashboard                ◐  Partial Prerender: shell + streamed parts
├ ◐ /medicines
├   /medicines/[id]
│ ├ ◐ /medicines/[id]
│ └ ○ /medicines/m1             (listed in generateStaticParams)
├ ƒ /api/health               ƒ  Dynamic: rendered on every request
├ ○ /robots.txt
└ ○ /sitemap.xml

ƒ Proxy (Middleware)
```

> **Tip:** Read this table after every `npm run build`. A page you expected to be static (○) that shows as dynamic (ƒ) usually reads `cookies()` or an uncached fetch somewhere in its tree. Catching this early saves server cost and keeps pages fast.

### Streaming with `loading.tsx` and `<Suspense>`

**Streaming** sends the HTML in pieces. The server immediately sends the parts that are ready (layout, headings, fallbacks), keeps the connection open, and sends each slow part when it finishes, together with a tiny script that swaps it into place.

```tsx
// app/medicines/loading.tsx: an automatic <Suspense> around the whole page
export default function Loading() {
  return <p role="status">Loading…</p>;
}
```

For finer control, wrap only the slow part:

```tsx
// app/medicines/page.tsx
import { Suspense } from "react";

export default function MedicinesPage({ searchParams }: PageProps<"/medicines">) {
  return (
    <section>
      <h1>Search medicines</h1>                         {/* sent immediately */}
      <Suspense fallback={<p>Loading results…</p>}>     {/* fallback sent immediately */}
        <Results searchParams={searchParams} />          {/* streamed when ready */}
      </Suspense>
    </section>
  );
}
```

### Partial Prerendering and Cache Components

With **Cache Components** enabled (`cacheComponents: true`, the default for new apps), every route is handled as Partial Prerendering:

1. At build time, Next.js renders everything it can: static markup, cached data (`"use cache"`, section 17.8), and the `fallback` of every `<Suspense>` boundary. This becomes the **static shell**, served instantly from a CDN.
2. At request time, the parts behind Suspense that read runtime data or uncached data are rendered and **streamed** into the shell.

```text
/medicines?q=panadol

STATIC SHELL (built once, served from the CDN)     STREAMED (per request)
┌────────────────────────────────────────────┐
│ header + nav                               │
│ <h1>Search medicines</h1>                  │
│ ┌───────────────────────────────┐          │
│ │ "Loading results…" (fallback) │ ◄────────┼──── <Results q="panadol" />
│ └───────────────────────────────┘          │     fills the hole when ready
└────────────────────────────────────────────┘
```

> **Common mistake:** With Cache Components on, reading runtime data (`await params`, `await searchParams`, `cookies()`) or doing an uncached `fetch` **outside** a `<Suspense>` boundary. The build fails with "Next.js encountered uncached or runtime data during prerendering", and in development the overlay suggests the fix. Either move that code into a child component wrapped in `<Suspense>`, or cache it with `"use cache"` if every user may see the same result. For dynamic routes, `generateStaticParams` tells Next.js which `params` to prerender.

### Static export

If a site has no server features at all, `output: "export"` in `next.config.ts` turns `next build` into a folder of plain HTML, CSS and JS (`out/`) that any static host can serve. Server Actions, Route Handlers that read requests, `cookies()`, Proxy and image optimisation are then unavailable.

> **In one line:** Next.js prerenders everything it can into a static shell at build time and streams the parts that need request data, giving you SSG, SSR, ISR and streaming in the same page.

> **From the past:** In 2010 **Twitter** relaunched its website as a client-rendered JavaScript app. Pages used "hashbang" URLs such as `twitter.com/#!/username`, and the browser had to download and run a large script before any tweet appeared. In 2012 Twitter's engineers published a blog post explaining that they had moved rendering back to the server and dropped the hashbang URLs. Their main measure was "time to first tweet", and server rendering made it much faster. The lesson for you: rendering everything in the browser has a real cost on first load, especially on slower phones, which is exactly the problem SSR, SSG and streaming in Next.js are designed to fix.

## 17.8 Data fetching and caching

### Fetching in Server Components

In a Server Component you simply `await` data. There is no `useEffect`, no loading state to manage by hand, and no API key in the browser.

```tsx
// Sequential: the second request waits for the first (a waterfall)
const pharmacy = await getPharmacy(id);
const stock = await getStock(pharmacy.id);

// Parallel: both requests start at once, then wait together
const [pharmacy2, reviews] = await Promise.all([getPharmacy(id), getReviews(id)]);
```

> **Common mistake:** Writing independent `await` calls one after another. Each waits for the previous one, so three 200 ms requests take 600 ms. Start independent requests together with `Promise.all`, or split them into separate components inside separate `<Suspense>` boundaries so each streams in on its own.

### Deduplicating with React `cache`

The same data is often needed in several places for one request: `generateMetadata`, the page and a nested component. React's `cache()` memoises a function **for the duration of one server request**.

```typescript
import { cache } from "react";

export const getPharmacy = cache(async (id: string) => {
  const res = await fetch(`${process.env.API_URL}/pharmacies/${id}`);
  return res.json();
}); // called three times in one request → one network call
```

### Caching with Cache Components (`"use cache"`)

> **The problem it solved:** Next.js 13 and 14 cached `fetch` results **by default**, and many developers were surprised by stale data after an update and by hidden caching rules. Next.js 15 reversed the default: nothing was cached unless you asked. Next.js 16 introduced **Cache Components**: caching becomes something you **declare** with a `"use cache"` directive, on any async function or component, and anything not cached runs at request time. The compiler builds the cache key from the function's arguments automatically.

Enable it in `next.config.ts` (new projects already have this):

```typescript
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  cacheComponents: true,     // "use cache", cacheLife, cacheTag and Partial Prerendering
  partialPrefetching: true,  // prefetch the static shell of linked routes
};

export default nextConfig;
```

Then mark what may be cached:

```typescript
// src/lib/api.ts
import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import type { Medicine } from "./types";

const API_URL = process.env.API_URL!;   // server-only variable

export async function searchMedicines(q: string): Promise<Medicine[]> {
  "use cache";                // cache the result; `q` becomes part of the cache key
  cacheLife("minutes");       // how long it stays fresh before revalidating
  cacheTag("medicines");      // a label so a mutation can expire it
  const res = await fetch(`${API_URL}/medicines?q=${encodeURIComponent(q)}`);
  if (!res.ok) throw new Error(`API error ${res.status}`);
  return res.json();
}

export async function getMedicine(id: string): Promise<Medicine | null> {
  "use cache";
  cacheLife("hours");
  cacheTag("medicines", `medicine-${id}`);   // a general tag and a specific one
  const res = await fetch(`${API_URL}/medicines/${encodeURIComponent(id)}`);
  if (res.status === 404) return null;
  if (!res.ok) throw new Error(`API error ${res.status}`);
  return res.json();
}
```

| API | Where | What it does |
|---|---|---|
| `"use cache"` | Top of an async function, component or file | Caches the return value; arguments and captured variables form the key |
| `cacheLife(profile)` | Inside a cached scope | Sets lifetime: built-in profiles such as `"seconds"`, `"minutes"`, `"hours"`, `"days"`, `"weeks"`, `"max"`, or `{ stale, revalidate, expire }` |
| `cacheTag(...tags)` | Inside a cached scope | Labels the entry for on-demand invalidation |
| `updateTag(tag)` | **Server Actions only** | Expires the tag immediately; the same request reads fresh data ("read your own writes") |
| `revalidateTag(tag, profile)` | Server Actions and Route Handlers | Marks the tag stale; the next visitor gets cached data while it refreshes in the background |
| `revalidatePath(path)` | Server Actions and Route Handlers | Revalidates everything for a URL path |
| `refresh()` | Server Actions only | Re-renders uncached data on the current page without touching the cache |

Rules to remember:

- A cached function **cannot** call `cookies()`, `headers()` or read `searchParams` inside itself. Read them outside and pass the **values** in as arguments, which then become part of the cache key.
- Arguments and return values must be **serialisable**.
- Pair every `"use cache"` with an explicit `cacheLife` so the lifetime is clear where you read the code.
- With the default in-memory cache handler, entries created at request time may not survive between serverless invocations; prerendered results are always reused. Platforms can provide a shared handler with `"use cache: remote"`.

> **Difference:** **`updateTag` vs `revalidateTag`.** `updateTag("medicine-m1")` is for the user who just made a change: it expires the cache immediately, so the page they return to shows their update. It works only in Server Actions. `revalidateTag("medicines", "max")` is **stale-while-revalidate**: visitors keep getting the cached version instantly while Next.js fetches a fresh one in the background. Use it from webhooks and Route Handlers when a small delay is acceptable.

### The previous caching model (Next.js 15, and 16 without Cache Components)

Your portfolio and many existing apps do not enable Cache Components. They use the earlier model, which is still supported:

```tsx
// Per-fetch caching options
const res = await fetch(`${API_URL}/medicines`, {
  next: { revalidate: 300, tags: ["medicines"] },  // ISR: cache for 5 minutes, tagged
});
const live = await fetch(`${API_URL}/stock/live`, { cache: "no-store" }); // never cache
```

```tsx
// Route segment config: exported constants in page.tsx or layout.tsx
export const revalidate = 3600;            // regenerate this page at most every hour
export const dynamic = "force-dynamic";    // always render per request
```

```typescript
// Non-fetch data (e.g. a direct Prisma query) in the previous model
import { unstable_cache } from "next/cache";
export const getCities = unstable_cache(async () => prisma.city.findMany(), ["cities"], {
  revalidate: 86400,
  tags: ["cities"],
});
```

| Previous model | Cache Components equivalent |
|---|---|
| `fetch(url, { next: { revalidate: 60 } })` | `"use cache"` + `cacheLife(...)` in the function that fetches |
| `fetch(url, { next: { tags: ["x"] } })` | `cacheTag("x")` |
| `export const revalidate = 3600` | `"use cache"` + `cacheLife("hours")` on the page or data |
| `export const dynamic = "force-dynamic"` | Nothing: uncached code is dynamic by default; wrap it in `<Suspense>` |
| `unstable_cache(fn, keys, opts)` | `"use cache"` inside `fn` |

When Cache Components is on, the route segment configs `dynamic`, `revalidate` and `fetchCache` are not used; Next.js reports them during the build so you can migrate each one.

> **Real-world example:** The portfolio has no external data at all: every word comes from `src/content/site.ts`, imported at build time. So every route, including `sitemap.xml`, `robots.txt` and the generated Open Graph image, is static (○). This is why it can be hosted cheaply and loads instantly. It does not need Cache Components until it starts reading data that changes, such as a blog from a CMS.

### Client-side fetching still has a place

For data that changes while the user watches (live device positions in NOX, a chat), or that depends on client-only state, fetch in Client Components with TanStack Query (Chapter 16, section 16.16) or receive updates over Socket.IO (Chapter 25). A common pattern is to load the first data on the server and let the client keep it fresh.

> **In one line:** Fetch directly in Server Components, run independent requests in parallel, and decide explicitly what is cached with `"use cache"`, `cacheLife` and `cacheTag`, invalidating with `updateTag` or `revalidateTag` after changes.

> **Looking ahead:** Cache Components and the `"use cache"` directive are opt-in today, and the previous caching model still works. Given the direction of the last few Next.js releases, expect explicit, declared caching with a static shell and streamed dynamic parts to become the normal way to build new Next.js apps, and the older route-level options to fade from tutorials. Hosting platforms are also likely to offer better tools for seeing what is cached and why. What to learn now: for every piece of data, ask whether it is public or per-user, how stale it may be, and which event should refresh it, because those answers decide your caching code in any version.

## 17.9 Server Actions and forms

A **Server Function** is an async function marked with `"use server"` that always runs on the server but can be called from the client. When it is used to change data, usually from a form, it is called a **Server Action**. React and Next.js create a hidden endpoint for it and send a POST request when the client calls it, so you never write the fetch yourself.

```text
<form action={reserveMedicine}>   (browser)
        │  user submits
        ▼
POST /medicines/m1  (hidden action ID + FormData)  ── handled by Next.js
        │
        ▼
reserveMedicine(prevState, formData)   (server)
   ├── validate with Zod
   ├── check the session
   ├── call NestJS  POST /reservations
   └── updateTag("medicine-m1")
        │
        ▼
new state + fresh RSC payload streamed back → UI updates
```

### Defining an action

```typescript
// src/app/medicines/[id]/actions.ts
"use server"; // every export of this file is a Server Function

import { updateTag } from "next/cache";
import { z } from "zod";

const reserveSchema = z.object({
  medicineId: z.string().min(1),
  quantity: z.coerce.number().int().min(1).max(5),
  phone: z.string().regex(/^03\d{9}$/, "Use the format 03XXXXXXXXX"),
});

export type ReserveState = { ok: boolean; message: string };

export async function reserveMedicine(_prev: ReserveState, formData: FormData): Promise<ReserveState> {
  // 1. Validate: never trust FormData; anyone can POST to an action
  const parsed = reserveSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) {
    return { ok: false, message: parsed.error.issues[0]?.message ?? "Invalid input" };
  }

  // 2. Authorise (section 17.15): const session = await verifySession();

  // 3. Call the NestJS API from the server (the API URL never reaches the browser)
  const res = await fetch(`${process.env.API_URL}/reservations`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(parsed.data),
  });
  if (!res.ok) return { ok: false, message: "Could not reserve. Please try again." };

  // 4. Expire the cached medicine so the page shows the new stock immediately
  updateTag(`medicine-${parsed.data.medicineId}`);
  return { ok: true, message: "Reserved. The pharmacy will hold it for 2 hours." };
}
```

### Using it from a form

```tsx
// src/app/medicines/[id]/ReserveForm.tsx
"use client";

import { useActionState } from "react";
import { reserveMedicine, type ReserveState } from "./actions";

const initial: ReserveState = { ok: false, message: "" };

export function ReserveForm({ medicineId }: { medicineId: string }) {
  const [state, formAction, isPending] = useActionState(reserveMedicine, initial);

  return (
    <form action={formAction} className="grid max-w-sm gap-2">
      <input type="hidden" name="medicineId" value={medicineId} />
      <label htmlFor="quantity">Quantity</label>
      <input id="quantity" name="quantity" type="number" min={1} max={5} defaultValue={1} />
      <label htmlFor="phone">Phone</label>
      <input id="phone" name="phone" inputMode="tel" placeholder="03XXXXXXXXX" />
      <button type="submit" disabled={isPending}>{isPending ? "Reserving…" : "Reserve"}</button>
      {state.message && <p role={state.ok ? "status" : "alert"}>{state.message}</p>}
    </form>
  );
}
```

This is exactly the `useActionState` pattern from Chapter 16 (section 16.18); the only difference is that the action now runs on the server. A form whose `action` is a Server Action rendered by a Server Component even works **before JavaScript loads**, because it submits as a normal HTML form. This is called **progressive enhancement**.

### Other things actions can do

```typescript
"use server";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { refresh, revalidatePath } from "next/cache";

export async function setCity(formData: FormData) {
  (await cookies()).set("city", String(formData.get("city")));   // set a cookie
  refresh();                                                       // re-render dynamic data
}

export async function createPharmacy(formData: FormData) {
  // ... save via NestJS ...
  revalidatePath("/dashboard/pharmacies");   // refresh a list page
  redirect("/dashboard/pharmacies");         // then navigate (throws; call it last)
}
```

You can also call a Server Function from an event handler, for example `onClick={() => startTransition(() => toggleFavourite(id))}`.

> **Warning:** A Server Action is a **public HTTP endpoint**. Anyone who finds its ID can call it with any data, even if the button is hidden in your UI, and Proxy may not run for it. Inside **every** action: validate input with Zod, check that the user is logged in, and check that they are **allowed** to change that specific record (for example, a pharmacist can only edit their own pharmacy's stock). Hiding a button is not authorisation.

> **Difference:** **Server Action vs Route Handler vs NestJS endpoint.** A Server Action is for **your own Next.js UI** to change data; you call it like a function and it integrates with forms, pending states and cache updates. A Route Handler (section 17.10) is a normal HTTP endpoint with a URL you choose, for **anyone** to call: webhooks, a mobile app, a third party. A NestJS endpoint is your **real backend**, shared by the Next.js site and the Flutter app, with the full business logic and database access. In your stack, actions and handlers are usually thin layers that call NestJS.

> **Common mistake:** Calling `redirect()` inside a `try` block. `redirect()` and `notFound()` work by **throwing** a special error that Next.js catches. A surrounding `catch` swallows it and the redirect never happens. Call them after the `try/catch`, or rethrow with `unstable_rethrow(error)` from `next/navigation`.

> **In one line:** Server Actions are `"use server"` functions that forms and client code call like normal functions, running on the server to validate, authorise, mutate and refresh cached data.

> **From the past:** On 3 December 2025, the React team disclosed a critical vulnerability in React Server Components that the community named **React2Shell**. A flaw in how React decoded the data sent to Server Function endpoints let an attacker run their own code on the server without logging in. Next.js App Router apps were affected because they use this protocol, and attackers started exploiting it in the wild within days. React and Next.js released patched versions, and teams had to upgrade urgently. The lesson for you: Server Actions are real network endpoints that receive untrusted input, so keep `next` and `react` updated, watch security advisories, and never assume the framework's hidden plumbing is safe forever.

## 17.10 Route Handlers: an API inside Next.js

A `route.ts` file defines an HTTP endpoint using the standard Web `Request` and `Response` APIs (Chapter 14). Export a function named after each HTTP method you support: `GET`, `POST`, `PUT`, `PATCH`, `DELETE`, `HEAD`, `OPTIONS`.

```typescript
// src/app/api/health/route.ts  →  GET /api/health
export function GET() {
  return Response.json({ status: "ok", time: new Date().toISOString() });
}
```

A folder cannot contain both `page.tsx` and `route.ts`, because one URL cannot be both a page and an endpoint. Putting handlers under `app/api/` is a convention, not a rule.

### Reading the request

```typescript
// src/app/api/medicines/[id]/route.ts
import type { NextRequest } from "next/server";

export async function GET(request: NextRequest, ctx: RouteContext<"/api/medicines/[id]">) {
  const { id } = await ctx.params;                              // dynamic segment
  const city = request.nextUrl.searchParams.get("city");        // query string
  const auth = request.headers.get("authorization");            // header
  const theme = request.cookies.get("theme")?.value;            // cookie

  const res = await fetch(`${process.env.API_URL}/medicines/${id}?city=${city ?? ""}`, {
    headers: auth ? { Authorization: auth } : {},
  });
  return new Response(res.body, { status: res.status, headers: { "Content-Type": "application/json" } });
}
```

`RouteContext<"/route">` is the generated type for a handler's second argument, just as `PageProps` is for pages.

### A webhook that revalidates the cache

When stock changes in NestJS, the backend can tell Next.js to refresh its cached pages:

```typescript
// src/app/api/revalidate/route.ts  →  POST /api/revalidate
import { revalidateTag } from "next/cache";
import type { NextRequest } from "next/server";

export async function POST(request: NextRequest) {
  // 1. Only our backend knows this shared secret
  if (request.headers.get("x-revalidate-secret") !== process.env.REVALIDATE_SECRET) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }
  const { tag } = (await request.json()) as { tag?: string };
  if (!tag) return Response.json({ error: "tag is required" }, { status: 400 });

  revalidateTag(tag, "max"); // stale-while-revalidate: visitors never wait
  return Response.json({ revalidated: tag });
}
```

```typescript
// In NestJS, after updating stock (StockService)
await fetch(`${this.config.get("WEB_URL")}/api/revalidate`, {
  method: "POST",
  headers: {
    "Content-Type": "application/json",
    "x-revalidate-secret": this.config.get("REVALIDATE_SECRET"),
  },
  body: JSON.stringify({ tag: `medicine-${medicineId}` }),
});
```

```bash
curl -X POST http://localhost:3000/api/revalidate \
  -H "x-revalidate-secret: $REVALIDATE_SECRET" -d '{"tag":"medicines"}'
# {"revalidated":"medicines"}
```

### Caching of GET handlers

`POST`, `PUT`, `PATCH` and `DELETE` handlers always run per request. With Cache Components on, a `GET` handler follows the same prerendering rules as a page: if it reads nothing from the request and uses no uncached data, it can be prerendered; reading the request makes it dynamic. Without Cache Components, `GET` handlers are dynamic by default unless you export `const dynamic = "force-static"`.

> **Tip:** Use Route Handlers for things that genuinely need a public URL: webhooks (Stripe, a payment gateway, your NestJS backend), an RSS feed, a file download, an OAuth callback, or an endpoint for a third party. For your own forms, a Server Action is simpler. For your real business API, keep NestJS as the single source, so the Flutter app and the website share the same rules.

> **In one line:** A `route.ts` file exports functions named after HTTP methods and turns a folder into an API endpoint using standard `Request` and `Response` objects.

## 17.11 Proxy (formerly middleware)

**Proxy** is code that runs **before** a request reaches your routes. It can redirect, rewrite to a different route, set headers and cookies, or answer directly.

> **Note:** Until Next.js 15 this file was called `middleware.ts` with an exported `middleware` function. Next.js 16 renamed it to **`proxy.ts`** with an exported `proxy` function, and it now runs on the Node.js runtime. The old name still works for Edge runtime use but is deprecated. The codemod `npx @next/codemod@canary middleware-to-proxy .` renames both. The name changed because developers confused it with Express middleware (Chapter 22) and used it for too much; "proxy" makes clear it is a network layer in front of the app.

```typescript
// src/proxy.ts  (next to app/, or in the project root if you do not use src/)
import { NextResponse, type NextRequest } from "next/server";

// Keep it fast: an OPTIMISTIC check that only looks at the cookie
export function proxy(request: NextRequest) {
  if (!request.cookies.has("session")) {
    const login = new URL("/login", request.url);
    login.searchParams.set("next", request.nextUrl.pathname);   // return here after login
    return NextResponse.redirect(login);
  }
  return NextResponse.next();                                    // continue to the route
}

export const config = {
  matcher: ["/dashboard/:path*"], // run only for the dashboard
};
```

```bash
curl -s -o /dev/null -w "%{http_code} %{redirect_url}\n" localhost:3000/dashboard
# 307 http://localhost:3000/login?next=%2Fdashboard
```

| Use Proxy for | Do not use Proxy for |
|---|---|
| Redirecting logged-out users away from private sections (optimistic) | The **only** authorisation check |
| Redirects and rewrites based on cookies, country or headers | Slow database queries or API calls |
| A/B testing by rewriting to a variant route | Heavy logic that belongs in the page or API |
| Adding security headers to responses | Caching data (`"use cache"` does nothing in Proxy) |

> **Warning:** Do not rely on Proxy alone for security. A matcher can be wrong, a refactor can move a route outside it, and Server Actions are handled as POST requests to the page that uses them, so they may not pass through the matcher you expect. Proxy is a fast first filter. The real check must happen again where data is read or changed: in the Server Component, Server Action or Route Handler (section 17.15), and in NestJS.

> **Common mistake:** Writing a Proxy without a `matcher`. It then runs for **every** request, including `/_next/static` JavaScript, images and `favicon.ico`, which slows the site and can redirect asset requests to the login page so CSS stops loading. Always limit it with a matcher, or exclude assets with a negative pattern such as `"/((?!api|_next/static|_next/image|favicon.ico).*)"`.

> **In one line:** `proxy.ts` (called `middleware.ts` before Next.js 16) runs before routes to redirect, rewrite or add headers, and should do only fast, optimistic checks.

> **From the past:** In March 2025 a security flaw in Next.js middleware was published. Next.js used an internal request header, `x-middleware-subrequest`, to stop middleware from calling itself in a loop. An attacker could add that header to their own request, and Next.js would then skip the middleware completely. Self-hosted apps that checked logins only in middleware were open to anyone who knew the trick. Patched versions were released quickly. The lesson for you: this is exactly why the warning above tells you to check authorisation again next to the data, so one bypassed layer does not expose everything.

## 17.12 Metadata and SEO

### Static metadata

Export a `metadata` object from any `layout.tsx` or `page.tsx`. Child segments override or extend their parents. Next.js turns it into the right `<title>` and `<meta>` tags in `<head>` (Chapter 11, meta tags and SEO).

```tsx
// src/app/layout.tsx (from your portfolio, slightly shortened)
import type { Metadata, Viewport } from "next";
import { site } from "@/content/site";

const title = `${site.brand} · ${site.role}`;

export const metadata: Metadata = {
  metadataBase: new URL(site.siteUrl),           // makes relative URLs absolute
  title: { default: title, template: `%s · ${site.brand}` },
  description: site.taglines.seoDescription,
  alternates: { canonical: "/" },                // <link rel="canonical">
  authors: [{ name: site.brand }],
  openGraph: {
    type: "website", url: "/", siteName: site.brand, title,
    description: site.taglines.seoDescription,
  },
  twitter: { card: "summary_large_image", title, description: site.taglines.seoDescription },
  robots: { index: true, follow: true },
};

export const viewport: Viewport = {
  themeColor: "#0b0907",
  colorScheme: "dark",
  width: "device-width",
  initialScale: 1,
};
```

```tsx
// src/app/cv/page.tsx: only what differs
export const metadata: Metadata = {
  title: "CV",                                   // → "CV · Willaye Haider" via the template
  description: `Curriculum vitae of ${site.brand}, ${site.role}.`,
  alternates: { canonical: "/cv" },
};
```

> **Difference:** **`metadata` vs `viewport`.** `metadata` describes the **document** for search engines and link previews: title, description, canonical URL, Open Graph, robots. `viewport` describes how the **browser** should display the page: width, zoom, theme colour, colour scheme. Since Next.js 14 they are separate exports; putting `themeColor` inside `metadata` triggers a warning.

### Dynamic metadata

For a page whose title depends on data, export `generateMetadata`. Data functions wrapped in `cache()` or `"use cache"` are not fetched twice.

```tsx
// src/app/medicines/[id]/page.tsx
import type { Metadata } from "next";
import { getMedicine } from "@/lib/api";

export async function generateMetadata({ params }: PageProps<"/medicines/[id]">): Promise<Metadata> {
  const { id } = await params;
  const med = await getMedicine(id);
  if (!med) return { title: "Not found" };
  return {
    title: med.name,                                            // "Panadol 500mg · Pillpoint"
    description: `${med.name} in stock at ${med.pharmacy}, ${med.city}`,
    openGraph: { images: [`/medicines/${id}/opengraph-image`] },
  };
}
```

### Sitemap and robots

```typescript
// src/app/sitemap.ts  →  /sitemap.xml  (your portfolio)
import type { MetadataRoute } from "next";
import { site } from "@/content/site";

export default function sitemap(): MetadataRoute.Sitemap {
  const now = new Date();
  return [
    { url: site.siteUrl, lastModified: now, changeFrequency: "monthly", priority: 1 },
    { url: `${site.siteUrl}/cv`, lastModified: now, changeFrequency: "monthly", priority: 0.7 },
  ];
}
```

```typescript
// src/app/robots.ts  →  /robots.txt
import type { MetadataRoute } from "next";

const SITE = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [{ userAgent: "*", allow: "/", disallow: ["/dashboard", "/api/"] }],
    sitemap: `${SITE}/sitemap.xml`,
  };
}
```

```text
User-Agent: *
Allow: /
Disallow: /dashboard
Disallow: /api/

Sitemap: https://pillpoint.example/sitemap.xml
```

For a large site, `sitemap.ts` can fetch every medicine ID from the API and return thousands of entries.

### Generated Open Graph images

An `opengraph-image.tsx` file renders JSX to a PNG with `ImageResponse` from `next/og`. When someone shares your link on WhatsApp, LinkedIn or X, this is the preview card.

```tsx
// src/app/opengraph-image.tsx (your portfolio, shortened)
import { ImageResponse } from "next/og";
import { site } from "@/content/site";

export const alt = `${site.brand} · ${site.role}`;
export const size = { width: 1200, height: 630 };       // the standard OG size
export const contentType = "image/png";

export default function OpengraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%", height: "100%", display: "flex", flexDirection: "column",
          justifyContent: "space-between", padding: 64,
          backgroundColor: "#0b0907", color: "#efe3cf", fontFamily: "sans-serif",
        }}
      >
        <div style={{ fontSize: 28 }}>{site.role}</div>
        <div style={{ fontSize: 150, fontWeight: 900, letterSpacing: -6, textTransform: "uppercase" }}>
          {site.brand}
        </div>
      </div>
    ),
    size,
  );
}
```

`ImageResponse` supports a subset of CSS (flexbox, but not grid), and every element with more than one child needs `display: "flex"`.

### Structured data (JSON-LD)

Search engines read **JSON-LD** (structured data in a `<script type="application/ld+json">` tag) to show rich results. The portfolio describes itself as a `ProfessionalService`:

```tsx
const jsonLd = {
  "@context": "https://schema.org",
  "@type": "ProfessionalService",
  name: site.brand,
  url: site.siteUrl,
  founder: { "@type": "Person", name: site.brand, jobTitle: site.role },
  sameAs: site.socials.map((s) => s.href),
};

// Inside <head> in the root layout
<script
  type="application/ld+json"
  // Escape "<" so content can never close the script tag early (an XSS defence)
  dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }}
/>;
```

> **Warning:** `dangerouslySetInnerHTML` bypasses React's automatic escaping. Use it only for content you control, and for JSON-LD always escape `<` as the portfolio does. Never pass user-written text into it, or an attacker can inject `</script><script>...` and run code on your site (XSS, Chapter 9).

> **Real-world example:** Because the portfolio's title, description, canonical URL, Open Graph tags, generated image, JSON-LD, sitemap and robots all read from `src/content/site.ts`, changing `site.siteUrl` to the real domain fixes every absolute URL in one edit. Before launch, check the result with your browser's "View page source", with Google's Rich Results Test for the JSON-LD, and by pasting the URL into a WhatsApp chat to see the preview.

> **In one line:** Export `metadata` or `generateMetadata` for titles and social tags, and add `sitemap.ts`, `robots.ts` and `opengraph-image.tsx` files so search engines and link previews see your site correctly.

> **From the past:** In 2009 **Google** proposed an "AJAX crawling scheme" for JavaScript-heavy sites. A site using `#!` URLs had to serve a separate, pre-rendered HTML snapshot of each page just for the crawler, which meant building and maintaining two versions of every page. In 2015 Google deprecated the scheme, saying Googlebot could now render pages itself. In 2019 it announced that Googlebot would run an up-to-date version of Chromium. Even so, rendering JavaScript costs the crawler extra work, and many other crawlers and link-preview bots still read only the first HTML. The lesson for you: put titles, descriptions and main content in the server HTML, as Next.js metadata does, and do not count on every bot running your JavaScript.

## 17.13 Built-in components: image, font, link, script

### `next/image`

The `<Image>` component serves each image in the right size and format (WebP or AVIF) for the device, lazy-loads it by default, and reserves its space so the layout does not jump (CLS, section 17.20).

```tsx
import Image from "next/image";
import logo from "./pillpoint-logo.png";   // a static import gives width, height and blur data

export function Hero() {
  return (
    <>
      {/* Static import: dimensions known, blur placeholder available; preload the LCP image */}
      <Image src={logo} alt="Pillpoint" preload placeholder="blur" />

      {/* Remote image: width and height (or fill) are required */}
      <Image
        src="https://res.cloudinary.com/pillpoint/image/upload/shop-12.jpg"
        alt="Shifa Pharmacy storefront"
        width={640}
        height={400}
        sizes="(max-width: 768px) 100vw, 640px"   // tells the browser which size to pick
      />
    </>
  );
}
```

| Prop | Meaning |
|---|---|
| `alt` | Required text alternative (Chapter 11); use `""` for purely decorative images |
| `width`, `height` | Intrinsic size, used to reserve space and compute the aspect ratio |
| `fill` | Fill the parent element (parent needs `position: relative` and a size) |
| `sizes` | How wide the image is displayed at each breakpoint; needed for good `srcset` choices |
| `preload` | Load immediately: use for the hero image that is the LCP element (replaces `priority`, deprecated in Next.js 16) |
| `placeholder="blur"` | Show a blurred preview while loading |
| `quality` | Compression quality; rounded to the closest value in `images.qualities` (default `[75]` in Next.js 16) |

Remote hosts must be allowed in `next.config.ts`:

```typescript
images: {
  remotePatterns: [{ protocol: "https", hostname: "res.cloudinary.com" }],
},
```

> **Common mistake:** Getting "Invalid src prop ... hostname is not configured under images". Next.js refuses to optimise images from unknown hosts so that your server cannot be used as a free image proxy. Add the exact host to `images.remotePatterns`. The older `images.domains` option is deprecated.

### `next/font`

`next/font` downloads Google Fonts (or loads local font files) **at build time** and serves them from your own domain. There is no request to Google from the user's browser, and fallback font metrics are adjusted so text does not jump when the real font arrives.

```tsx
// From your portfolio's layout.tsx
import { Archivo, Geist } from "next/font/google";

const archivo = Archivo({
  subsets: ["latin"], axes: ["wdth"], variable: "--font-archivo", display: "swap",
});
const geist = Geist({ subsets: ["latin"], variable: "--font-geist", display: "swap" });

// <html className={`${archivo.variable} ${geist.variable}`}>
```

```css
/* globals.css: connect the CSS variables to Tailwind v4 font utilities */
@theme inline {
  --font-display: var(--font-archivo), system-ui, sans-serif;
  --font-sans: var(--font-geist), system-ui, sans-serif;
}
```

`variable` creates a CSS custom property, so Tailwind classes such as `font-display` and `font-sans` use the font (Chapter 13). For your own files, use `localFont` from `next/font/local`.

### `next/link`, `next/script` and `next/dynamic`

`<Link>` was covered in section 17.4. `<Script>` loads third-party scripts with a chosen strategy:

```tsx
import Script from "next/script";

<Script src="https://maps.googleapis.com/maps/api/js?key=..." strategy="afterInteractive" />;
// strategies: "beforeInteractive" (rare), "afterInteractive" (default), "lazyOnload" (idle time)
```

`next/dynamic` code-splits a Client Component and optionally skips server rendering (section 17.6). Use it for heavy, below-the-fold or browser-only components: maps, charts, rich-text editors.

> **Difference:** **`<Image>` vs `<img>`.** `<img>` sends the original file to every device and does nothing about layout shift unless you add `width` and `height` yourself. `<Image>` resizes, converts to modern formats, lazy-loads and reserves space automatically, at the cost of server image processing. The portfolio's CV page uses a plain `<img>` with an ESLint disable comment because the image is small and printed; for most images, use `<Image>`.

> **In one line:** `next/image`, `next/font`, `next/link`, `next/script` and `next/dynamic` handle image sizing, font loading, prefetched navigation, third-party scripts and code splitting for you.

## 17.14 Environment variables

Next.js loads `.env` files automatically, into `process.env`.

| File | Loaded when | Commit it? |
|---|---|---|
| `.env` | Always (lowest priority) | Only if it holds no secrets |
| `.env.development` / `.env.production` | `next dev` / `next build` and `next start` | Only if no secrets |
| `.env.local` | Always, except in tests; **overrides** the above | **Never** |
| `.env.development.local`, `.env.production.local` | Per environment, highest file priority | **Never** |
| Real environment variables (Vercel dashboard, Docker, shell) | Always; **beat every file** | Not files |

```bash
# .env.local
API_URL=http://localhost:4000                 # server only
JWT_SECRET=dev-only-secret-change-me          # server only
REVALIDATE_SECRET=another-long-random-string  # server only
NEXT_PUBLIC_SITE_URL=http://localhost:3000    # inlined into the browser bundle
NEXT_PUBLIC_MAPS_KEY=AIza...                  # public, but restrict it by domain
```

The rule is simple:

- **Without** `NEXT_PUBLIC_`: available only on the server (Server Components, Server Actions, Route Handlers, Proxy, `next.config.ts`). In a Client Component it is `undefined`.
- **With** `NEXT_PUBLIC_`: the value is **copied into the JavaScript** at `next build` time, so it works in the browser, and anyone can read it.

```typescript
// Server Component or Server Action: fine
const res = await fetch(`${process.env.API_URL}/medicines`);

// Client Component: only NEXT_PUBLIC_ variables exist here
const site = process.env.NEXT_PUBLIC_SITE_URL;
```

> **Warning:** Never put a secret in a `NEXT_PUBLIC_` variable "to make it work in the browser". It becomes part of the public JavaScript file. If client code needs to use a secret (an OpenAI key for ScamShield, a payment key), it must call a Server Action or Route Handler that uses the secret on the server.

> **Common mistake:** Changing a `NEXT_PUBLIC_` variable in the Vercel dashboard and expecting the live site to use it. Public variables are **inlined at build time**, so you must **redeploy** (rebuild) for the change to take effect. The same applies to a Docker image built once and deployed to several environments: its public variables are frozen with the build-time values. Server-only variables are read at runtime.

> **Tip:** Validate environment variables at startup with Zod, the same way the portfolio validates its content, so a missing `API_URL` fails the build with a clear message instead of breaking at 2 a.m.: `export const env = z.object({ API_URL: z.url(), JWT_SECRET: z.string().min(32) }).parse(process.env);` in a `server-only` module.

> **In one line:** Variables without a prefix stay on the server; `NEXT_PUBLIC_` variables are copied into the browser bundle at build time and are public.

## 17.15 Authentication patterns

Authentication answers "who are you?" and authorisation answers "what may you do?" (Chapter 9). In Next.js you have two common choices.

| Approach | When it fits | Examples |
|---|---|---|
| **An auth library or service** that runs inside Next.js | The website is the main product; you want social login, magic links and sessions quickly | Auth.js (NextAuth), Better Auth, Clerk, Auth0, Supabase Auth |
| **Your own backend issues tokens** (custom JWT) | A NestJS API already owns users and is shared with a Flutter app | BloodBridge, Pillpoint, NOX |

> **Note:** Auth.js (the project behind the `next-auth` package) is still widely used; its App Router-friendly v5 has been published under a beta tag for a long time, so check its docs for the current status before choosing it. For your stack, where NestJS already handles users, passwords and roles for the mobile app too (Chapter 24), the custom JWT pattern below avoids having two user systems.

### The custom JWT flow with NestJS

```text
1. Login form ──► Server Action login()
2. login() ──► NestJS POST /auth/login  (checks the bcrypt/argon2 hash)
3. NestJS ──► { accessToken }  (a JWT signed with JWT_SECRET)
4. login() stores it in an httpOnly, Secure, SameSite cookie "session"
5. Every later request sends the cookie automatically
6. proxy.ts: is there a cookie?  (fast, optimistic redirect)
7. verifySession() in pages and actions: is the JWT valid? which role?
8. Server code calls NestJS with  Authorization: Bearer <token>
```

### The login action

```typescript
// src/app/login/actions.ts
"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";

const loginSchema = z.object({ email: z.email(), password: z.string().min(8) });

export async function login(_prev: { error: string }, formData: FormData) {
  const parsed = loginSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: "Enter a valid email and password" };

  // NestJS checks the password and issues a JWT (Chapter 24)
  const res = await fetch(`${process.env.API_URL}/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(parsed.data),
  });
  if (!res.ok) return { error: "Wrong email or password" };
  const { accessToken } = (await res.json()) as { accessToken: string };

  // httpOnly: browser JavaScript cannot read it, so XSS cannot steal it
  (await cookies()).set("session", accessToken, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",  // HTTPS only in production
    sameSite: "lax",                                // basic CSRF protection
    path: "/",
    maxAge: 60 * 60,                                // 1 hour, the same as the token
  });
  redirect("/dashboard");                           // outside any try/catch
}

export async function logout() {
  (await cookies()).delete("session");
  redirect("/login");
}
```

### A data access layer: `verifySession`

Put the real check in one `server-only` module and call it everywhere data is read or changed.

```bash
npm install jose server-only
```

```typescript
// src/lib/session.ts
import "server-only";
import { jwtVerify } from "jose";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";

// The same secret NestJS uses to sign access tokens (HS256)
const key = new TextEncoder().encode(process.env.JWT_SECRET);

export interface Session { userId: string; role: "customer" | "pharmacist" }

/** Verify the JWT cookie once per request (React cache dedupes repeated calls). */
export const verifySession = cache(async (): Promise<Session> => {
  const token = (await cookies()).get("session")?.value;
  if (!token) redirect("/login");
  try {
    const { payload } = await jwtVerify(token, key, { algorithms: ["HS256"] });
    return { userId: String(payload.sub), role: payload.role as Session["role"] };
  } catch {
    redirect("/login");               // expired or tampered token
  }
});
```

```tsx
// src/app/(dashboard)/dashboard/page.tsx
import { Suspense } from "react";
import { verifySession } from "@/lib/session";

export default function DashboardPage() {
  return (
    <section>
      <h1 className="text-2xl font-bold">Pharmacy dashboard</h1>
      <Suspense fallback={<p>Loading your pharmacy…</p>}>
        <Welcome />
      </Suspense>
    </section>
  );
}

async function Welcome() {
  const session = await verifySession();          // the real check, on the server
  if (session.role !== "pharmacist") return <p>Only pharmacists can manage stock.</p>;
  return <p>Signed in as pharmacist {session.userId}.</p>;
}
```

Because `verifySession` reads cookies, it is runtime data, so the component that calls it sits inside `<Suspense>`: the dashboard shell is prerendered and the personal part streams in.

> **Warning:** Do not check permissions in a **layout** and assume the pages below are safe. Layouts are not re-rendered on every navigation between their children, and pages and Server Actions can be requested directly. Check authorisation **as close to the data as possible**: in each page component that reads private data, in each Server Action, in each Route Handler, and (most importantly) in NestJS itself, which must reject requests whose token lacks the right role or ownership.

> **Difference:** **cookie vs `localStorage` for tokens.** A token in `localStorage` is readable by any JavaScript on the page, so one XSS bug leaks it, and it is not sent with server requests, so Server Components cannot see who the user is. An **httpOnly cookie** cannot be read by JavaScript, is sent automatically with every request to your domain, and works with server rendering. For Next.js, keep session tokens in httpOnly cookies. Mobile apps (Flutter) store tokens in secure storage instead (Chapter 20).

> **In one line:** For a NestJS-backed app, let a Server Action exchange credentials for a JWT, store it in an httpOnly cookie, make Proxy do an optimistic check, and verify the token again wherever private data is read or changed.

> **Looking ahead:** **Passkeys**, built on the WebAuthn standard, are now supported by the major browsers and by Android and iOS, and large services such as Google and GitHub let users sign in with them. Expect more apps to offer passkeys next to passwords or in place of them, because they cannot be phished or reused across sites. The login step will change, but what happens after it will not: the server still creates a session, stores it in an httpOnly cookie and checks it near the data. What to learn now: the cookie and session flow in this section, and the basic idea of public-key sign-in, so adding passkeys to Pillpoint later is a small change rather than a rewrite.

## 17.16 Connecting to a NestJS backend

A typical layout for your projects:

```text
                        ┌───────────────────────────┐
 Browser ──HTTPS──────► │ Next.js (Vercel)          │
                        │  Server Components        │──┐ server-to-server
                        │  Server Actions           │  │ fetch with
                        │  Route Handlers           │  │ Authorization header
                        └───────────────────────────┘  │
                                                       ▼
 Flutter app ──HTTPS──────────────────────────► NestJS API (Railway / VPS)
                                                       │
 Browser (live updates) ──WebSocket (Socket.IO)───────►│
                                                       ▼
                                               PostgreSQL (Prisma)
```

### A small typed API client

```typescript
// src/lib/backend.ts
import "server-only";
import { cookies } from "next/headers";

const API_URL = process.env.API_URL!;

export class ApiError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

/** Server-side fetch to NestJS that forwards the user's token. */
export async function backend<T>(path: string, init: RequestInit = {}): Promise<T> {
  const token = (await cookies()).get("session")?.value;
  const res = await fetch(`${API_URL}${path}`, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...init.headers,
    },
  });
  if (!res.ok) throw new ApiError(res.status, `${init.method ?? "GET"} ${path} failed`);
  return (await res.json()) as T;
}
```

```typescript
// Usage in a Server Component or Server Action (inside <Suspense>, since it reads cookies)
const stock = await backend<StockRow[]>("/pharmacies/me/stock");
await backend("/stock/42", { method: "PATCH", body: JSON.stringify({ qty: 10 }) });
```

> **Common mistake:** Using a user-specific helper like `backend()` (which reads cookies) inside a `"use cache"` function. Cached functions cannot read cookies, and if they could, one user's private data would be cached and shown to another. Cache only **public** data (medicine catalogue, pharmacy list). For per-user data, either do not cache, or read the user ID outside and pass it in as an argument so it becomes part of the cache key.

### Calling NestJS from the browser: CORS or rewrites

Client Components (for TanStack Query or uploads) sometimes call the API directly from the browser. Two options:

1. **Enable CORS in NestJS** for your web origin (Chapter 23): `app.enableCors({ origin: ["https://pillpoint.example"], credentials: true })`.
2. **Use a rewrite** so the browser calls the same origin and Next.js forwards the request. No CORS is needed, and cookies set for your domain are sent along.

```typescript
// next.config.ts (excerpt)
async rewrites() {
  return [{ source: "/backend/:path*", destination: `${process.env.API_URL}/:path*` }];
},
```

```typescript
// In a Client Component: same origin, no CORS
const res = await fetch("/backend/medicines?q=panadol");
```

### Real-time updates from Socket.IO

Live data stays a Client Component concern. Connect once, update local state or invalidate queries, and clean up (Chapter 16, section 16.9; Chapter 25 for the server side).

```tsx
"use client";
import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { io } from "socket.io-client";

/** When the API announces a stock change, re-fetch this page's server data. */
export function StockLiveRefresher({ pharmacyId }: { pharmacyId: string }) {
  const router = useRouter();
  useEffect(() => {
    const socket = io(process.env.NEXT_PUBLIC_WS_URL!, { withCredentials: true });
    socket.emit("pharmacy:watch", { pharmacyId });
    socket.on("stock:changed", () => router.refresh());   // re-render Server Components
    return () => { socket.disconnect(); };
  }, [pharmacyId, router]);
  return null;
}
```

`router.refresh()` asks the server for a fresh render of the current route without losing client state such as scroll position or form inputs.

> **Real-world example:** In Pillpoint, the public search pages read the medicine catalogue on the server with `"use cache"` and `cacheTag("medicines")`, so they are fast for everyone. When a pharmacist changes stock in the dashboard, a Server Action calls `PATCH /stock/:id` in NestJS and `updateTag("medicine-...")`, so the pharmacist sees the change immediately. NestJS also emits `stock:changed` over Socket.IO and calls the `/api/revalidate` webhook, so every other open dashboard refreshes and the public pages are regenerated in the background.

> **In one line:** Keep NestJS as the single business API, call it server-to-server from Next.js with the user's token, use rewrites or CORS for browser calls, and use Socket.IO plus `router.refresh()` for live updates.

## 17.17 `next.config.ts`

```typescript
// next.config.ts
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Rendering and caching
  cacheComponents: true,          // "use cache" + Partial Prerendering
  partialPrefetching: true,       // prefetch static shells of linked routes
  reactCompiler: false,           // true after: npm i -D babel-plugin-react-compiler
  reactStrictMode: true,          // StrictMode checks in development (default on in App Router)

  // Security and output
  poweredByHeader: false,         // do not send "X-Powered-By: Next.js"
  output: "standalone",           // a minimal server folder for Docker (Chapter 33)

  // Images
  images: {
    remotePatterns: [{ protocol: "https", hostname: "res.cloudinary.com" }],
  },

  // Routing
  async redirects() {
    return [{ source: "/search", destination: "/medicines", permanent: true }]; // 308
  },
  async rewrites() {
    return [{ source: "/backend/:path*", destination: `${process.env.API_URL}/:path*` }];
  },
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
        ],
      },
    ];
  },
};

export default nextConfig;
```

| Option | What it does |
|---|---|
| `cacheComponents` | Turns on the Cache Components model (section 17.8) |
| `partialPrefetching` | Prefetches static parts of routes; set it explicitly when using Cache Components |
| `reactCompiler` | Automatic memoisation with the React Compiler |
| `reactStrictMode` | Development-only double rendering checks |
| `poweredByHeader` | `false` hides the framework header (small security hygiene) |
| `output` | `"standalone"` for Docker; `"export"` for a fully static site |
| `images` | Allowed remote hosts, formats, sizes and qualities for `next/image` |
| `redirects` | Permanent (308) or temporary (307) redirects, applied before routes |
| `rewrites` | Map a public path to another path or an external URL, invisibly |
| `headers` | Add HTTP response headers by path |
| `typedRoutes` | Type-check `href` values in `<Link>` against your real routes |
| `turbopack` | Turbopack options (top level since Next.js 16) |
| `outputFileTracingRoot` | Folder used to trace files for the production server |

> **Real-world example:** The portfolio's config is tiny: `reactStrictMode: true`, `poweredByHeader: false`, and `outputFileTracingRoot` set to the project folder with `fileURLToPath(new URL(".", import.meta.url))`. The last option stops Next.js from guessing the wrong root when another lockfile exists higher up on the disk. Start small like this, and add options only when you need them.

> **Difference:** **redirect vs rewrite.** A **redirect** tells the browser to go to a different URL: the address bar changes and search engines follow it (308 = permanent, 307 = temporary). A **rewrite** serves content from a different path or server while the address bar keeps the original URL; the user never sees the destination. Use redirects when a URL has moved; use rewrites to proxy an API or hide an internal path.

## 17.18 Project structure

The portfolio, a single-page business site plus a CV page:

```text
Portfolio/
├── src/
│   ├── app/
│   │   ├── layout.tsx           fonts, metadata, viewport, JSON-LD, global UI
│   │   ├── page.tsx             home: composes the section components
│   │   ├── globals.css          Tailwind import, :root tokens, @theme
│   │   ├── cv/
│   │   │   ├── page.tsx         the /cv page (Server Component)
│   │   │   └── DownloadButton.tsx   "use client": window.print()
│   │   ├── opengraph-image.tsx  generated social preview image
│   │   ├── sitemap.ts           /sitemap.xml
│   │   └── robots.ts            /robots.txt
│   ├── content/
│   │   ├── site.ts              ALL text and data, parsed with siteSchema
│   │   └── schema.ts            the Zod schema; a bad edit fails the build
│   ├── components/
│   │   ├── layout/              Nav, Footer, Toast, CursorSpot, ScrollProgress
│   │   ├── hero/                Hero, ParticleCore (canvas), MetalWordmark
│   │   ├── sections/            Services, Work, Stats, About, Faq, Contact...
│   │   ├── mockups/             device and dashboard mockups
│   │   └── ui/                  Button, Card, Chip, Reveal, Magnetic, CountUp
│   ├── hooks/                   useInView, useReducedMotion, usePointer...
│   └── lib/                     pure logic: particles/, halftone, whatsapp
├── public/                      willaye.jpg, willaye-cutout.webp
├── tests/
│   ├── unit/                    Vitest tests for lib/ and content
│   └── e2e/                     Playwright smoke tests
├── next.config.ts
├── postcss.config.mjs           { plugins: { "@tailwindcss/postcss": {} } }
├── vitest.config.ts             "@" alias + node environment
├── playwright.config.ts
└── tsconfig.json                strict, "@/*" → "./src/*"
```

Notice what makes it easy to maintain: `app/` contains only routes and route-level files; reusable UI lives in `components/`; pure logic in `lib/` is unit-tested without React; and content lives in one validated file.

A data-driven app such as Pillpoint adds server-side data and auth folders:

```text
pillpoint-web/src/
├── app/
│   ├── (marketing)/             public pages with the marketing layout
│   │   ├── page.tsx
│   │   └── medicines/
│   │       ├── page.tsx         search (searchParams + Suspense)
│   │       ├── loading.tsx
│   │       ├── error.tsx
│   │       └── [id]/
│   │           ├── page.tsx
│   │           ├── actions.ts   "use server": reserveMedicine
│   │           └── ReserveForm.tsx
│   ├── (dashboard)/dashboard/   private pages with the dashboard layout
│   ├── login/                   page, LoginForm, actions
│   ├── api/revalidate/route.ts  webhook from NestJS
│   ├── layout.tsx, not-found.tsx, sitemap.ts, robots.ts
├── components/                  shared UI
├── lib/
│   ├── api.ts                   server-only, cached public data
│   ├── backend.ts               server-only, per-user calls with the token
│   ├── session.ts               server-only, verifySession
│   └── types.ts                 shared TypeScript types
└── proxy.ts                     optimistic auth redirect
```

## 17.19 Building and deploying to Vercel

### What `next build` does

```text
next build
  1. Load next.config.ts and .env files
  2. Compile with Turbopack (TypeScript → JavaScript, CSS, client chunks)
  3. Type-check the project (fails the build on type errors)
  4. Collect page data, run generateStaticParams
  5. Prerender static routes and shells; generate sitemap, robots, OG images
  6. Write .next/ (server code, static HTML, client chunks, route manifest)
  7. Print the route table (○ static, ◐ partial, ƒ dynamic)
```

```bash
npm run build && npm run start      # always test the production build locally once
```

> **Note:** Since Next.js 16, `next build` no longer runs ESLint. Run `npm run lint` separately, locally and in CI (Chapter 34). The portfolio's README lists all four checks: `npm test`, `npm run test:e2e`, `npm run lint` and `npm run typecheck`.

### Deploying to Vercel

**Vercel** is the company behind Next.js, and its platform runs every Next.js feature without configuration: static files on a global CDN, server code as functions, image optimisation, caching and Proxy.

```bash
# Option 1: Git integration (recommended)
git push origin main      # then import the repo at vercel.com/new once;
                          # every push to main deploys production,
                          # every pull request gets its own preview URL

# Option 2: the CLI
npm i -g vercel
vercel                    # deploy a preview
vercel --prod             # deploy to production
vercel env pull .env.local   # download development env vars from the project
```

Before the first production deploy:

1. Set server variables (`API_URL`, `JWT_SECRET`, `REVALIDATE_SECRET`) and public ones (`NEXT_PUBLIC_SITE_URL`) in **Project → Settings → Environment Variables**, separately for Production, Preview and Development.
2. Add your domain in **Project → Settings → Domains** and set the DNS records Vercel shows (Chapter 35).
3. Set `site.siteUrl` (portfolio) or `NEXT_PUBLIC_SITE_URL` (Pillpoint) to the real domain, so canonical URLs, the sitemap and Open Graph tags are correct.
4. Allow the Vercel domain in NestJS CORS if the browser calls the API directly.

> **Difference:** **preview vs production deployment.** Every branch or pull request on Vercel builds a **preview** deployment at its own URL, using the Preview environment variables: perfect for showing a client a change before it goes live. **Production** is built from the main branch and served on your real domain. Point preview deployments at a staging NestJS API and database, never at production data.

Other hosting options are covered in Chapter 35: a Node server on a VPS (`next start` behind Nginx with PM2 or systemd), Docker with `output: "standalone"` (Chapter 33), or platforms with build adapters.

## 17.20 Performance and Core Web Vitals

Google measures real users' experience with three **Core Web Vitals**, which also affect search ranking.

| Metric | Measures | Good | Next.js helps by |
|---|---|---|---|
| **LCP** (Largest Contentful Paint) | When the main content (hero image or heading) appears | ≤ 2.5 s | Server rendering, static shells on a CDN, `next/image` with `preload`, `next/font` |
| **INP** (Interaction to Next Paint) | How fast the page responds to taps and key presses | ≤ 200 ms | Less client JavaScript (Server Components), code splitting, transitions |
| **CLS** (Cumulative Layout Shift) | How much the layout jumps while loading | ≤ 0.1 | `next/image` reserves space, `next/font` matches fallback metrics |

Practical checklist:

- Keep most components on the server; push `"use client"` down.
- Load heavy client code with `next/dynamic` (maps, charts, editors, the portfolio's particle engine).
- Mark the LCP image with `preload`, give every image `sizes`.
- Put slow data behind `<Suspense>` so the shell is not blocked.
- Cache public data with `"use cache"`; run independent requests in parallel.
- Reserve space for anything that loads late (the portfolio reserves the hero stage height so nothing shifts).
- Measure on a real deployment with Lighthouse, PageSpeed Insights and Vercel Speed Insights, not only on your fast laptop.

```tsx
// app/_components/WebVitals.tsx: send real-user metrics to your analytics
"use client";
import { useReportWebVitals } from "next/web-vitals";

export function WebVitals() {
  useReportWebVitals((metric) => {
    // metric.name is "LCP", "INP", "CLS", "FCP" or "TTFB"
    navigator.sendBeacon?.("/api/vitals", JSON.stringify(metric));
  });
  return null;
}
```

> **In one line:** Fast Next.js apps ship little client JavaScript, stream slow parts, cache public data, preload the LCP image and reserve space for everything, then verify with real Core Web Vitals.

> **Looking ahead:** In 2024 Google replaced First Input Delay with **Interaction to Next Paint** (INP) in Core Web Vitals, which moved attention from the first load to how quickly a page reacts to every tap and click. At the same time the **React Compiler** has become stable and can be turned on in Next.js, adding memoisation automatically so you write fewer `useMemo` and `useCallback` calls by hand. Expect performance work to focus more on responsiveness during use, and less on manual optimisation tricks that tools now do for you. What to learn now: how to find long tasks in the browser's Performance panel and how to keep client components small, because no compiler can fix a page that runs too much JavaScript.

## 17.21 Common errors and how to fix them

### Hydration mismatch

**Hydration** is React attaching event handlers to server-rendered HTML in the browser. React expects the first client render to produce exactly the same HTML as the server. If it differs, you see an error such as "Hydration failed because the server rendered text didn't match the client", and React re-renders that part from scratch on the client.

| Cause | Example | Fix |
|---|---|---|
| Time or randomness in render | `new Date().toLocaleTimeString()`, `Math.random()` | Render it after mount (in an effect), or compute it once on the server and pass it down |
| Browser-only values in render | `window.innerWidth`, `localStorage.getItem(...)` | `useSyncExternalStore` with a server snapshot, or an effect |
| Locale or time zone differences | Server in UTC, user in Pakistan (UTC+5) | Format on one side only, or pass an explicit `timeZone` to `Intl.DateTimeFormat` |
| Invalid HTML nesting | `<p><div>…</div></p>`, `<a>` inside `<a>` | Fix the markup; the browser "repairs" it differently from React |
| Browser extensions changing the DOM | Grammarly, password managers, dark-mode extensions adding attributes | Test in a private window; `suppressHydrationWarning` on `<html>` or `<body>` if it is only attributes |

```tsx
"use client";
import { useEffect, useState } from "react";

// ✅ Shows a placeholder on the server and the first client render, then the real time
export function LocalTime() {
  const [time, setTime] = useState<string | null>(null);
  useEffect(() => setTime(new Date().toLocaleTimeString()), []);
  return <span>{time ?? "--:--"}</span>;
}
```

> **Real-world example:** The portfolio's root layout puts `suppressHydrationWarning` on `<html>`. This silences mismatch warnings for that one element's **attributes** only (one level deep), which is useful when a script or extension adds a class to `<html>` before React hydrates. It is not a general fix: it does not suppress mismatches in child content. The portfolio's `useReducedMotion` hook avoids real mismatches correctly with `useSyncExternalStore`, returning `false` on the server.

### Other errors you will meet

| Error message (shortened) | Cause | Fix |
|---|---|---|
| "You're importing a component that needs `useState`. This React Hook only works in a Client Component" | A hook in a Server Component | Add `"use client"` to that file, or move the interactive part into a small client component |
| "Event handlers cannot be passed to Client Component props" | Passing a function from a Server Component | Pass data instead, or a Server Action |
| "`window` is not defined" / "`document` is not defined" | Browser API used during server render | Use it inside `useEffect` or an event handler, or `dynamic(..., { ssr: false })` |
| "async/await is not yet supported in Client Components" | An `async` component with `"use client"` | Fetch in a Server Component parent, or use `use()`/TanStack Query |
| "Route used `params.id`. `params` should be awaited" | Old synchronous access | `const { id } = await params` |
| "Next.js encountered uncached or runtime data during prerendering" | Cache Components: runtime or uncached data outside `<Suspense>` | Wrap in `<Suspense>`, add `"use cache"`, or `generateStaticParams` |
| "`cookies` was called inside `use cache`" | Runtime API in a cached scope | Read it outside and pass the value as an argument |
| "Invalid src prop ... hostname is not configured" | Remote image host not allowed | Add it to `images.remotePatterns` |
| `process.env.X` is `undefined` in the browser | Missing `NEXT_PUBLIC_` prefix (or not rebuilt) | Use the prefix only for public values and redeploy |
| "You cannot have two parallel pages that resolve to the same path" | Two route groups both define the same URL | Remove the duplicate page |
| `NEXT_REDIRECT` caught in your logs | `redirect()` called inside `try/catch` | Move `redirect()` after the `try/catch` |

> **Common mistake:** Adding `"use client"` to the top of `layout.tsx` or `page.tsx` to make one error go away. It "works", but the whole subtree becomes client code: data fetching moves to the browser, secrets become unusable, metadata exports are not allowed in Client Components, and the bundle grows. Find the one component that needs the browser and make only that file a Client Component.

> **In one line:** Most Next.js errors come from mixing up server and client code, from reading runtime data in the wrong place, or from server and client HTML disagreeing; the error message usually names exactly which.

## 17.22 Putting it all together: Pillpoint medicine search

This section assembles the pieces into one working feature. The code below was built with `next build` on Next.js 16.4 with Cache Components enabled, against a small mock of the NestJS API, and the route table at the end is the real build output (trimmed to the routes in this section).

### What we are building

- `/` a home page with a plain search form (works without JavaScript).
- `/medicines?q=...` a search page: static shell plus streamed, cached results.
- `/medicines/[id]` a medicine page with dynamic metadata, `notFound()`, and a reservation form backed by a Server Action.
- `/dashboard` a private page protected by Proxy (optimistic) and `verifySession` (real).
- `/api/revalidate` a webhook NestJS calls after stock changes.
- `sitemap.xml` and `robots.txt`.

```text
1. Browser: GET /medicines?q=pan
2. Next.js: send the static shell from the CDN (h1 + fallback), instantly
3. Next.js: <Results> awaits searchParams
            searchMedicines("pan") with "use cache"
            cache miss ──► NestJS GET /medicines?q=pan ──► JSON
4. Next.js: stream the results HTML into the shell
5. Browser: click "Panadol" ──► /medicines/m1 (prerendered at build)
6. Browser: submit the Reserve form
7. Next.js: reserveMedicine() Server Action
            validate (Zod) ──► NestJS POST /reservations
            updateTag("medicine-m1")
8. Browser: receives new state + fresh page data
```

### 1. Configuration and environment

```typescript
// next.config.ts
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  poweredByHeader: false,
  images: { remotePatterns: [{ protocol: "https", hostname: "res.cloudinary.com" }] },
  async rewrites() {
    return [{ source: "/backend/:path*", destination: `${process.env.API_URL}/:path*` }];
  },
  async redirects() {
    return [{ source: "/search", destination: "/medicines", permanent: true }];
  },
};

export default nextConfig;
```

```bash
# .env.local
API_URL=http://localhost:4000
NEXT_PUBLIC_SITE_URL=http://localhost:3000
JWT_SECRET=dev-only-secret-change-me-32-chars-min
REVALIDATE_SECRET=dev-only-revalidate-secret
```

### 2. Shared types and cached data access

```typescript
// src/lib/types.ts
export interface Medicine {
  id: string;
  name: string;
  pharmacy: string;
  city: string;
  stock: number;
  priceRs: number;
}
```

`src/lib/api.ts` is the file from section 17.8, with `searchMedicines(q)` cached for minutes and `getMedicine(id)` cached for hours, both tagged.

### 3. The search page: static shell plus streamed results

```tsx
// src/app/medicines/page.tsx
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { searchMedicines } from "@/lib/api";

export const metadata: Metadata = { title: "Search medicines" };

export default function MedicinesPage({ searchParams }: PageProps<"/medicines">) {
  return (
    <section className="grid gap-4">
      <h1 className="text-2xl font-bold">Search medicines</h1>
      {/* Static shell: prerendered. Results depend on the request, so they stream. */}
      <Suspense fallback={<p>Loading results…</p>}>
        <Results searchParams={searchParams} />
      </Suspense>
    </section>
  );
}

async function Results({ searchParams }: Pick<PageProps<"/medicines">, "searchParams">) {
  const { q } = await searchParams;                 // runtime data: read inside Suspense
  const query = typeof q === "string" ? q : "";
  const medicines = await searchMedicines(query);   // cached per distinct query

  if (medicines.length === 0) return <p>No pharmacy has “{query}” right now.</p>;
  return (
    <ul className="grid gap-2">
      {medicines.map((m) => (
        <li key={m.id} className="rounded border p-3">
          <Link href={`/medicines/${m.id}`} className="font-semibold">{m.name}</Link>
          <p>{m.pharmacy}, {m.city} · {m.stock > 0 ? `${m.stock} in stock` : "out of stock"}</p>
        </li>
      ))}
    </ul>
  );
}
```

### 4. The medicine page

```tsx
// src/app/medicines/[id]/page.tsx
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getMedicine } from "@/lib/api";
import { ReserveForm } from "./ReserveForm";

// Prerender these IDs at build time; others render on first request
export async function generateStaticParams() {
  return [{ id: "m1" }];
}

export async function generateMetadata({ params }: PageProps<"/medicines/[id]">): Promise<Metadata> {
  const { id } = await params;
  const med = await getMedicine(id);
  return med
    ? { title: med.name, description: `${med.name} at ${med.pharmacy}, ${med.city}` }
    : { title: "Not found" };
}

export default async function MedicinePage({ params }: PageProps<"/medicines/[id]">) {
  const { id } = await params;
  const med = await getMedicine(id);
  if (!med) notFound();                    // renders not-found.tsx

  return (
    <article className="grid gap-3">
      <h1 className="text-2xl font-bold">{med.name}</h1>
      <p>{med.pharmacy}, {med.city}</p>
      <p>Rs {med.priceRs} · {med.stock} in stock</p>
      {med.stock > 0 && <ReserveForm medicineId={med.id} />}
    </article>
  );
}
```

`ReserveForm.tsx` and `actions.ts` are the files from section 17.9. Add `loading.tsx` and `error.tsx` beside the search page (section 17.3) so slow and failed loads have their own UI.

```tsx
// src/app/medicines/error.tsx
"use client"; // error boundaries must be Client Components

import { useEffect } from "react";

export default function MedicinesError({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    console.error(error); // report to Sentry or similar in production
  }, [error]);

  return (
    <div role="alert" className="grid gap-2">
      <h2>We could not load medicines.</h2>
      <button onClick={() => retry()}>Try again</button>   {/* re-fetch and re-render */}
    </div>
  );
}
```

> **Note:** In Next.js 16.3 and later, `error.tsx` receives `retry()`, which re-fetches the segment's data and re-renders it. Older versions (including the portfolio's 15.5) receive `reset()`, which only re-renders without re-fetching; `reset` still exists for that narrower case. The `error` prop may not be an `Error` instance if a Client Component threw something else, so narrow it before reading `message`. In production, errors from Server Components arrive with a generic message and a `digest` you can match in server logs, so secrets in error messages never reach the browser.

### 5. Protection, webhook, sitemap and robots

`proxy.ts` (section 17.11), `lib/session.ts` and the dashboard page (section 17.15), `api/revalidate/route.ts` (section 17.10), and `sitemap.ts` and `robots.ts` (section 17.12) complete the app.

### 6. Build, run and check

```bash
npm run build
```

```text
▲ Next.js 16.4.5 (Turbopack)
- Environments: .env.local
- Cache Components enabled
- Partial Prefetching enabled
✓ Compiled successfully
  Finished TypeScript ...
✓ Generating static pages

Route (app)
┌ ○ /
├ ○ /_not-found
├ ƒ /api/health
├ ƒ /api/revalidate
├ ◐ /dashboard
├ ○ /login
├ ◐ /medicines
├   /medicines/[id]
│ ├ ◐ /medicines/[id]
│ └ ○ /medicines/m1
├ ○ /robots.txt
└ ○ /sitemap.xml

ƒ Proxy (Middleware)
```

```bash
npm run start
curl -s localhost:3000/medicines/m2 | grep -o "<title>[^<]*"
# <title>Augmentin 625mg · Pillpoint
curl -s -o /dev/null -w "%{http_code} %{redirect_url}\n" localhost:3000/dashboard
# 307 http://localhost:3000/login?next=%2Fdashboard
curl -s -o /dev/null -w "%{http_code} %{redirect_url}\n" localhost:3000/search
# 308 http://localhost:3000/medicines
curl -s localhost:3000/backend/medicines?q=aug     # through the rewrite to NestJS
```

Read the route table against your intentions: the home and login pages are fully static, the search and dashboard pages have static shells with streamed parts, `/medicines/m1` was prerendered by `generateStaticParams`, and only the API endpoints run on every request.

> **Note:** When a page calls `notFound()` after streaming has started, the response status may already be `200`. Next.js still renders the not-found UI and adds a `noindex` robots tag so search engines do not index it. If the HTTP status itself matters (for example to an API client), check existence before any Suspense boundary or in a Route Handler.

> **Real-world example:** The same skeleton fits your other projects. For BloodBridge's public website, the donation-centre pages are cached with `cacheTag("centres")`, the "request blood" form is a Server Action that calls NestJS, and the admin area sits behind Proxy plus `verifySession`. For ScamShield AI's web version, a Server Action sends the pasted message to the FastAPI service with the OpenAI key kept on the server, and returns a structured verdict to `useActionState`.

## Next.js cheat sheet

| Goal | Code or command |
|---|---|
| New app | `npx create-next-app@latest my-app` |
| Upgrade | `npx @next/codemod@canary upgrade latest` |
| Run / build / serve | `npm run dev` · `npm run build` · `npm run start` |
| A page at `/about` | `app/about/page.tsx` with `export default function Page()` |
| Shared UI | `layout.tsx` with `{ children }: LayoutProps<"/...">` |
| Loading / error / 404 | `loading.tsx` · `error.tsx` (`"use client"`, `retry`) · `not-found.tsx` |
| Dynamic route | `app/medicines/[id]/page.tsx`; `const { id } = await params` |
| Query string | `const { q } = await searchParams` |
| Group without URL | `app/(dashboard)/...` |
| Prerender params | `export async function generateStaticParams()` |
| Client Component | `"use client"` as the first line |
| Keep code on server | `import "server-only"` |
| Browser-only component | `dynamic(() => import("./Map"), { ssr: false })` in a Client Component |
| Enable Cache Components | `cacheComponents: true` in `next.config.ts` |
| Cache data | `"use cache"; cacheLife("hours"); cacheTag("medicines")` |
| Invalidate after a change | `updateTag("medicines")` (action) · `revalidateTag("medicines", "max")` |
| Stream a slow part | `<Suspense fallback={...}><Slow /></Suspense>` |
| Server Action | `"use server"` file; `<form action={action}>`; `useActionState` |
| API endpoint | `app/api/x/route.ts` with `export async function GET(req)` |
| Proxy | `proxy.ts` exporting `proxy(request)` and `config.matcher` |
| Redirect on the server | `redirect("/login")` · `notFound()` from `next/navigation` |
| Navigate on the client | `<Link href="/x">` · `useRouter().push("/x")` |
| Metadata | `export const metadata` · `export async function generateMetadata()` |
| SEO files | `sitemap.ts` · `robots.ts` · `opengraph-image.tsx` |
| Public env var | `NEXT_PUBLIC_SITE_URL` (inlined at build) |
| Deploy | `git push` with Vercel Git integration, or `vercel --prod` |

## Chapter summary

- Next.js (ZEIT/Vercel, 2016) solves the slow first load, weak SEO and do-it-yourself setup of client-rendered React SPAs by rendering on the server and bundling routing, data, APIs and optimisation.
- Use the **App Router** (`app/`). Next.js 16 is the current major version: Turbopack by default, `proxy.ts` instead of `middleware.ts`, async request APIs only, and opt-in **Cache Components**.
- **Folders are routes**; `page`, `layout`, `template`, `loading`, `error`, `global-error`, `not-found`, `route` and `default` are special files that nest in a fixed order.
- **Dynamic segments** (`[id]`, `[...slug]`) pass `params` as a **Promise**; `generateStaticParams` prerenders known values; **route groups** `(name)` organise without changing URLs; **parallel** (`@slot`) and **intercepting** (`(.)`) routes build shareable modals.
- Components are **Server Components** by default; `"use client"` marks interactive leaves; props crossing the boundary must be serialisable; `server-only` protects server code.
- **SSG, SSR, ISR, CSR, streaming and PPR** describe when and where HTML is made; with Cache Components, each route is a static shell plus streamed dynamic parts, and the build table shows ○, ◐ and ƒ.
- Fetch directly in Server Components, in **parallel** where possible. Cache explicitly with **`"use cache"`, `cacheLife` and `cacheTag`**; invalidate with **`updateTag`** (actions) or **`revalidateTag(tag, profile)`**. The previous model uses `fetch` options and route segment config.
- **Server Actions** (`"use server"`) handle forms and mutations; they are public endpoints, so always validate and authorise inside them.
- **Route Handlers** (`route.ts`) are HTTP endpoints for webhooks and third parties; **Proxy** does fast, optimistic redirects and rewrites before routes.
- The **Metadata API**, `sitemap.ts`, `robots.ts`, `opengraph-image.tsx` and JSON-LD make pages visible and shareable.
- `next/image`, `next/font`, `next/link`, `next/script` and `next/dynamic` optimise images, fonts, navigation, scripts and bundles.
- Only **`NEXT_PUBLIC_`** variables reach the browser, inlined at build time; everything else stays on the server.
- For NestJS backends, store the JWT in an **httpOnly cookie**, check it optimistically in Proxy, and verify it in every page, action and API that touches private data.
- Deploy to **Vercel** with Git integration (previews per pull request), watch **Core Web Vitals** (LCP, INP, CLS), and fix **hydration mismatches** by keeping the first client render identical to the server HTML.

## Key terms

| Term | Simple meaning |
|---|---|
| Next.js | A React framework for server rendering, routing, data and deployment |
| App Router | The `app/` folder routing system built on Server Components |
| Pages Router | The older `pages/` routing system |
| Route segment | One folder in the URL path, such as `medicines` or `[id]` |
| Layout | UI that wraps child routes and persists across navigation |
| Template | Like a layout, but re-mounted on every navigation |
| Dynamic segment | A `[name]` folder that matches any value |
| Catch-all segment | A `[...name]` folder that matches several path parts |
| Route group | A `(name)` folder that organises routes without affecting the URL |
| Parallel route | A `@slot` folder rendered alongside the main page |
| Intercepting route | A `(.)name` folder that shows a route inside the current page |
| Server Component | Runs only on the server; ships no JavaScript |
| Client Component | Marked `"use client"`; rendered on the server and hydrated in the browser |
| Hydration | React attaching interactivity to server-rendered HTML |
| CSR / SSR / SSG / ISR | Client rendering / per-request server rendering / build-time rendering / static pages regenerated later |
| Streaming | Sending HTML in chunks as parts of the page finish |
| Partial Prerendering (PPR) | A static shell served instantly with dynamic parts streamed in |
| Static shell | The prerendered HTML of a route, including Suspense fallbacks |
| Cache Components | The Next.js 16 model where caching is declared with `"use cache"` |
| `cacheLife` | Sets how long a cached result stays fresh |
| `cacheTag` | Labels a cached result so it can be invalidated |
| Revalidation | Refreshing cached data after a time or an event |
| Server Function / Server Action | A `"use server"` function callable from the client; an action changes data |
| Progressive enhancement | Features that work without JavaScript and improve when it loads |
| Route Handler | A `route.ts` file that defines an HTTP endpoint |
| Proxy | `proxy.ts` code that runs before routes (formerly middleware) |
| Matcher | The list of paths Proxy runs for |
| Metadata API | `metadata` and `generateMetadata` exports that produce head tags |
| Open Graph | Meta tags that control link previews on social apps |
| JSON-LD | Structured data that describes a page to search engines |
| `NEXT_PUBLIC_` | Prefix that inlines an environment variable into browser code |
| Rewrite | Serving a different path or server without changing the URL |
| Redirect | Telling the browser to go to a different URL |
| Preview deployment | A separate Vercel deployment for each branch or pull request |
| Core Web Vitals | LCP, INP and CLS: Google's real-user experience metrics |
| Hydration mismatch | Server HTML and the first client render disagree |

## Exercises

1. Create a new app with `npx create-next-app@latest` using the recommended defaults. List every file in the project and write one sentence about each.
2. Add `/about` and `/contact` pages and a shared navbar in the root layout using `<Link>`. Navigate between them and confirm in DevTools (Network tab) that there is no full page reload.
3. Create `app/medicines/[id]/page.tsx` that awaits `params` and displays the ID. Add `not-found.tsx` and call `notFound()` when the ID does not start with `m`.
4. Add `loading.tsx` to a route and simulate a slow fetch with `await new Promise(r => setTimeout(r, 2000))`. Then replace `loading.tsx` with a `<Suspense>` around only the slow component and compare what appears first.
5. Take a page with a counter button. Make the page a Server Component and move only the button into a `"use client"` file. Explain what JavaScript the browser now receives.
6. Create a cached `getCities()` function with `"use cache"`, `cacheLife("days")` and `cacheTag("cities")`. Use it in two pages and confirm in the build output that both are static.
7. Build a "Add pharmacy" form with a Server Action that validates with Zod, returns field errors through `useActionState`, and calls `updateTag("pharmacies")` on success.
8. Write a Route Handler `POST /api/revalidate` protected by a secret header, and call it with `curl` to revalidate a tag. Show that a request without the header gets `401`.
9. Add `proxy.ts` that redirects `/dashboard/*` to `/login` when there is no `session` cookie, with a matcher. Prove with `curl -i` that static assets are not affected.
10. Add `metadata`, `generateMetadata`, `sitemap.ts`, `robots.ts` and an `opengraph-image.tsx` to an app. Check the generated tags with "View page source" and the image at `/opengraph-image`.
11. Replace an `<img>` with `next/image` for a remote image. Fix the hostname error with `images.remotePatterns`, add `sizes`, and compare the downloaded file size on a narrow mobile viewport.
12. Deliberately create a hydration mismatch by rendering `new Date().toLocaleTimeString()` in a Client Component. Read the error, then fix it two different ways.
13. Implement the login flow from section 17.15 against a small NestJS (or mock) `/auth/login` endpoint, storing the JWT in an httpOnly cookie, and protect the dashboard with both Proxy and `verifySession`.
14. Upgrade a copy of your portfolio from Next.js 15.5 to the latest 16.x with the codemod. Record every change the codemod made and every build error you had to fix, then deploy it as a Vercel preview.

## Interview questions

> **Interview:** What problems does Next.js solve compared with a plain React SPA?

A client-rendered SPA sends an almost empty HTML page and must download, parse and run JavaScript and then fetch data before showing content, which hurts first-load speed on slow devices and makes content harder for crawlers and link-preview bots to read. Next.js renders React on the server or at build time, so the first response contains real HTML, and it adds the pieces every production app needs: file-based routing with nested layouts, code splitting, streaming, data fetching and caching, Server Actions and Route Handlers for server logic, image and font optimisation, a metadata API for SEO, and zero-configuration deployment. With React Server Components, much of the UI never ships JavaScript at all.

> **Interview:** Explain the difference between Server Components and Client Components in the App Router.

Server Components are the default. They run only on the server or at build time, can be async, can access databases, file systems and secrets directly, and send only their rendered output to the browser, so their code and dependencies add nothing to the bundle. They cannot use state, effects, event handlers or browser APIs. Client Components are marked with `"use client"` at the top of a file; that file and its imports are bundled for the browser, rendered to HTML on the server for the first load, and hydrated so they can use hooks and handle events. Props passed from server to client must be serialisable, and a Client Component can render Server Components only when they are passed in as children or other props. Good practice is to keep `"use client"` at the smallest interactive leaves.

> **Interview:** Compare SSR, SSG, ISR and CSR. When would you use each?

SSG renders pages at build time and serves them from a CDN, which is fastest and cheapest but shows data only as fresh as the last build, so it suits marketing pages, documentation and a portfolio. SSR renders on every request, so data is always current and can be personalised, at the cost of server work and waiting for data on each request, which suits dashboards and search results. ISR serves static pages but regenerates them in the background after a time limit or an on-demand trigger, giving near-static speed with fresh-enough data, which suits product, medicine or blog pages. CSR renders in the browser after JavaScript loads, which is acceptable for private, highly interactive screens but weak for first load and SEO. In modern Next.js these combine in one route through Partial Prerendering: a static shell with dynamic parts streamed in.

> **Interview:** How does caching work in Next.js 16 with Cache Components?

Caching is opt-in and explicit. With `cacheComponents` enabled, any async function, component or file can start with the `"use cache"` directive; its return value is cached, and the compiler builds the cache key from the build ID, the function's identity and its serialisable arguments, including captured variables. `cacheLife` sets how long the entry is fresh and when it expires, and `cacheTag` labels it. After a mutation, `updateTag` in a Server Action expires the tag immediately so the user reads their own write, while `revalidateTag(tag, profile)` marks it stale for stale-while-revalidate behaviour, and `revalidatePath` targets a URL. Cached scopes cannot call `cookies()` or `headers()`; you read those outside and pass values in. Anything not cached runs at request time and should be wrapped in Suspense so it streams into the prerendered static shell.

> **Interview:** What are Server Actions, and what security considerations apply?

Server Actions are async functions marked with `"use server"` that run on the server but can be invoked from forms or client code; Next.js exposes each one through an internal POST endpoint and handles serialising arguments and results. They integrate with `useActionState` for returned state and pending flags, with progressive enhancement for forms, and with cache invalidation through `updateTag`, `revalidatePath` and `refresh`. Because every action is a publicly reachable endpoint, you must treat its input as untrusted: validate it with a schema such as Zod, verify the session inside the action, check that the user is authorised for the specific resource to prevent IDOR, avoid returning sensitive data, and not rely on hidden buttons or Proxy matchers for protection.

> **Interview:** What is `proxy.ts`, and how is it different from middleware in older versions?

`proxy.ts` is the Next.js 16 name for what used to be `middleware.ts`. It exports a `proxy` function that receives a `NextRequest` before routes are rendered and can redirect, rewrite, set headers and cookies, or return a response; an exported `config.matcher` limits which paths it runs for. The behaviour is largely the same as middleware, but it now runs on the Node.js runtime, and the rename makes clear that it is a network boundary in front of the app rather than Express-style middleware. It should do only fast work such as optimistic cookie checks, redirects and header changes, never be the sole authorisation layer, and always have a matcher so it does not run for static assets.

> **Interview:** What causes a hydration mismatch, and how do you fix it?

Hydration is React attaching to server-rendered HTML; it expects the first client render to produce identical markup. A mismatch happens when the server and client render different output, for example because of `Date.now()`, `Math.random()`, locale or time-zone formatting, reading `window` or `localStorage` during render, invalid HTML nesting that the browser repairs, or browser extensions modifying the DOM. Fixes are to render client-only values after mount in an effect, use `useSyncExternalStore` with a server snapshot, format dates with an explicit time zone or on one side only, correct the markup, or load the component with `dynamic(..., { ssr: false })`. `suppressHydrationWarning` only silences attribute and text differences on a single element and is meant for unavoidable cases such as `<html>` attributes.

> **Interview:** How would you implement authentication in a Next.js app that uses a NestJS backend?

I would keep NestJS as the owner of users, password hashing, roles and token issuing, since the Flutter app uses the same API. A login Server Action validates the form with Zod, calls the NestJS login endpoint, and stores the returned JWT in an httpOnly, Secure, SameSite cookie, so browser JavaScript cannot read it and it is sent with every request. `proxy.ts` performs a fast optimistic check and redirects users without a cookie away from private routes. A `server-only` data access layer exposes a `verifySession` function, wrapped in React `cache`, that verifies the JWT with a library such as `jose` and returns the user ID and role; every private page, Server Action and Route Handler calls it, and server-side requests to NestJS forward the token in the `Authorization` header, where NestJS guards enforce roles and ownership again.

> **Interview:** How do environment variables work in Next.js, and what is the risk with `NEXT_PUBLIC_`?

Next.js loads `.env`, `.env.local` and environment-specific files into `process.env`, with real environment variables taking precedence and `.local` files intended to stay out of Git. Variables without a prefix are available only in server code such as Server Components, Server Actions, Route Handlers and Proxy. Variables prefixed with `NEXT_PUBLIC_` are inlined into the client JavaScript at build time, which means they are visible to anyone and are frozen at the value present during `next build`, so changing them requires a rebuild. Secrets must therefore never use the prefix; client code that needs a secret-backed operation should call the server through an action or Route Handler.
