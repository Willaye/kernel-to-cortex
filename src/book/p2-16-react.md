# Chapter 16: React

Almost every modern web interface you will build, from the Pillpoint pharmacy dashboard to your own portfolio site, is a React application. React is also the base layer of Next.js (Chapter 17), and its ideas (components, state, one-way data flow, rebuilding the UI from data) appear again in Flutter widgets (Chapter 19). Learning React well means learning how interactive interfaces are built today, not just one library.

React is easy to start and hard to master. You can show a button and a counter in ten minutes. But real apps fail in subtle ways: a list that shows the wrong row after sorting, an effect that fetches data in an endless loop, a form that loses what the user typed, a page that re-renders a thousand cards on every key press. Every one of these bugs comes from not understanding how React decides what to render and when. This chapter explains that model clearly, then builds on it step by step.

We start with the problem React was invented to solve, write our first component, and finish with a complete, tested donor search screen for BloodBridge that talks to a NestJS API.

**What you will learn in this chapter**

- Why React was created and what "declarative UI" means
- How to create a React project with Vite and what every file does
- Components, JSX and its rules, props and `children`
- Rendering lists with keys, and conditional rendering
- Handling events and holding state with `useState`
- How rendering really works: render, commit, reconciliation, the virtual DOM and Fiber
- Using `useEffect` correctly, and when you do not need it at all
- `useRef`, `useMemo`, `useCallback`, `useReducer`, `useContext` and custom hooks
- Forms: controlled and uncontrolled inputs, React Hook Form with Zod
- Data fetching with TanStack Query
- State management options: Context, Zustand and Redux Toolkit
- React 19 features: Actions, `useActionState`, `useOptimistic`, `use`, ref as a prop, and newer 19.x additions
- Server Components and Client Components as a concept
- Error boundaries and Suspense
- Performance: `memo`, the React Compiler and profiling
- Component architecture, folder structure and testing with React Testing Library

> **Analogy:** Throughout this chapter, think of a React app as **a spreadsheet**. Some cells hold raw values that you type in (this is **state**). Other cells hold formulas such as `=B2*C2` (these are **components**: they turn values into output). You never repaint a formula cell by hand. You change an input cell, and the spreadsheet recalculates every cell that depends on it. React is the recalculation engine for your user interface.

## 16.1 The problem React solved

Before React, most interactive web pages were built by finding elements in the page and changing them directly. This is called **imperative** DOM manipulation: you give the browser a list of instructions, step by step. Recall from Chapter 11 (HTML) and Chapter 14 (JavaScript in Depth) that the **DOM** (Document Object Model) is the tree of objects the browser builds from your HTML.

Here is a tiny "unread alerts" badge written that way:

```javascript
// Imperative: you describe HOW to change the page, step by step
let unread = 0;
const badge = document.querySelector("#badge");
const list = document.querySelector("#alerts");

function addAlert(text) {
  unread += 1;
  badge.textContent = String(unread);            // step 1: update the number
  badge.hidden = unread === 0;                   // step 2: show or hide the badge
  const li = document.createElement("li");       // step 3: build a list item
  li.textContent = text;
  list.prepend(li);                              // step 4: insert it
}

function markAllRead() {
  unread = 0;
  badge.textContent = "0";                       // easy to forget one of these lines
  badge.hidden = true;
}
```

This works for one badge. Now imagine the NOX monitoring dashboard: alerts arrive over Socket.IO, the same unread count appears in the navbar, the sidebar and the browser tab title, filters hide some alerts, and a device can be locked from three different places. Every new feature adds more "if this changes, also update that" code. Sooner or later one place is forgotten, and the screen shows data that disagrees with itself.

> **The problem it solved:** By 2011 Facebook's web app had exactly this problem. Notifications, chat and the news feed all showed overlapping data, and keeping every part of the page in sync by hand produced constant bugs. A Facebook engineer, **Jordan Walke**, built a prototype in which the UI was described as a function of the data, and the library worked out the DOM changes itself. It was used on Facebook's news feed and then on Instagram, and Facebook released it as open source as **React** at JSConf US in **May 2013**. At first many developers disliked mixing HTML-like syntax into JavaScript, but the idea of "UI = f(state)" won, and it now shapes almost every UI framework, including Flutter, SwiftUI and Jetpack Compose.

### Declarative UI

React lets you write **declarative** code: you describe **what** the screen should look like for the current data, and React works out **how** to change the DOM.

```tsx
// Declarative: you describe WHAT the UI is for the current data
function AlertsPanel({ alerts }: { alerts: string[] }) {
  return (
    <section>
      {alerts.length > 0 && <span id="badge">{alerts.length}</span>}
      <ul>
        {alerts.map((text) => (
          <li key={text}>{text}</li>
        ))}
      </ul>
    </section>
  );
}
```

There is no "update the badge" step. The badge is simply *whatever* `alerts.length` is right now. If the list changes, React calls the function again and updates only what is different.

> **Difference:** **imperative vs declarative UI.** Imperative code is a list of instructions ("find the badge, set its text to 3, show it"). Declarative code is a description of the result ("the badge shows the number of alerts"). Imperative code grows with the number of possible *changes*; declarative code grows only with the number of possible *states*. React, Flutter and SwiftUI are declarative. jQuery and plain DOM code are imperative.

> **Key idea:** In React, **UI = f(state)**. Your components are functions from data to a description of the screen. You change data; React changes the screen.

### React is a library, not a framework

React itself only does one job: turning components and state into UI and keeping it updated. It does not include routing, data fetching, a build system or server rendering. Those come from the ecosystem or from a **framework** built on React.

| Need | Common choice |
|---|---|
| Build tool for a client-only app | **Vite** |
| Full-stack framework (routing, server rendering, APIs) | **Next.js** (Chapter 17), React Router in framework mode, Remix |
| Server data fetching and caching | **TanStack Query** |
| Forms | **React Hook Form** + **Zod** |
| Global client state | Context, **Zustand**, **Redux Toolkit** |
| Styling | **Tailwind CSS** (Chapter 13), CSS Modules |
| Testing | **Vitest** + **React Testing Library**, Playwright |
| Mobile apps | React Native (you use Flutter instead, Part III) |

`react` is the core package (components, hooks). `react-dom` is the **renderer** that connects React to the browser DOM. React Native is a different renderer that connects the same core to native iOS and Android views.

> **Note:** React is now governed by the **React Foundation**, an independent foundation under the Linux Foundation, rather than by Meta alone. For you, nothing changes in daily work: the packages, docs (react.dev) and release process stay the same.

> **In one line:** React is a library that lets you describe your UI as a function of data, and it updates the real page for you whenever the data changes.

> **From the past:** For its first years React was released under a "BSD plus Patents" licence written by Facebook. In 2017 the Apache Software Foundation banned that licence from its projects, and Matt Mullenweg announced that WordPress would stop its plans to build on React because of it. Many companies' lawyers had the same worry about the patent clause. In September 2017 Facebook relicensed React under the standard MIT licence, starting with React 16. The lesson for you: a library's licence is part of the decision to use it, and clients and employers will check it even if you do not.

## 16.2 Creating a React project

There are two common ways to start a React app today:

- **Vite**, for a client-only single-page app (SPA): an admin dashboard behind a login, an internal tool, a widget.
- **Next.js**, when you need routing, SEO, server rendering or API routes in the same project (Chapter 17).

> **Common mistake:** Following an old tutorial that uses `npx create-react-app`. Create React App was the official starter for years, but it was deprecated in early 2025 and is no longer maintained. Use Vite for a plain React app or a framework such as Next.js.

### Vite in one command

```bash
npm create vite@latest donor-ui -- --template react-ts   # React + TypeScript template
cd donor-ui
npm install            # install dependencies listed in package.json
npm run dev            # start the dev server (usually http://localhost:5173)
npm run build          # type-check and produce an optimised build in dist/
npm run preview        # serve the dist/ build locally to test it
```

The `--` passes `--template react-ts` through npm to the Vite creator. **Vite** (French for "fast") is a build tool. In development it serves your source files to the browser almost instantly and updates the page on every save without losing state; this is called **Hot Module Replacement (HMR)**. For production it bundles everything into a few small, optimised files.

### The project tree

```text
donor-ui/
├── index.html            the single HTML page; has <div id="root">
├── package.json          dependencies and scripts
├── vite.config.ts        Vite configuration (plugins, aliases, dev server)
├── tsconfig.json         points to the two configs below
├── tsconfig.app.json     TypeScript settings for src/ (browser code)
├── tsconfig.node.json    TypeScript settings for vite.config.ts (Node code)
├── public/               copied as-is to the build (favicon, robots.txt)
└── src/
    ├── main.tsx          entry point: mounts <App /> into #root
    ├── App.tsx           the top-level component
    ├── App.css           styles for App
    ├── index.css         global styles
    └── assets/           images imported from code
```

The files connect like this:

```text
browser requests /
      │
      ▼
index.html ── <script type="module" src="/src/main.tsx">
      │
      ▼
src/main.tsx ── import App from "./App"  ── import "./index.css"
      │
      ▼
createRoot(#root).render(<App />)
      │
      ▼
App.tsx ── imports your components ── they import hooks, API code, types
```

### `main.tsx` line by line

```tsx
import { StrictMode } from "react";          // a development-only checker
import { createRoot } from "react-dom/client"; // the browser renderer
import "./index.css";                        // global CSS, bundled by Vite
import App from "./App.tsx";

// Find <div id="root"> in index.html and let React control everything inside it
createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
```

- `createRoot` creates a **root**: the place where React takes over a piece of the real DOM. Everything inside `#root` now belongs to React.
- The `!` after `getElementById` is TypeScript's non-null assertion (Chapter 15): "I promise this element exists".
- `StrictMode` renders components twice and runs effects twice **in development only**, to expose bugs early. Section 16.9 explains why.

### `package.json` for a React app

```json
{
  "name": "donor-ui",
  "private": true,
  "type": "module",
  "scripts": {
    "dev": "vite",
    "build": "tsc -b && vite build",
    "preview": "vite preview"
  },
  "dependencies": {
    "react": "^19.3.1",
    "react-dom": "^19.3.1"
  },
  "devDependencies": {
    "@types/react": "^19.3.0",
    "@types/react-dom": "^19.3.0",
    "@vitejs/plugin-react": "^6.1.2",
    "typescript": "~7.0.2",
    "vite": "^8.3.6"
  }
}
```

| Field | Meaning |
|---|---|
| `"type": "module"` | Files use ES modules (`import`/`export`), see Chapter 8 |
| `dev` | Starts the Vite dev server with HMR |
| `build` | `tsc -b` type-checks the whole project, then `vite build` bundles it into `dist/` |
| `react`, `react-dom` | Runtime dependencies: they ship to the browser |
| `@types/react` | TypeScript type definitions for React |
| `@vitejs/plugin-react` | Teaches Vite to compile JSX and enables Fast Refresh |

Your exact version numbers will differ; the template always installs the latest. React follows semantic versioning (Chapter 8), so any 19.x release is compatible with code written for React 19.

### Environment variables in Vite

Vite exposes only variables that start with `VITE_` to browser code, through `import.meta.env`:

```bash
# .env.local  (not committed)
VITE_API_URL=http://localhost:3000
```

```typescript
const API_URL = import.meta.env.VITE_API_URL ?? "http://localhost:3000";
```

> **Warning:** Everything in a Vite `VITE_` variable (and a Next.js `NEXT_PUBLIC_` variable) is copied into the JavaScript bundle and is readable by anyone who opens DevTools. Only put public values there, such as an API base URL or a public Maps key restricted by domain. Secrets stay on the server (Chapter 3, section 3.9).

> **From the past:** In 2016 the React team released **Create React App** (CRA), a single command that set up webpack, Babel and a dev server so beginners could start without any configuration. For years it was the standard way to begin a React project, and countless tutorials used it. Over time it fell behind faster tools such as Vite, and it had no answer for routing, data loading or server rendering. In early 2025 the React team officially deprecated Create React App and now recommends starting with a framework or a build tool such as Vite. The lesson for you: starter tools come and go, so learn what they set up for you (a bundler, a dev server, environment variables) rather than only the command that runs them.

## 16.3 Components and JSX

A **component** is a JavaScript function that returns a description of some UI. Its name must start with a capital letter.

```tsx
// src/components/Greeting.tsx
export function Greeting() {
  return <h1>Welcome to BloodBridge</h1>;
}
```

```tsx
// src/App.tsx
import { Greeting } from "./components/Greeting";

export default function App() {
  return (
    <main>
      <Greeting />
      <Greeting />   {/* a component can be reused any number of times */}
    </main>
  );
}
```

The HTML-like syntax is **JSX** (JavaScript XML). Browsers do not understand JSX. The build tool compiles each JSX tag into a function call:

```tsx
// What you write
const el = <button className="btn" disabled>Save</button>;

// Roughly what the compiler produces (the "automatic JSX runtime")
import { jsx } from "react/jsx-runtime";
const el2 = jsx("button", { className: "btn", disabled: true, children: "Save" });
```

The result is a plain JavaScript object called a **React element**: a lightweight description such as `{ type: "button", props: { className: "btn", ... } }`. It is not a real DOM node. React later turns these descriptions into real DOM nodes.

> **Difference:** **component vs element.** A *component* is the function (`Greeting`), the recipe. An *element* is the object a component returns or that JSX creates (`<Greeting />`), one description of what to show. React calls your component to get elements, and turns elements into DOM nodes.

### The rules of JSX

| Rule | Example | Why |
|---|---|---|
| Return **one root** element | Wrap siblings in `<div>` or a **fragment** `<>...</>` | A function returns one value |
| **Close every tag** | `<img />`, `<input />`, `<br />` | JSX is XML-like and strict |
| `className`, not `class` | `<div className="card">` | `class` is a reserved word in JavaScript |
| `htmlFor`, not `for` | `<label htmlFor="email">` | `for` is a reserved word too |
| **camelCase** attributes | `onClick`, `tabIndex`, `strokeWidth` | They become JavaScript property names |
| `aria-*` and `data-*` stay dashed | `aria-label="Close"`, `data-testid="send"` | Special exception |
| `{}` for JavaScript **expressions** | `<p>{donor.name}</p>`, `<p>{2 + 3}</p>` | Anything that produces a value |
| `style` takes an **object** | `style={{ marginTop: 12 }}` | Outer `{}` is JSX, inner `{}` is the object |
| Comments use `{/* */}` | `{/* hero section */}` | `<!-- -->` is not valid JSX |
| Components start with a **capital** | `<DonorCard />` | Lowercase means an HTML tag (`<div>`) |

```tsx
export function DonorBadge() {
  const name = "Ayesha";
  const units = 2;
  return (
    <>
      {/* A fragment groups elements without adding a DOM node */}
      <label htmlFor="units" className="text-sm">Units for {name}</label>
      <input id="units" type="number" defaultValue={units} style={{ width: 80 }} />
      <p aria-live="polite">{units > 1 ? "Multiple units" : "One unit"}</p>
    </>
  );
}
```

> **Common mistake:** Writing an `if` statement inside JSX braces: `{if (ok) { ... }}`. Braces accept only **expressions**, not statements (Chapter 4, section 4.1). Use a ternary `cond ? a : b`, `cond && a`, or compute the value in a variable above the `return`.

### Components must be pure

React expects a component to behave like a **pure function**: given the same props and state, it returns the same JSX, and it does not change anything outside itself while rendering.

```tsx
let renderCount = 0;

// ❌ Impure: changes a variable outside the component during render
function BadCounter() {
  renderCount += 1;
  return <p>Rendered {renderCount} times</p>;
}

// ✅ Pure: output depends only on its inputs
function GoodBadge({ count }: { count: number }) {
  return <p>{count} alerts</p>;
}
```

React may call your component many times, in a different order, or twice in StrictMode. Purity makes that safe. Side effects such as fetching data, starting timers or writing to `localStorage` belong in **event handlers** or **effects** (section 16.9), never in the render body.

> **In one line:** A component is a pure function, written with JSX, that turns its inputs into a description of UI.

## 16.4 Props and children

**Props** (properties) are the inputs to a component. A parent passes them like HTML attributes; the child receives them as one object.

```tsx
// Typing props with an interface (Chapter 15)
interface DonorCardProps {
  name: string;
  bloodGroup: string;
  distanceKm: number;
  verified?: boolean;              // optional prop
}

// Destructure props in the parameter list; give defaults with =
export function DonorCard({ name, bloodGroup, distanceKm, verified = false }: DonorCardProps) {
  return (
    <article className="rounded-xl border p-4">
      <h3>
        {name} {verified && <span aria-label="Verified">✓</span>}
      </h3>
      <p>{bloodGroup} · {distanceKm.toFixed(1)} km away</p>
    </article>
  );
}

// Usage: strings in quotes, everything else in braces
<DonorCard name="Ayesha Khan" bloodGroup="O+" distanceKm={2.4} verified />;
```

`verified` written alone means `verified={true}`.

> **Key idea:** Props are **read-only**. A child must never change its props. Data flows **one way**: down from parent to child. If a child needs to change something, the parent passes down a function, and the child calls it (section 16.6).

> **Analogy:** Props are the values a spreadsheet formula reads from other cells. A formula cell can read `B2`, but it cannot overwrite `B2`. Only the cell's owner can.

### `children`

Whatever you put **between** a component's opening and closing tags arrives as the special prop `children`. This lets you build wrapper components such as cards, modals and layouts.

```tsx
import type { ReactNode } from "react";

interface CardProps {
  title: string;
  children: ReactNode;   // ReactNode = anything React can render
}

export function Card({ title, children }: CardProps) {
  return (
    <section className="rounded-2xl bg-neutral-900 p-6">
      <h2 className="mb-3 text-lg font-semibold">{title}</h2>
      {children}
    </section>
  );
}

// Usage
<Card title="Nearby donors">
  <p>3 donors within 10 km</p>
  <button type="button">View all</button>
</Card>;
```

`ReactNode` includes elements, strings, numbers, `null`, `undefined`, booleans and arrays of these. `null`, `undefined`, `true` and `false` render nothing.

### Composition instead of configuration

Instead of a component with twenty props (`showHeader`, `headerIcon`, `footerText`...), pass pieces of UI as props or children. This is **composition**, the React version of "composition over inheritance" (Chapter 5).

```tsx
interface PanelProps {
  header: ReactNode;      // a "slot" for any UI
  actions?: ReactNode;
  children: ReactNode;
}

export function Panel({ header, actions, children }: PanelProps) {
  return (
    <div className="panel">
      <div className="flex justify-between">{header}{actions}</div>
      {children}
    </div>
  );
}

<Panel header={<h2>Device NX-102</h2>} actions={<button>Lock</button>}>
  <p>Last seen 2 minutes ago in Karachi</p>
</Panel>;
```

### Extending native elements

For your own `Button`, accept every normal `<button>` prop by extending React's built-in type. The portfolio's `components/ui/Button.tsx` uses the same idea.

```tsx
import type { ComponentProps } from "react";

type ButtonProps = ComponentProps<"button"> & {
  variant?: "primary" | "ghost";
};

export function Button({ variant = "primary", className = "", ...rest }: ButtonProps) {
  const base = "rounded-full px-5 py-2 font-medium";
  const look = variant === "primary" ? "bg-amber-700 text-white" : "border border-current";
  // ...rest forwards onClick, type, disabled, aria-*, and even ref (React 19)
  return <button className={`${base} ${look} ${className}`} {...rest} />;
}

<Button type="submit" onClick={() => console.log("saved")}>Save</Button>;
```

> **Difference:** **props vs state.** *Props* come from the parent and are read-only inside the component, like function arguments. *State* is owned by the component itself and can change over time, like a variable the component remembers. When either changes, the component re-renders.

> **In one line:** Props are read-only inputs passed down from parent to child, and `children` is the prop that holds whatever you nest inside a component.

## 16.5 Rendering lists and conditional rendering

### Lists with `map`

To render a list, turn an array of data into an array of elements with `map` (Chapter 4, section 4.10).

```tsx
interface Pharmacy { id: string; name: string; inStock: boolean }

export function PharmacyList({ pharmacies }: { pharmacies: Pharmacy[] }) {
  return (
    <ul>
      {pharmacies.map((p) => (
        <li key={p.id}>
          {p.name} {p.inStock ? "· in stock" : "· out of stock"}
        </li>
      ))}
    </ul>
  );
}
```

### Why keys matter

Every item in a list needs a `key` prop: a string or number that is **unique among its siblings** and **stable** across renders. React uses keys to match the items of the new list with the items of the old one.

```text
Old render                     New render (a donor added at the top)
key=a  Ayesha                  key=z  Zara      ← new: create one <li>
key=b  Bilal                   key=a  Ayesha    ← same key: keep, move
key=c  Chand                   key=b  Bilal     ← same key: keep, move
                               key=c  Chand     ← same key: keep, move
```

With keys, React knows only one item is new. Without stable keys it would compare by **position**: it would think item 0 changed from Ayesha to Zara, item 1 from Bilal to Ayesha, and so on, and update every row.

> **Common mistake:** Using the array **index** as the key (`key={i}`) for a list that can be reordered, filtered or have items inserted. The key then belongs to the *position*, not the *item*. If each row has its own state (a checkbox, an input, an open/closed panel), that state stays at the old position and appears on the wrong item after sorting. Use a real ID from the data, such as the database primary key. The index is acceptable only for a static list that never changes order.

> **Common mistake:** Generating keys during render, such as `key={Math.random()}` or `key={crypto.randomUUID()}`. The key changes on every render, so React destroys and recreates every row each time, losing input focus and state. Create IDs once, when the data is created, never while rendering.

### Conditional rendering

```tsx
interface StatusProps { loading: boolean; error: string | null; count: number }

export function SearchStatus({ loading, error, count }: StatusProps) {
  // 1. Early return for whole-component conditions
  if (loading) return <p role="status">Searching…</p>;
  if (error) return <p role="alert">{error}</p>;

  return (
    <div>
      {/* 2. Ternary when there are two alternatives */}
      {count > 0 ? <p>{count} donors found</p> : <p>No donors yet</p>}

      {/* 3. && when there is something or nothing */}
      {count > 20 && <p>Try a smaller radius to narrow results.</p>}
    </div>
  );
}
```

> **Common mistake:** Writing `{count && <p>{count} results</p>}`. When `count` is `0`, the expression `0 && ...` evaluates to `0`, and React renders the number **0** on the page. Make the left side a real boolean: `{count > 0 && ...}` or `{!!count && ...}`.

> **In one line:** Render lists with `map` and a stable, unique `key` per item, and choose between UI with early returns, ternaries and `&&` on real booleans.

## 16.6 Handling events

You attach event handlers with camelCase props such as `onClick`, `onChange`, `onSubmit` and `onKeyDown`. You pass a **function**; React calls it when the event happens.

```tsx
export function LockButton({ deviceId }: { deviceId: string }) {
  function handleClick() {
    console.log(`Locking ${deviceId}`);
  }

  return (
    <>
      <button type="button" onClick={handleClick}>Lock</button>       {/* ✅ pass the function */}
      <button type="button" onClick={() => console.log("Unlock")}>Unlock</button> {/* ✅ inline */}
    </>
  );
}
```

> **Common mistake:** Writing `onClick={handleClick()}` with brackets. That **calls** the function immediately during render and passes its return value (`undefined`) as the handler. If the function changes state, it causes an infinite render loop ("Too many re-renders"). Pass `handleClick`, or wrap it: `onClick={() => handleClick(id)}`.

### The event object and TypeScript

React passes a **synthetic event**: a wrapper around the browser's native event that behaves the same in every browser. It has the usual `target`, `currentTarget`, `preventDefault()` and `stopPropagation()`.

```tsx
import type { ChangeEvent, FormEvent, KeyboardEvent } from "react";

export function CitySearch({ onSearch }: { onSearch: (city: string) => void }) {
  function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();                               // stop the full-page reload
    const data = new FormData(e.currentTarget);       // read all named fields
    onSearch(String(data.get("city") ?? ""));
  }

  function handleKeyDown(e: KeyboardEvent<HTMLInputElement>) {
    if (e.key === "Escape") e.currentTarget.value = "";
  }

  function handleChange(e: ChangeEvent<HTMLInputElement>) {
    console.log("typing:", e.target.value);
  }

  return (
    <form onSubmit={handleSubmit}>
      <input name="city" onKeyDown={handleKeyDown} onChange={handleChange} />
      <button type="submit">Search</button>
    </form>
  );
}
```

React attaches one listener at the root and dispatches events through the component tree, so bubbling and `stopPropagation()` work as in Chapter 14 (section on bubbling and delegation). In React, `onChange` fires on **every key press**, like the native `input` event, not only when the field loses focus.

### Passing handlers down: the "lifting" pattern

A child cannot change its parent's data directly, but it can call a function the parent gave it. By convention, props that receive handlers start with `on` (`onSelect`), and the functions you write start with `handle` (`handleSelect`).

```tsx
function BloodGroupPicker({ value, onChange }: { value: string; onChange: (g: string) => void }) {
  return (
    <div role="radiogroup" aria-label="Blood group">
      {["A+", "B+", "O+", "AB+"].map((g) => (
        <button
          key={g}
          type="button"
          aria-pressed={value === g}
          onClick={() => onChange(g)}          // tell the parent; do not change anything here
        >
          {g}
        </button>
      ))}
    </div>
  );
}
```

> **In one line:** Pass functions (not function calls) to `on...` props, and let children report events upward by calling handlers their parents provide.

## 16.7 State with `useState`

### Why normal variables do not work

```tsx
export function BrokenCounter() {
  let count = 0;                              // recreated as 0 on every render
  return <button onClick={() => { count += 1; }}>Units: {count}</button>;
}
```

Clicking changes the local variable, but two things are missing: React does not know it should re-render, and even if it did, the next call to `BrokenCounter` would start again from `0`. A component needs memory that survives between renders and that tells React when it changes. That is **state**.

### `useState`

```tsx
import { useState } from "react";

export function UnitsCounter() {
  // [current value, setter] = useState(initial value)
  const [units, setUnits] = useState(1);

  return (
    <div>
      <button type="button" onClick={() => setUnits(units - 1)} disabled={units <= 1}>−</button>
      <span aria-live="polite">{units} unit(s)</span>
      <button type="button" onClick={() => setUnits(units + 1)}>+</button>
    </div>
  );
}
```

1. On the first render, `useState(1)` returns `[1, setUnits]`.
2. Clicking `+` calls `setUnits(2)`. React stores `2` and **schedules** a re-render.
3. React calls `UnitsCounter` again. This time `useState` returns `[2, setUnits]`.
4. The new JSX shows `2`, and React updates only that text node in the DOM.

A function whose name starts with `use` is a **hook**. Hooks let function components "hook into" React features such as state.

> **The problem it solved:** Before 2019, only **class components** could hold state, using `this.state` and `this.setState`, with logic split across lifecycle methods such as `componentDidMount` and `componentDidUpdate`. Sharing stateful logic between components required awkward patterns (higher-order components, render props). **Hooks**, released in React 16.8 in February 2019, gave function components state and side effects, and let you extract logic into your own reusable hooks. Today almost all new React code is function components with hooks. You will still meet class components in old code and in error boundaries (section 16.20).

### Rules of hooks

1. Call hooks only at the **top level** of a component or custom hook: never inside `if`, loops, nested functions or after an early `return`.
2. Call hooks only from **React function components** or **custom hooks**, not from plain functions.

React identifies each `useState` by its **call order**. If a hook is skipped in one render, every hook after it receives the wrong state. The `eslint-plugin-react-hooks` lint rules (included in Vite and Next.js templates) catch these mistakes. The `use` API in React 19 (section 16.18) is the one exception that may be called conditionally.

### State is a snapshot

Inside one render, a state variable never changes. The setter does not change the variable you already have; it asks React for a **new render** with a new value.

```tsx
function SnapshotDemo() {
  const [count, setCount] = useState(0);

  function addThree() {
    setCount(count + 1);   // count is 0 in this render → schedule 1
    setCount(count + 1);   // count is STILL 0 → schedule 1
    setCount(count + 1);   // still 0 → schedule 1
    console.log(count);    // logs 0, not 3
  }
  return <button onClick={addThree}>{count}</button>;  // shows 1 after the click
}
```

When the next value depends on the previous one, pass an **updater function**. React calls it with the latest pending value:

```tsx
function addThree() {
  setCount((c) => c + 1);  // 0 → 1
  setCount((c) => c + 1);  // 1 → 2
  setCount((c) => c + 1);  // 2 → 3
}
```

> **Difference:** **`setX(value)` vs `setX(prev => next)`.** Passing a value says "replace the state with this". Passing a function says "compute the next state from whatever the latest state is". Use the updater form whenever the new value depends on the old one, especially inside timers, socket listeners and async code, where the variable you captured may be stale.

### Batching

React **batches** state updates: several `setX` calls in the same event (or in the same promise callback, timeout or socket handler, since React 18) produce **one** re-render, not one per call. This is why three setters above caused one render.

### Updating objects and arrays immutably

React compares old and new state with `Object.is`. If you **mutate** an object and pass the same object back, React sees "same reference" and may skip the render. Always create a **new** object or array (Chapter 14, immutability patterns).

```tsx
interface Filters { bloodGroup: string; city: string; radiusKm: number }

function FiltersDemo() {
  const [filters, setFilters] = useState<Filters>({ bloodGroup: "", city: "", radiusKm: 10 });
  const [ids, setIds] = useState<string[]>([]);

  // ❌ Mutation: same object, React may not re-render
  // filters.city = "Lahore"; setFilters(filters);

  // ✅ Copy with spread, then change one field
  const setCity = (city: string) => setFilters((f) => ({ ...f, city }));

  // ✅ Arrays: add, remove, update without mutating
  const add = (id: string) => setIds((xs) => [...xs, id]);
  const remove = (id: string) => setIds((xs) => xs.filter((x) => x !== id));
  const rename = (old: string, next: string) => setIds((xs) => xs.map((x) => (x === old ? next : x)));

  return (
    <div>
      <button type="button" onClick={() => setCity("Lahore")}>Lahore</button>
      <button type="button" onClick={() => add("d1")}>Save d1</button>
      <button type="button" onClick={() => remove("d1")}>Unsave d1</button>
      <button type="button" onClick={() => rename("d1", "d9")}>Rename</button>
      <pre>{JSON.stringify({ filters, ids })}</pre>
    </div>
  );
}
```

| Goal | Avoid (mutates) | Use (new array) |
|---|---|---|
| Add | `push`, `unshift` | `[...xs, x]`, `[x, ...xs]` |
| Remove | `splice`, `pop` | `filter` |
| Replace | `xs[i] = y` | `map` |
| Sort | `sort()` on state | `toSorted()` or `[...xs].sort()` |
| Reverse | `reverse()` on state | `toReversed()` |

### Lifting state up

When two components need the same data, move the state to their **closest common parent** and pass it down as props. This is called **lifting state up**, and it keeps a **single source of truth**.

```tsx
export function DonorPage() {
  const [bloodGroup, setBloodGroup] = useState("O+");   // owned by the parent
  return (
    <>
      <BloodGroupPicker value={bloodGroup} onChange={setBloodGroup} />
      <p>Showing donors for {bloodGroup}</p>              {/* both siblings stay in sync */}
    </>
  );
}
```

### Derived values: do not store what you can calculate

```tsx
function Summary({ donors }: { donors: { available: boolean }[] }) {
  // ❌ Extra state that must be kept in sync manually
  // const [availableCount, setAvailableCount] = useState(0);

  // ✅ Derive it during render; it is always correct
  const availableCount = donors.filter((d) => d.available).length;
  return <p>{availableCount} of {donors.length} donors available</p>;
}
```

> **Key idea:** Keep state **minimal**. Store only what cannot be computed from props or other state. Everything else is a **derived value** calculated during render. Duplicated state is the most common source of "the screen disagrees with itself" bugs, which is exactly the problem React was invented to remove.

> **Real-world example:** In the portfolio's `ContactForm.tsx`, the form stores only the raw inputs (`name`, `email`, `needs`, `budget`, `message`) in state. The WhatsApp message (`brief`) and the link (`href`) are **derived** from them on every render with `buildBrief` and `buildWhatsAppUrl`. There is no "update the link" code anywhere, and the link can never be out of date.

> **In one line:** `useState` gives a component memory that survives re-renders; treat each value as a read-only snapshot, replace objects instead of mutating them, and store only what you cannot derive.

> **Looking ahead:** Several other frameworks, including Solid, Preact, Vue and Angular, have moved to **signals**: values that know exactly which parts of the page read them, so only those parts update. In 2024 a proposal to add signals to JavaScript itself was brought to TC39, though it is at an early stage. React has so far kept its own model, where a state change re-renders a component and the React Compiler removes the wasted work. Expect the two models to keep borrowing ideas from each other, and expect to meet signals if you work with Angular or Vue. What to learn now: the snapshot model and immutable updates in this section, because they explain how React behaves and make the differences with signals easy to see.

## 16.8 How rendering really works

Understanding this section is what separates developers who guess from developers who know why a component re-rendered.

### Three steps: trigger, render, commit

```text
1. TRIGGER   Something asks for an update:
             - the first mount: createRoot().render(<App />)
             - a state setter: setUnits(2)
             - a parent re-rendered and passed new props
                     │
                     ▼
2. RENDER    React CALLS your components to get new JSX.
             This is pure calculation. Nothing on screen changes yet.
             React compares the new element tree with the previous one
             (reconciliation) and works out the minimal list of changes.
                     │
                     ▼
3. COMMIT    React APPLIES those changes to the real DOM
             (insert, update text, set attributes, remove).
             Then it runs ref callbacks and effects.
                     │
                     ▼
             The browser paints the new pixels.
```

> **Analogy:** In the spreadsheet, "render" is the program recalculating every formula in memory. "Commit" is writing only the cells whose values actually changed back onto the visible grid. A recalculation that produces the same number does not repaint the cell.

> **Difference:** **render vs commit vs paint.** *Render* is React calling your component functions; it may happen many times and must have no side effects. *Commit* is React changing the DOM; it happens only when something differs. *Paint* is the browser drawing pixels (Chapter 12, reflow and repaint). A component can render without causing any DOM change at all.

### When does a component re-render?

A component re-renders when:

1. Its own **state** changes (a setter is called with a different value).
2. Its **parent re-renders**. By default, every child of a re-rendering component re-renders too, whether or not its props changed.
3. A **context** it reads changes (section 16.13).

Re-rendering is normally cheap: it is just calling functions and comparing objects. Only the commit step touches the slow DOM, and only for real differences. Do not optimise re-renders until you have measured a problem (section 16.21).

### The virtual DOM and reconciliation

The tree of React elements that your components return is often called the **virtual DOM**: a cheap, in-memory description of the UI. **Reconciliation** is the process of comparing the new tree with the previous one to decide what to change in the real DOM.

A perfect tree comparison would be very slow (on the order of n³ for n nodes). React uses two simple rules that make it linear:

1. **Different element type ⇒ replace the whole subtree.** If `<div>` becomes `<section>`, or `<DonorCard>` becomes `<PharmacyCard>`, React destroys the old subtree (and all its state) and builds a new one.
2. **Same type ⇒ keep the node and update its props.** Children in a list are matched by **key** (section 16.5).

```tsx
function Profile({ editing }: { editing: boolean }) {
  // Two DIFFERENT component types at the same position:
  // switching `editing` destroys one and mounts the other, losing its state.
  return editing ? <EditForm /> : <ProfileView />;
}
function EditForm() { return <input defaultValue="Ayesha" />; }
function ProfileView() { return <p>Ayesha</p>; }
```

### State belongs to a position in the tree

React stores state **by position in the tree**, not inside your function. The same component rendered at the same place keeps its state; move it, change its type, or change its `key`, and the state is reset.

This gives you a useful trick: **changing the `key` resets a component**.

```tsx
// When the selected donor changes, throw away the old form's state completely
<MessageForm key={selectedDonorId} donorId={selectedDonorId} />
```

### React Fiber and concurrent rendering

> **The problem it solved:** Until React 15, rendering was one uninterruptible recursive pass. A big update (filtering 5,000 rows) blocked the main thread, so typing and animations froze until it finished. React 16 (2017) shipped a rewritten core called **Fiber**. Fiber splits rendering into small units of work, one **fiber** per component instance, which React can pause, resume, reprioritise or throw away. React 18 (2022) built **concurrent rendering** on top of it: urgent updates (typing) can interrupt less urgent ones (re-filtering a big list).

You use concurrent features through a few APIs:

```tsx
import { useDeferredValue, useState, useTransition } from "react";

function MedicineSearch({ allMedicines }: { allMedicines: string[] }) {
  const [query, setQuery] = useState("");
  const deferredQuery = useDeferredValue(query);   // lags behind while React is busy
  const [isPending, startTransition] = useTransition();
  const [tab, setTab] = useState<"all" | "otc">("all");

  // Typing updates `query` urgently; the expensive filter uses the deferred copy
  const results = allMedicines.filter((m) => m.toLowerCase().includes(deferredQuery.toLowerCase()));

  return (
    <>
      <input value={query} onChange={(e) => setQuery(e.target.value)} aria-label="Search" />
      <button type="button" onClick={() => startTransition(() => setTab("otc"))}>
        Over the counter {isPending && "…"}
      </button>
      <p>{tab}: {results.length} results</p>
    </>
  );
}
```

- `startTransition(fn)` marks the updates inside `fn` as **non-urgent**. React keeps the current UI responsive and shows the new UI when it is ready. `isPending` tells you a transition is in progress.
- `useDeferredValue(value)` gives you a copy of a value that may "lag behind" during heavy renders, so the input stays responsive.

### StrictMode double rendering

In development, `<StrictMode>` calls your component functions **twice** and runs every effect's **setup, cleanup, setup** once on mount. If your component is pure and your effects clean up properly, you will not notice anything. If you see a duplicate network request or a counter that increases by two, StrictMode has found a real bug: an impure render or a missing cleanup. Production builds do not double-render.

> **In one line:** A state change triggers a render (React calls your functions and diffs the result), then a commit (React applies only the differences to the DOM); Fiber lets React split and prioritise that work.

> **From the past:** In 2018 **Rich Harris**, the creator of the Svelte framework, published a widely shared blog post titled "Virtual DOM is pure overhead". He argued that the virtual DOM was never fast in itself: it is extra work React does so that you can write simple code, and a compiler can find the needed DOM changes ahead of time instead. The post did not stop people using React, but it changed how many developers talked about performance. Svelte and Solid took the compiler path, and React later added its own compiler for memoisation. The lesson for you: the virtual DOM is a trade-off that buys simpler code at some runtime cost, not a magic speed trick, so explain it that way in interviews.

## 16.9 `useEffect` correctly

### What an effect is for

Rendering must be pure. But real apps must also talk to things **outside React**: open a Socket.IO connection, subscribe to `window` resize events, start a timer, control a map widget, or sync with `localStorage`. These are **side effects**. `useEffect` lets you run code **after** React commits a render, to **synchronise** your component with an external system.

```tsx
import { useEffect, useState } from "react";
import { io } from "socket.io-client";

export function LiveDeviceStatus({ deviceId }: { deviceId: string }) {
  const [status, setStatus] = useState<"online" | "offline" | "unknown">("unknown");

  useEffect(() => {
    // SETUP: runs after the component appears, and again whenever deviceId changes
    const socket = io(import.meta.env.VITE_WS_URL, { auth: { token: "…" } });
    socket.emit("device:watch", { deviceId });
    socket.on("device:status", (s: "online" | "offline") => setStatus(s));

    // CLEANUP: runs before the next setup, and when the component disappears
    return () => {
      socket.disconnect();
    };
  }, [deviceId]); // DEPENDENCIES: re-synchronise when these values change

  return <p>Device {deviceId} is {status}</p>;
}
```

```text
mount (deviceId = "NX-1")      → setup("NX-1")
deviceId changes to "NX-2"     → cleanup("NX-1") → setup("NX-2")
component removed              → cleanup("NX-2")
```

> **Analogy:** An effect is like a **subscription** to a newspaper. Setup subscribes; cleanup cancels. When you move house (a dependency changes), you cancel the old subscription and start a new one at the new address. Forgetting to cancel means you keep paying for papers delivered to an empty house: a **memory leak**.

### The dependency array

| You write | The effect runs |
|---|---|
| `useEffect(fn)` | After **every** render (rarely what you want) |
| `useEffect(fn, [])` | Once after mount (and its cleanup on unmount) |
| `useEffect(fn, [a, b])` | After mount, and after any render where `a` or `b` changed |

The rule: **every reactive value the effect reads must be in the dependency array**. Reactive values are props, state, and anything calculated from them inside the component. The `react-hooks/exhaustive-deps` lint rule checks this for you. Do not silence it; if the linter asks for a dependency you do not want, the effect's design is wrong.

> **Common mistake:** An effect that sets state that is also one of its own dependencies, such as `useEffect(() => setItems([...items, x]), [items])`. Each run changes `items`, which runs the effect again: an infinite loop. Use the updater form `setItems(xs => [...xs, x])` and remove `items` from the dependencies, or move the logic into an event handler.

### Fetching in an effect safely

If you fetch in an effect, you must handle **race conditions**: the user types "Lah", then "Lahore", and the slower "Lah" response arrives last and overwrites the correct results. Cancel stale requests in the cleanup.

```tsx
import { useEffect, useState } from "react";

interface Pharmacy { id: string; name: string }

export function PharmacyResults({ city }: { city: string }) {
  const [data, setData] = useState<Pharmacy[]>([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const controller = new AbortController();         // can cancel the request

    fetch(`/api/pharmacies?city=${encodeURIComponent(city)}`, { signal: controller.signal })
      .then((r) => {
        if (!r.ok) throw new Error(`HTTP ${r.status}`);
        return r.json() as Promise<Pharmacy[]>;
      })
      .then(setData)
      .catch((e: unknown) => {
        if (e instanceof DOMException && e.name === "AbortError") return; // expected
        setError(e instanceof Error ? e.message : "Unknown error");
      });

    return () => controller.abort();                  // abort the stale request
  }, [city]);

  if (error) return <p role="alert">{error}</p>;
  return <ul>{data.map((p) => <li key={p.id}>{p.name}</li>)}</ul>;
}
```

This works, but you still lack caching, retries, loading states shared between components, and refetching when the window regains focus. In real apps, use a data-fetching library such as TanStack Query (section 16.16) or let a framework fetch on the server (Chapter 17).

### You might not need an effect

Effects are an **escape hatch** for leaving React. Many effects in real code are unnecessary and cause extra renders and bugs.

| Situation | Wrong: with an effect | Right |
|---|---|---|
| Value computed from props/state | `useEffect(() => setFull(first + " " + last), [first, last])` | `const full = first + " " + last;` during render |
| Expensive calculation | Effect that stores a filtered list in state | `useMemo` (section 16.11) |
| Respond to a user action | Effect that watches a `submitted` flag | Do the work in the **event handler** |
| Reset state when a prop changes | Effect that calls `setX("")` when `id` changes | Pass `key={id}` to the component |
| Notify the parent of a change | Effect that calls `onChange(value)` | Call `onChange` in the same handler that sets state |
| Fetch data | Hand-written effect | TanStack Query, or server fetching in Next.js |

```tsx
// ❌ An effect that only reacts to a user action
function BadRequestForm() {
  const [submitted, setSubmitted] = useState(false);
  useEffect(() => {
    if (submitted) fetch("/api/requests", { method: "POST" });
  }, [submitted]);
  return <button onClick={() => setSubmitted(true)}>Request blood</button>;
}

// ✅ The action belongs in the handler: it happens BECAUSE the user clicked
function GoodRequestForm() {
  async function handleClick() {
    await fetch("/api/requests", { method: "POST" });
  }
  return <button onClick={handleClick}>Request blood</button>;
}
```

> **Key idea:** Ask "**why** does this code run?" If it runs because the component is **on screen** (keep a socket open while visible), it is an effect. If it runs because the user **did something** (clicked, submitted), it belongs in an event handler. If it can be **calculated**, calculate it during render.

### `useEffectEvent`: reading the latest value without re-running

Sometimes an effect needs to read a value without re-running when that value changes. In NOX, you reconnect only when `deviceId` changes, but when an alert arrives you want to play a sound only if the **current** `muted` setting is false. React 19.2 added `useEffectEvent` for this:

```tsx
import { useEffect, useEffectEvent } from "react";
import { io } from "socket.io-client";

export function AlertListener({ deviceId, muted }: { deviceId: string; muted: boolean }) {
  // An "effect event": always sees the latest props, but is not a dependency
  const onAlert = useEffectEvent((message: string) => {
    if (!muted) new Audio("/alert.mp3").play();
    console.log(message);
  });

  useEffect(() => {
    const socket = io(import.meta.env.VITE_WS_URL);
    socket.on(`device:${deviceId}:alert`, onAlert);
    return () => { socket.disconnect(); };
  }, [deviceId]); // muted is NOT here: toggling it does not reconnect

  return null;
}
```

Call effect events only from inside effects, never during render or pass them to other components.

### `useLayoutEffect`

`useLayoutEffect` has the same shape as `useEffect`, but runs **synchronously after the DOM is updated and before the browser paints**. Use it only when you must measure layout and adjust before the user sees anything (for example, positioning a tooltip). It blocks painting, so prefer `useEffect`. The portfolio's `Reveal.tsx` uses `useLayoutEffect` to hide below-the-fold elements before the first paint, so they do not flash and then disappear.

> **Difference:** **`useEffect` vs `useLayoutEffect`.** `useEffect` runs after the browser has painted, so it never delays what the user sees; it is right for almost everything (subscriptions, timers, logging). `useLayoutEffect` runs after the DOM update but **before** paint, so changes it makes are invisible to the user; use it only to measure or adjust layout, because it slows painting.

> **In one line:** Use `useEffect` only to synchronise with systems outside React, always clean up, list every dependency, and move everything else into render calculations or event handlers.

> **From the past:** When React 18 came out in 2022, StrictMode began to mount every component, unmount it and mount it again in development. Many developers upgraded and suddenly saw every API request fire twice and analytics events logged twice, and forums filled with questions about it. Some teams simply removed `<StrictMode>` to make it stop. The React team explained that the double run was on purpose: it exposes effects that do not clean up, which would also break when a component is shown, hidden and shown again. The lesson for you: if an effect breaks when it runs twice, fix the effect with a cleanup or move the work into an event handler, and keep StrictMode on.

## 16.10 `useRef`: values and elements that do not render

`useRef` returns a plain object `{ current: ... }` that **persists across renders**. Changing `ref.current` does **not** trigger a re-render.

It has two jobs.

### 1. Holding a DOM element

```tsx
import { useRef } from "react";

export function SearchBox() {
  const inputRef = useRef<HTMLInputElement>(null);   // null until React attaches it

  return (
    <>
      <input ref={inputRef} placeholder="Search medicines" />
      <button type="button" onClick={() => inputRef.current?.focus()}>Focus</button>
    </>
  );
}
```

After commit, React sets `inputRef.current` to the real `<input>` DOM node. Use DOM refs for focus, scrolling, measuring size, playing media, and handing a node to a non-React library (a chart, Google Maps, a canvas). The portfolio's `ContactForm.tsx` keeps refs to the name and message fields so that, when validation fails, it can call `missing.focus()`.

### 2. Remembering a value without re-rendering

```tsx
import { useEffect, useRef, useState } from "react";

export function Stopwatch() {
  const [ms, setMs] = useState(0);
  const timerId = useRef<ReturnType<typeof setInterval> | null>(null); // not shown on screen

  function start() {
    if (timerId.current) return;
    timerId.current = setInterval(() => setMs((t) => t + 100), 100);
  }
  function stop() {
    if (timerId.current) clearInterval(timerId.current);
    timerId.current = null;
  }
  useEffect(() => stop, []); // clear the timer if the component unmounts

  return (
    <p>
      {(ms / 1000).toFixed(1)} s <button onClick={start}>Start</button> <button onClick={stop}>Stop</button>
    </p>
  );
}
```

> **Difference:** **`useState` vs `useRef`.** Changing state **re-renders** the component and the new value appears on screen. Changing a ref does **not** re-render; it is a private box for values the UI does not display, such as timer IDs, the previous value, or a DOM node. If the value appears in JSX, it must be state. Also, do not read or write `ref.current` during render (except to initialise it), because render must stay pure.

### Refs to your own components (React 19)

In React 19, `ref` is a normal prop for function components. You no longer need `forwardRef`:

```tsx
import type { Ref } from "react";

// React 19: accept ref like any other prop and pass it to a DOM element
export function TextInput({ label, ref }: { label: string; ref?: Ref<HTMLInputElement> }) {
  return (
    <label>
      {label}
      <input ref={ref} />
    </label>
  );
}
```

```tsx
// React 18 and older needed this wrapper; you will still see it in libraries
import { forwardRef } from "react";
export const OldTextInput = forwardRef<HTMLInputElement, { label: string }>(
  function OldTextInput({ label }, ref) {
    return <label>{label}<input ref={ref} /></label>;
  },
);
```

React 19 also lets a **ref callback return a cleanup function**, like an effect:

```tsx
<div
  ref={(node) => {
    if (!node) return;
    const observer = new ResizeObserver(() => console.log(node.offsetWidth));
    observer.observe(node);
    return () => observer.disconnect();   // React 19: called when the node is removed
  }}
/>
```

> **In one line:** `useRef` gives you a persistent box whose changes do not re-render, used for DOM nodes and for values the screen does not show; in React 19, `ref` is just a prop.

## 16.11 `useMemo`, `useCallback` and `memo`

Every render creates **new** objects, arrays and functions. Usually that is fine. Three tools let you reuse work between renders when it matters.

### `useMemo`: cache a calculated value

```tsx
import { useMemo } from "react";

interface Stock { id: string; medicine: string; pharmacy: string; qty: number }

export function StockTable({ rows, query }: { rows: Stock[]; query: string }) {
  // Recalculate only when rows or query change, not on every render
  const visible = useMemo(() => {
    const q = query.toLowerCase();
    return rows
      .filter((r) => r.medicine.toLowerCase().includes(q))
      .toSorted((a, b) => b.qty - a.qty);
  }, [rows, query]);

  return <p>{visible.length} matching rows</p>;
}
```

### `memo`: skip re-rendering a child when its props are the same

```tsx
import { memo } from "react";

// Re-renders only if `donor` or `onContact` is a DIFFERENT reference than last time
export const DonorRow = memo(function DonorRow({
  donor,
  onContact,
}: {
  donor: { id: string; name: string };
  onContact: (id: string) => void;
}) {
  return <li>{donor.name} <button onClick={() => onContact(donor.id)}>Contact</button></li>;
});
```

`memo` compares each prop with `Object.is`. Strings and numbers compare by value. Objects, arrays and functions compare by **reference**, and a new function is created on every parent render. So a memoised child that receives an inline arrow function re-renders anyway.

### `useCallback`: keep the same function between renders

```tsx
import { useCallback, useState } from "react";

export function DonorListPage({ donors }: { donors: { id: string; name: string }[] }) {
  const [contacted, setContacted] = useState<string[]>([]);

  // Same function identity on every render, so memo(DonorRow) can skip work
  const handleContact = useCallback((id: string) => {
    setContacted((xs) => [...xs, id]);
  }, []);

  return (
    <ul>
      {donors.map((d) => <DonorRow key={d.id} donor={d} onContact={handleContact} />)}
      <li>Contacted: {contacted.length}</li>
    </ul>
  );
}
```

`useCallback(fn, deps)` is the same as `useMemo(() => fn, deps)`.

> **Difference:** **`useMemo` vs `useCallback` vs `memo`.** `useMemo` caches the **result** of a calculation. `useCallback` caches a **function** itself. `memo` wraps a **component** so it skips re-rendering when props are unchanged. `useMemo` and `useCallback` are mostly useful as helpers for `memo` and for effect dependencies; on their own, they save little.

> **Common mistake:** Wrapping every value in `useMemo` and every function in `useCallback` "for performance". Memoisation costs memory and comparison work on every render and makes code harder to read. Use it when you have **measured** a slow render (section 16.21), when an expensive calculation runs on every key press, or when a stable reference is needed for a memoised child or an effect dependency.

### The React Compiler

The **React Compiler** (version 1.0 released in 2025) is a build-time tool that analyses your components and inserts the equivalent of `useMemo`, `useCallback` and `memo` automatically, wherever it is safe. Your code must follow the rules of React (pure renders, no mutation of props or state) for it to work.

```bash
npm install -D babel-plugin-react-compiler@latest
```

In Next.js 16 you enable it with `reactCompiler: true` in `next.config.ts` (Chapter 17). In Vite you add the Babel plugin to `@vitejs/plugin-react`'s options; check the React Compiler installation docs for your exact Vite plugin version. With the compiler on, most manual memoisation becomes unnecessary in new code.

> **In one line:** `useMemo` caches values, `useCallback` caches functions, and `memo` skips re-rendering a component with unchanged props; use them after measuring, or let the React Compiler add them for you.

> **Looking ahead:** The React Compiler is now released and supported by tools such as Vite and Next.js, and the React team uses it in production at Meta. Expect new projects to turn it on by default, and expect hand-written `useMemo`, `useCallback` and `memo` to become rare in new code. You will still meet them for years in existing codebases and in cases the compiler cannot handle. The compiler only works on components that follow the rules of React, such as pure rendering and no mutation of props or state. What to learn now: those rules, and the lint warnings that report breaking them, because they decide whether the compiler can optimise your code.

## 16.12 `useReducer`: state with rules

When a piece of state has several related fields and many ways to change, scattered `setX` calls become hard to follow. `useReducer` puts all the update logic in one pure function called a **reducer**.

```text
                 dispatch({ type: "submit_started" })
 event handler  ───────────────────────────────────────►  reducer(state, action)
                                                                │
 component  ◄──────────── new state ────────────────────────────┘
 re-renders
```

```typescript
// requestReducer.ts: a BloodBridge blood request form
export type RequestStatus = "draft" | "submitting" | "open" | "error";

export interface RequestState {
  status: RequestStatus;
  units: number;
  error: string | null;
}

// A discriminated union (Chapter 15): every possible action, fully typed
export type RequestAction =
  | { type: "units_changed"; units: number }
  | { type: "submit_started" }
  | { type: "submit_succeeded" }
  | { type: "submit_failed"; message: string };

export const initialRequest: RequestState = { status: "draft", units: 1, error: null };

export function requestReducer(state: RequestState, action: RequestAction): RequestState {
  switch (action.type) {
    case "units_changed":
      return { ...state, units: Math.min(Math.max(action.units, 1), 10) }; // clamp 1..10
    case "submit_started":
      return { ...state, status: "submitting", error: null };
    case "submit_succeeded":
      return { ...state, status: "open" };
    case "submit_failed":
      return { ...state, status: "error", error: action.message };
    default: {
      const unreachable: never = action; // compile error if a case is missing
      return unreachable;
    }
  }
}
```

```tsx
import { useReducer } from "react";
import { initialRequest, requestReducer } from "./requestReducer";

export function BloodRequestForm() {
  const [state, dispatch] = useReducer(requestReducer, initialRequest);

  async function submit() {
    dispatch({ type: "submit_started" });
    try {
      const res = await fetch("/api/requests", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ units: state.units }),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      dispatch({ type: "submit_succeeded" });
    } catch (e) {
      dispatch({ type: "submit_failed", message: e instanceof Error ? e.message : "Failed" });
    }
  }

  return (
    <div>
      <input
        type="number"
        value={state.units}
        onChange={(e) => dispatch({ type: "units_changed", units: Number(e.target.value) })}
        aria-label="Units"
      />
      <button type="button" onClick={submit} disabled={state.status === "submitting"}>Send</button>
      {state.error && <p role="alert">{state.error}</p>}
      {state.status === "open" && <p role="status">Request is live</p>}
    </div>
  );
}
```

Because the reducer is a plain function, you can test it without rendering anything:

```typescript
import { expect, it } from "vitest";
import { initialRequest, requestReducer } from "./requestReducer";

it("clamps units and records errors", () => {
  let s = requestReducer(initialRequest, { type: "units_changed", units: 50 });
  expect(s.units).toBe(10);
  s = requestReducer(s, { type: "submit_failed", message: "Network" });
  expect(s).toEqual({ status: "error", units: 10, error: "Network" });
});
```

> **Difference:** **`useState` vs `useReducer`.** `useState` is simplest for independent values (a toggle, a text field). `useReducer` is better when several values change together, when the next state depends on rules ("units must stay between 1 and 10"), or when you want to test the update logic alone. A reducer also documents every possible change in one place, which is the same idea as Redux (section 16.17) and Bloc in Flutter (Chapter 20).

> **In one line:** `useReducer` moves state-change logic into one pure, testable function that receives the current state and an action and returns the next state.

## 16.13 `useContext`: sharing values without prop drilling

Passing a prop through five layers of components that do not use it, just to reach a deep child, is called **prop drilling**. **Context** lets a parent make a value available to its whole subtree.

```tsx
// AuthContext.tsx
import { createContext, use, useMemo, useState, type ReactNode } from "react";

interface User { id: string; name: string; role: "donor" | "admin" }

interface AuthContextValue {
  user: User | null;
  login: (user: User) => void;
  logout: () => void;
}

// 1. Create the context. null = "no provider above me"
const AuthContext = createContext<AuthContextValue | null>(null);

// 2. A provider component that owns the state
export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);

  // Memoise so consumers re-render only when `user` really changes
  const value = useMemo<AuthContextValue>(
    () => ({ user, login: setUser, logout: () => setUser(null) }),
    [user],
  );

  // React 19: render the context itself as the provider (no .Provider needed)
  return <AuthContext value={value}>{children}</AuthContext>;
}

// 3. A custom hook that reads it safely
export function useAuth(): AuthContextValue {
  const ctx = use(AuthContext);           // or useContext(AuthContext)
  if (!ctx) throw new Error("useAuth must be used inside <AuthProvider>");
  return ctx;
}
```

```tsx
// main.tsx
createRoot(document.getElementById("root")!).render(
  <AuthProvider>
    <App />
  </AuthProvider>,
);

// Any component, at any depth
function NavbarUser() {
  const { user, logout } = useAuth();
  return user ? <button onClick={logout}>Log out {user.name}</button> : <a href="/login">Log in</a>;
}
```

In React 18 and older you write `<AuthContext.Provider value={value}>`. That still works in React 19, but `<AuthContext value={value}>` is the new, shorter form.

> **Common mistake:** Putting fast-changing values (mouse position, a live GPS coordinate updated every second, form input) into a context high in the tree. **Every** component that reads that context re-renders on every change. Context is ideal for values that change rarely: the logged-in user, theme, language, feature flags. For frequently changing shared state, use a store such as Zustand, which lets each component subscribe to only the slice it needs.

> **Difference:** **Context vs a state management library.** Context is a **delivery mechanism**: it passes a value down the tree but does not manage it, and all consumers re-render when it changes. A state library (Zustand, Redux Toolkit) **stores** state outside React, lets components subscribe to small selected parts, and adds tools such as devtools and persistence. Many apps use context for auth and theme, and a store or TanStack Query for everything else.

> **In one line:** Context lets a provider share a value with every component below it without passing props through each layer; keep it for values that change rarely.

## 16.14 Custom hooks

A **custom hook** is a function whose name starts with `use` and that calls other hooks. It lets you extract and reuse stateful logic. Each component that calls a custom hook gets its **own** independent state.

### `useDebouncedValue`

```typescript
// src/hooks/useDebouncedValue.ts
import { useEffect, useState } from "react";

/** Returns `value`, but only after it has stopped changing for `delayMs`. */
export function useDebouncedValue<T>(value: T, delayMs = 300): T {
  const [debounced, setDebounced] = useState(value);

  useEffect(() => {
    const id = setTimeout(() => setDebounced(value), delayMs);
    return () => clearTimeout(id); // cancel if value changes before the delay ends
  }, [value, delayMs]);

  return debounced;
}
```

```tsx
const [query, setQuery] = useState("");
const debouncedQuery = useDebouncedValue(query, 300); // search API only after typing pauses
```

### Subscribing to browser APIs with `useSyncExternalStore`

For values that live outside React and can change at any time (media queries, online status, a store), use `useSyncExternalStore`. It is safe with concurrent rendering and server rendering.

```typescript
// src/hooks/useMediaQuery.ts
import { useSyncExternalStore } from "react";

export function useMediaQuery(query: string): boolean {
  return useSyncExternalStore(
    (onChange) => {                                   // 1. how to subscribe
      const mq = window.matchMedia(query);
      mq.addEventListener("change", onChange);
      return () => mq.removeEventListener("change", onChange);
    },
    () => window.matchMedia(query).matches,          // 2. current value in the browser
    () => false,                                      // 3. value during server rendering
  );
}
```

> **Real-world example:** The portfolio's `hooks/useReducedMotion.ts` is exactly this pattern with the query `(prefers-reduced-motion: reduce)`. The hero particle engine reads it and renders a single static frame for users who asked their operating system for less motion. The third argument returns `false` on the server, so Next.js can pre-render the page without touching `window`.

### What makes a good custom hook

- Its name says **what** it gives you (`useOnlineStatus`, `useDonorSearch`), not **how** (`useEffectWithTimeout`).
- It hides one concern: a subscription, a fetch, a form helper.
- It returns plain values and functions, typed explicitly.
- It does not share state between callers by accident; to share, use context or a store.

> **Common mistake:** Expecting two components that call `useCart()` to see the same cart. Hooks share **logic**, not **state**. Each call has its own `useState`. To share one cart, put the state in a context provider or a Zustand store, and let the hook read from it.

> **In one line:** A custom hook is a `use...` function that packages stateful logic for reuse; every caller gets its own copy of the state.

## 16.15 Forms

### Controlled vs uncontrolled inputs

An input is **controlled** when React state holds its value and every key press goes through `onChange`. It is **uncontrolled** when the DOM holds the value and you read it only when you need it (on submit), with `FormData` or a ref.

```tsx
import { useState, type FormEvent } from "react";

// Controlled: React state is the single source of truth
export function ControlledCity() {
  const [city, setCity] = useState("");
  return (
    <>
      <input value={city} onChange={(e) => setCity(e.target.value.trimStart())} />
      <p>{city.length}/40 characters</p>   {/* you can react to every key press */}
    </>
  );
}

// Uncontrolled: the DOM keeps the value; read it on submit
export function UncontrolledCity({ onSearch }: { onSearch: (c: string) => void }) {
  function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const city = new FormData(e.currentTarget).get("city");
    onSearch(String(city ?? ""));
  }
  return (
    <form onSubmit={handleSubmit}>
      <input name="city" defaultValue="Lahore" />  {/* defaultValue, not value */}
      <button type="submit">Search</button>
    </form>
  );
}
```

> **Difference:** **controlled vs uncontrolled input.** A controlled input uses `value` + `onChange`; you can validate, format or disable buttons live, but the component re-renders on every key press. An uncontrolled input uses `defaultValue` (or nothing) and you read it on submit; it is simpler and faster for big forms. React Hook Form is mostly uncontrolled underneath, which is why it stays fast with many fields.

> **Common mistake:** Writing `value={x}` without `onChange` (the input becomes read-only and React warns), or switching an input between `value={undefined}` and a string ("changing an uncontrolled input to be controlled"). Initialise controlled values to `""`, never `undefined` or `null`.

### React Hook Form with Zod

For real forms (registration, checkout, a blood request), you want validation rules, error messages, a submitting state and type safety. The common professional pairing is **React Hook Form** for form state and **Zod** (Chapter 15) for the schema.

```bash
npm install react-hook-form zod @hookform/resolvers
```

```tsx
// RegisterDonorForm.tsx
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { z } from "zod";

const BLOOD = ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"] as const;

// One schema = validation rules + error messages + TypeScript types
export const donorSchema = z.object({
  name: z.string().trim().min(2, "Name is too short"),
  phone: z.string().regex(/^03\d{9}$/, "Use the format 03XXXXXXXXX"),
  bloodGroup: z.enum(BLOOD, { message: "Choose a blood group" }),
  age: z.coerce.number<string>().int().min(18, "You must be 18 or older").max(65),
});

type DonorFormInput = z.input<typeof donorSchema>;    // what the fields hold (strings)
export type DonorForm = z.output<typeof donorSchema>; // what you get after parsing

export function RegisterDonorForm({ onSubmit }: { onSubmit: (d: DonorForm) => Promise<void> }) {
  const {
    register,                          // connects an input to the form
    handleSubmit,                      // validates, then calls your function
    reset,
    formState: { errors, isSubmitting },
  } = useForm<DonorFormInput, unknown, DonorForm>({
    resolver: zodResolver(donorSchema),
    defaultValues: { name: "", phone: "", age: "" },
  });

  return (
    <form
      noValidate
      onSubmit={handleSubmit(async (data) => {
        await onSubmit(data);          // data is validated and typed: age is a number
        reset();
      })}
    >
      <label htmlFor="name">Name</label>
      <input id="name" {...register("name")} aria-invalid={!!errors.name} />
      {errors.name && <p role="alert">{errors.name.message}</p>}

      <label htmlFor="phone">Phone</label>
      <input id="phone" inputMode="tel" {...register("phone")} />
      {errors.phone && <p role="alert">{errors.phone.message}</p>}

      <label htmlFor="bloodGroup">Blood group</label>
      <select id="bloodGroup" {...register("bloodGroup")} defaultValue="">
        <option value="" disabled>Choose…</option>
        {BLOOD.map((g) => <option key={g}>{g}</option>)}
      </select>
      {errors.bloodGroup && <p role="alert">{errors.bloodGroup.message}</p>}

      <label htmlFor="age">Age</label>
      <input id="age" type="number" {...register("age")} />
      {errors.age && <p role="alert">{errors.age.message}</p>}

      <button type="submit" disabled={isSubmitting}>
        {isSubmitting ? "Saving…" : "Register"}
      </button>
    </form>
  );
}
```

How the pieces connect:

```text
<input {...register("age")}>   ── user types "25" (a string)
        │
handleSubmit ── zodResolver(donorSchema) ── z.coerce.number() → 25
        │                                     min(18) passes
        ▼
onSubmit({ name, phone, bloodGroup, age: 25 })
        │
        ▼
POST to the NestJS API (which validates AGAIN with its DTO)
```

`{...register("name")}` spreads `name`, `ref`, `onChange` and `onBlur` props onto the input. `z.input` and `z.output` differ because `z.coerce.number()` accepts a string from the field and outputs a number.

> **Warning:** Client-side validation is for **user experience only**. Anyone can bypass it with DevTools or `curl`. Your NestJS API must validate every request again with DTOs and `ValidationPipe` (Chapter 23). A nice trick is to share the same Zod schema between a Next.js frontend and a Node backend in a monorepo.

> **Tip:** Accessible forms need a `<label htmlFor>` for every input, `aria-invalid` on fields with errors, and errors in an element with `role="alert"` so screen readers announce them. Testing Library's `getByLabelText` (section 16.23) fails if labels are missing, which makes good tests and good accessibility the same work.

> **In one line:** Use controlled inputs for live behaviour, uncontrolled inputs for simplicity, and React Hook Form plus a Zod schema for real forms with typed validation.

## 16.16 Data fetching with TanStack Query

> **The problem it solved:** Fetching in `useEffect` (section 16.9) looks simple, but every screen needs the same extra work: loading and error states, cancelling stale requests, caching so that going back does not show a spinner again, deduplicating identical requests from two components, retrying on failure, refetching when the tab regains focus, and updating lists after a mutation. Teams rewrote this badly in every project. **React Query**, created by **Tanner Linsley** around 2019 and now called **TanStack Query**, handles all of it with one idea: data from the server is a **cache** identified by a **query key**.

> **Difference:** **server state vs client state.** *Client state* is owned by the browser: is the modal open, which tab is selected, what is typed in a field. *Server state* lives in your database and the browser only holds a **copy** that can become stale: the donor list, a pharmacy's stock. Server state needs caching, refetching and invalidation; client state does not. Use TanStack Query for server state and `useState`/Zustand for client state. Mixing them in one Redux store was the classic source of complexity.

### Setup

```bash
npm install @tanstack/react-query
npm install -D @tanstack/react-query-devtools   # optional browser devtools panel
```

```tsx
// main.tsx
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: { staleTime: 30_000, retry: 1 },   // sensible app-wide defaults
  },
});

createRoot(document.getElementById("root")!).render(
  <QueryClientProvider client={queryClient}>
    <App />
  </QueryClientProvider>,
);
```

### Reading data with `useQuery`

```typescript
// features/donors/api/donors.api.ts: plain functions that talk to NestJS
import type { Donor, DonorSearchParams } from "../types";

const API_URL = import.meta.env.VITE_API_URL ?? "http://localhost:3000";

export async function searchDonors(params: DonorSearchParams, signal?: AbortSignal): Promise<Donor[]> {
  const query = new URLSearchParams({ radiusKm: String(params.radiusKm) });
  if (params.bloodGroup) query.set("bloodGroup", params.bloodGroup);
  if (params.city.trim()) query.set("city", params.city.trim());

  const res = await fetch(`${API_URL}/donors?${query}`, { signal });
  if (!res.ok) throw new Error(`Donor search failed (${res.status})`);
  return (await res.json()) as Donor[];
}
```

```typescript
// features/donors/hooks/useDonorSearch.ts
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { searchDonors } from "../api/donors.api";
import type { DonorSearchParams } from "../types";

export function useDonorSearch(params: DonorSearchParams) {
  return useQuery({
    queryKey: ["donors", params],              // a different key = a different cache entry
    queryFn: ({ signal }) => searchDonors(params, signal), // signal cancels stale requests
    enabled: params.bloodGroup !== "",         // do not search until a group is chosen
    staleTime: 30_000,                         // treat results as fresh for 30 s
    placeholderData: keepPreviousData,         // keep old rows on screen while new ones load
  });
}
```

| Returned field | Meaning |
|---|---|
| `data` | The cached result (`undefined` until the first success) |
| `isPending` | No data yet (first load) |
| `isFetching` | A request is running (including background refetches) |
| `isError`, `error` | The last attempt failed |
| `refetch()` | Run the query again now |

> **Difference:** **`isPending` vs `isFetching`.** `isPending` is true only when there is **no data yet**, so you show a skeleton. `isFetching` is true whenever **any** request is in flight, including a background refresh while old data is still shown, so you show a small "updating" indicator instead of hiding the list.

> **Difference:** **`staleTime` vs `gcTime`.** `staleTime` is how long cached data counts as **fresh**; while fresh, TanStack Query will not refetch it. `gcTime` (garbage-collection time, 5 minutes by default) is how long **unused** data stays in memory after no component needs it. With `staleTime: 0` (the default), data is shown instantly from cache but refetched in the background.

### Changing data with `useMutation`

```typescript
import { useMutation, useQueryClient } from "@tanstack/react-query";

interface NewRequest { bloodGroup: string; units: number; hospital: string }

export function useCreateBloodRequest() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (body: NewRequest) => {
      const res = await fetch(`${import.meta.env.VITE_API_URL}/requests`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",                // send the auth cookie
        body: JSON.stringify(body),
      });
      if (!res.ok) throw new Error(`Could not create request (${res.status})`);
      return res.json();
    },
    onSuccess: () => {
      // Mark every query whose key starts with ["requests"] as stale → refetch
      queryClient.invalidateQueries({ queryKey: ["requests"] });
    },
  });
}

// In a component:
// const create = useCreateBloodRequest();
// <button onClick={() => create.mutate({ bloodGroup: "O-", units: 2, hospital: "Mayo" })}
//         disabled={create.isPending}>Request</button>
```

> **Real-world example:** In Pillpoint, a pharmacist updates the stock of Panadol. The mutation sends `PATCH /stock/:id` to NestJS, then invalidates `["stock"]`. Every open table that shows stock refetches automatically. Customers searching on another device get fresh data on their next search, or immediately if the server also pushes a Socket.IO event that calls `invalidateQueries` (Chapter 25).

> **Tip:** Keep query keys in one place (`const donorKeys = { all: ["donors"] as const, search: (p: DonorSearchParams) => ["donors", p] as const }`) so invalidation and reading always use the same keys. A typo in a key is a silent bug: the data is simply never refreshed.

> **In one line:** TanStack Query treats server data as a cache keyed by query keys, giving you loading states, caching, deduplication, retries and invalidation without hand-written effects.

## 16.17 State management options

There is no single "React state management" answer. Choose the smallest tool that fits each kind of state.

| Kind of state | Example | Best tool |
|---|---|---|
| Local UI state | Is this dropdown open? | `useState` |
| Complex local state | Multi-step form wizard | `useReducer` |
| Shared by a few nearby components | Selected donor in a list and detail panel | Lift state to the parent |
| Rarely changing app-wide value | Current user, theme, language | Context |
| Frequently changing global client state | Map filters, cart, player controls | **Zustand** or **Redux Toolkit** |
| Server data | Donors, stock, requests | **TanStack Query** (or the framework's server fetching) |
| URL state | Search query, page number, tab | The URL (`?q=`), via the router |
| Form state | Field values and errors | React Hook Form |

### Zustand: a small global store

```bash
npm install zustand
```

```typescript
// stores/filtersStore.ts
import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { BloodGroup } from "@/features/donors/types";

interface FiltersState {
  bloodGroup: BloodGroup | "";
  radiusKm: number;
  setBloodGroup: (g: BloodGroup | "") => void;
  setRadius: (km: number) => void;
  reset: () => void;
}

export const useFiltersStore = create<FiltersState>()(
  persist(                                  // middleware: saves to localStorage
    (set) => ({
      bloodGroup: "",
      radiusKm: 10,
      setBloodGroup: (bloodGroup) => set({ bloodGroup }),
      setRadius: (radiusKm) => set({ radiusKm }),
      reset: () => set({ bloodGroup: "", radiusKm: 10 }),
    }),
    { name: "bb-filters" },                 // the localStorage key
  ),
);
```

```tsx
function RadiusSlider() {
  // Subscribe to ONE field: this component re-renders only when radiusKm changes
  const radiusKm = useFiltersStore((s) => s.radiusKm);
  const setRadius = useFiltersStore((s) => s.setRadius);
  return <input type="range" min={1} max={50} value={radiusKm} onChange={(e) => setRadius(+e.target.value)} />;
}
```

No provider is needed. Outside React (in a socket handler), you can call `useFiltersStore.getState().reset()`.

### Redux Toolkit: structured, for large teams

> **The problem it solved:** As single-page apps grew around 2014–2015, data changed from everywhere and nobody could tell why the UI was in a given state. Facebook proposed the **Flux** pattern: data flows one way through actions. **Redux** (Dan Abramov and Andrew Clark, 2015) simplified Flux into one store, pure reducers and plain action objects, with time-travel debugging. Plain Redux needed a lot of boilerplate, so the Redux team released **Redux Toolkit** (RTK), now the official way to write Redux.

```bash
npm install @reduxjs/toolkit react-redux
```

```typescript
// store/savedDonorsSlice.ts
import { configureStore, createSlice, type PayloadAction } from "@reduxjs/toolkit";

interface SavedState { ids: string[] }

const savedDonors = createSlice({
  name: "savedDonors",
  initialState: { ids: [] } as SavedState,
  reducers: {
    // Immer lets you write "mutating" code here; it produces a new immutable state
    saved(state, action: PayloadAction<string>) {
      if (!state.ids.includes(action.payload)) state.ids.push(action.payload);
    },
    removed(state, action: PayloadAction<string>) {
      state.ids = state.ids.filter((id) => id !== action.payload);
    },
  },
});

export const { saved, removed } = savedDonors.actions;
export const store = configureStore({ reducer: { savedDonors: savedDonors.reducer } });
export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;
```

```tsx
import { Provider, useDispatch, useSelector } from "react-redux";
// <Provider store={store}><App /></Provider>

function SaveButton({ id }: { id: string }) {
  const isSaved = useSelector((s: RootState) => s.savedDonors.ids.includes(id));
  const dispatch = useDispatch<AppDispatch>();
  return <button onClick={() => dispatch(isSaved ? removed(id) : saved(id))}>{isSaved ? "Saved" : "Save"}</button>;
}
```

> **Difference:** **Zustand vs Redux Toolkit.** Both keep global state outside React and let components subscribe to slices. Zustand is tiny, needs no provider and has almost no rules, which suits small and medium apps. Redux Toolkit is more structured (slices, actions, middleware), has excellent devtools, and includes RTK Query for data fetching, which suits large teams that want strict conventions. For a solo developer on Pillpoint or BloodBridge, Zustand plus TanStack Query is usually enough.

> **Tip:** Before adding any global store, ask whether the state is really **server state** (use TanStack Query) or **URL state** (use the router). Search filters that live in `?bloodGroup=O%2B&radius=10` can be shared by link, survive refresh and work with the back button, which no store gives you for free.

> **In one line:** Use local state first, context for rare app-wide values, TanStack Query for server data, the URL for shareable state, and Zustand or Redux Toolkit only for genuinely global client state.

> **Looking ahead:** A few years ago many React apps put almost everything, including server data, into one global Redux store. Today server data is usually handled by TanStack Query or by Server Components, and much of what is left fits in local state or the URL. Expect global stores to keep shrinking to genuinely client-only data such as UI preferences, drafts and offline queues. Expect small stores like Zustand to stay popular for that remaining state, with Redux Toolkit mainly in large existing apps. What to learn now: how to sort each piece of state into server data, URL state, local state or global client state, because that decision matters more than which library you choose.

## 16.18 React 19 features

React 19 became stable in December 2024. Releases 19.1, 19.2 (October 2025) and 19.3 (September 2026) added more. These are the features you will use most.

### Actions and `useTransition` with async functions

In React 19, a **transition** can be an `async` function. React calls a function used this way an **Action**. While it runs, `isPending` is `true`, and errors can be caught by an error boundary.

```tsx
import { useState, useTransition } from "react";

export function LockDeviceButton({ deviceId }: { deviceId: string }) {
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  function handleClick() {
    startTransition(async () => {             // an Action
      const res = await fetch(`/api/devices/${deviceId}/lock`, { method: "POST" });
      if (!res.ok) setError("Could not lock the device");
    });
  }

  return (
    <>
      <button onClick={handleClick} disabled={isPending}>{isPending ? "Locking…" : "Lock"}</button>
      {error && <p role="alert">{error}</p>}
    </>
  );
}
```

### `<form action>`, `useActionState` and `useFormStatus`

You can pass a **function** to a form's `action` prop. React calls it with the form's `FormData` when the form is submitted, handles the pending state, and resets uncontrolled fields after success. `useActionState` wraps an action and keeps its last result as state.

```tsx
import { useActionState } from "react";
import { useFormStatus } from "react-dom";

type SubscribeState = { ok: boolean; message: string };

// Receives the PREVIOUS state and the FormData; returns the NEXT state
async function subscribe(_prev: SubscribeState, formData: FormData): Promise<SubscribeState> {
  const email = String(formData.get("email") ?? "");
  await new Promise((r) => setTimeout(r, 300));    // pretend to call the API
  if (!email.includes("@")) return { ok: false, message: "Enter a valid email" };
  return { ok: true, message: `Subscribed ${email}` };
}

function SubmitButton() {
  const { pending } = useFormStatus();            // status of the nearest parent <form>
  return <button type="submit" disabled={pending}>{pending ? "Sending…" : "Subscribe"}</button>;
}

export function NewsletterForm() {
  // [last result, action to pass to <form>, is it running?]
  const [state, formAction, isPending] = useActionState(subscribe, { ok: false, message: "" });

  return (
    <form action={formAction}>
      <label htmlFor="email">Email</label>
      <input id="email" name="email" />
      <SubmitButton />
      {state.message && <p role={state.ok ? "status" : "alert"}>{state.message}</p>}
      {isPending && <span className="sr-only">Working</span>}
    </form>
  );
}
```

In Next.js, the `subscribe` function can be a **Server Action** marked `"use server"` that runs on the server and writes to the database directly (Chapter 17). The component code stays the same.

> **Difference:** **`useActionState` vs `useFormStatus`.** `useActionState` lives in the component that **owns** the form; it returns the action's last result and its pending flag. `useFormStatus` is called in a **child** component rendered inside a `<form>`, such as a reusable submit button, and reads that form's pending status without any props. `useFormStatus` is imported from `react-dom`; the other hooks come from `react`.

### `useOptimistic`

**Optimistic UI** shows the expected result immediately and confirms or rolls it back when the server answers. It makes apps feel instant.

```tsx
import { useOptimistic, useState } from "react";

interface Message { id: string; text: string; sending?: boolean }

export function Chat({ send }: { send: (text: string) => Promise<Message> }) {
  const [messages, setMessages] = useState<Message[]>([]);

  // optimistic = messages + any pending items added during the current action
  const [optimistic, addOptimistic] = useOptimistic(
    messages,
    (current: Message[], text: string) => [...current, { id: `tmp-${text}`, text, sending: true }],
  );

  async function action(formData: FormData) {
    const text = String(formData.get("text"));
    addOptimistic(text);                 // appears immediately, marked "sending…"
    const saved = await send(text);      // the real request
    setMessages((m) => [...m, saved]);   // the real list replaces the optimistic one
  }

  return (
    <>
      <ul>
        {optimistic.map((m) => <li key={m.id}>{m.text}{m.sending && " (sending…)"}</li>)}
      </ul>
      <form action={action}>
        <input name="text" aria-label="Message" />
        <button type="submit">Send</button>
      </form>
    </>
  );
}
```

When the action finishes (or throws), React drops the optimistic version and shows the real `messages` state.

### `use`: read a promise or a context

`use(resource)` reads a **promise** (suspending until it resolves) or a **context**. Unlike other hooks, it may be called inside `if` statements and loops.

```tsx
import { Suspense, use } from "react";

function Stats({ statsPromise }: { statsPromise: Promise<{ donors: number }> }) {
  const stats = use(statsPromise);         // suspends: the nearest <Suspense> shows its fallback
  return <p>{stats.donors} donors registered</p>;
}

export function StatsPanel({ statsPromise }: { statsPromise: Promise<{ donors: number }> }) {
  return (
    <Suspense fallback={<p>Loading stats…</p>}>
      <Stats statsPromise={statsPromise} />
    </Suspense>
  );
}
```

> **Common mistake:** Creating the promise inside the same client component that calls `use`, for example `use(fetch("/api/stats").then(r => r.json()))`. Every render creates a new promise, so the component suspends forever or refetches in a loop. The promise must be created **once** and passed in: from a Server Component (Chapter 17), from a cache, or from a library such as TanStack Query.

### The rest of React 19 at a glance

| Feature | What it does |
|---|---|
| `ref` as a prop | No `forwardRef` needed for function components (section 16.10) |
| `<Context value>` | Render a context directly as its provider (section 16.13) |
| Ref cleanup functions | A ref callback may return a cleanup function |
| Document metadata | `<title>`, `<meta>` and `<link>` rendered anywhere are moved into `<head>` |
| Stylesheet and script support | `<link rel="stylesheet" precedence="...">` and async `<script>` are deduplicated and ordered |
| Resource preloading | `preload`, `preinit`, `preconnect` from `react-dom` |
| Better hydration errors | One clear diff of what differed between server and client HTML |
| `<Activity mode="hidden">` (19.2) | Hides a subtree while keeping its state, and pauses its effects |
| `useEffectEvent` (19.2) | Non-reactive logic inside effects (section 16.9) |
| `<ViewTransition>` (stable in 19.3) | Animates elements entering, leaving or changing during a transition, using the browser View Transition API |
| Fragment refs (19.3) | A ref on a `<Fragment>` to observe or focus its children |

```tsx
import { Activity, useState } from "react";

// Keep the map tab's state (zoom, scroll) alive while the user is on the list tab
export function Tabs({ map, list }: { map: React.ReactNode; list: React.ReactNode }) {
  const [tab, setTab] = useState<"map" | "list">("list");
  return (
    <>
      <button onClick={() => setTab("map")}>Map</button>
      <button onClick={() => setTab("list")}>List</button>
      <Activity mode={tab === "map" ? "visible" : "hidden"}>{map}</Activity>
      <Activity mode={tab === "list" ? "visible" : "hidden"}>{list}</Activity>
    </>
  );
}
```

> **In one line:** React 19 makes async work first-class with Actions, `useActionState`, `useFormStatus`, `useOptimistic` and `use`, and removes old ceremony such as `forwardRef` and `Context.Provider`.

> **Looking ahead:** React 19 made Actions part of React itself, and frameworks such as Next.js and React Router already build their form and mutation features on them. Expect more forms to be written as `<form action>` with server functions, and less hand-written `onSubmit` code with manual loading flags. Expect form libraries to adapt to Actions rather than disappear, because complex forms still need field-level validation. Optimistic updates are also likely to become a normal expectation in apps instead of a nice extra. What to learn now: how a plain HTML form submits data, plus pending and optimistic states, because Actions are built directly on those ideas.

## 16.19 Server Components and Client Components (the concept)

So far, every component ran in the browser. **React Server Components** (RSC) add a second kind of component that runs **only on the server** (or at build time) and sends its rendered result to the browser, with **none of its code** in the JavaScript bundle.

```text
                     SERVER                                   BROWSER
 ┌──────────────────────────────────────┐       ┌──────────────────────────────┐
 │ DonorPage  (Server Component)        │       │                              │
 │  - reads PostgreSQL / NestJS API     │       │  receives rendered output    │
 │  - uses secrets safely               │──────►│  (HTML + a compact RSC data  │
 │  - its code is NOT sent to browser   │       │   stream)                    │
 │                                      │       │                              │
 │   <DonorList donors={donors} />      │       │                              │
 │   <ContactButton id="d1" />  ────────┼───────┼─► ContactButton             │
 │      (Client Component)              │       │   (JS shipped, hydrated,     │
 └──────────────────────────────────────┘       │    can use state & events)   │
                                                └──────────────────────────────┘
```

- A **Server Component** can be `async`, can `await` a database query directly, and can read secrets. It **cannot** use state, effects, event handlers or browser APIs, because it never runs in the browser.
- A **Client Component** is the kind you have written all chapter. A file that starts with the `"use client"` directive marks the boundary: that module and everything it imports is sent to the browser.
- Props passed from a Server Component to a Client Component must be **serialisable** (strings, numbers, plain objects, arrays, dates, promises, JSX), not functions or class instances. The one exception is a **Server Function** (marked `"use server"`), which can be passed and called from the client.

```tsx
// app/donors/page.tsx  (Server Component: the default in Next.js)
import { ContactButton } from "./ContactButton";

export default async function DonorsPage() {
  const res = await fetch(`${process.env.API_URL}/donors?bloodGroup=O%2B`); // runs on the server
  const donors: { id: string; name: string }[] = await res.json();
  return (
    <ul>
      {donors.map((d) => (
        <li key={d.id}>{d.name} <ContactButton donorId={d.id} /></li>
      ))}
    </ul>
  );
}
```

```tsx
// app/donors/ContactButton.tsx  (Client Component)
"use client";
import { useState } from "react";

export function ContactButton({ donorId }: { donorId: string }) {
  const [sent, setSent] = useState(false);
  return <button onClick={() => setSent(true)}>{sent ? "Request sent" : `Contact ${donorId}`}</button>;
}
```

> **Difference:** **Server Components vs server-side rendering (SSR).** SSR renders **client** components to HTML on the server for a fast first paint, then sends **all** their JavaScript so the browser can hydrate them. Server Components are never hydrated and send **no** JavaScript at all; only their output travels. A Next.js page uses both: Server Components for data and static UI, and SSR for the first HTML of the Client Components inside them.

> **Difference:** **`"use client"` vs `"use server"`.** `"use client"` at the top of a file marks a **component boundary**: this module runs in the browser too. `"use server"` marks **Server Functions**: functions that always run on the server and that client code can call like an async function (React sends a POST request for you). Neither directive is needed for Server Components, which are the default in an RSC framework.

Server Components need a framework that supports them (a bundler, a server and a router working together). In practice that means **Next.js App Router**, which Chapter 17 covers in depth. A plain Vite app has only Client Components.

> **In one line:** Server Components run only on the server and send their output with zero JavaScript, while Client Components (marked `"use client"`) ship to the browser for interactivity.

> **From the past:** In December 2020 the React team, in a talk by **Dan Abramov** and **Lauren Tan**, first showed **Server Components** as an experimental demo. Many developers were confused at first, because React had been a browser library for seven years. The idea did not reach most developers until Next.js 13 introduced the **App Router** in 2022, built on Server Components. The early App Router was criticised for bugs, unclear caching rules and the sudden need to think about where each component runs, and many teams stayed on the older Pages Router for a while. The lesson for you: big architecture changes take years to settle, so learn the concept (what runs where) carefully before you copy patterns from the newest release.

## 16.20 Error boundaries and Suspense

### Error boundaries

If a component throws during render, React removes the **whole** tree by default, leaving a blank page. An **error boundary** catches render errors in its children and shows a fallback instead. Error boundaries are still written as **class components**, because they use lifecycle methods that have no hook equivalent.

```tsx
// ErrorBoundary.tsx
import { Component, type ErrorInfo, type ReactNode } from "react";

interface Props { fallback: ReactNode; children: ReactNode }
interface State { hasError: boolean }

export class ErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false };

  // 1. Called during render when a child throws: switch to fallback
  static getDerivedStateFromError(): State {
    return { hasError: true };
  }

  // 2. Called after commit: log the error (send to Sentry, Chapter 35)
  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error("UI crashed:", error, info.componentStack);
  }

  render() {
    return this.state.hasError ? this.props.fallback : this.props.children;
  }
}
```

```tsx
<ErrorBoundary fallback={<p>The map failed to load. The list still works.</p>}>
  <DonorMap />
</ErrorBoundary>
<DonorList />
```

In practice, most teams install **react-error-boundary**, which adds a reset button and hooks:

```tsx
import { ErrorBoundary } from "react-error-boundary";

<ErrorBoundary
  fallbackRender={({ error, resetErrorBoundary }) => (
    <div role="alert">
      <p>{error instanceof Error ? error.message : "Something went wrong"}</p>
      <button onClick={resetErrorBoundary}>Try again</button>
    </div>
  )}
>
  <DonorMap />
</ErrorBoundary>;
```

> **Common mistake:** Expecting an error boundary to catch errors in **event handlers**, `setTimeout` callbacks or `fetch` promises. Boundaries only catch errors thrown **while rendering** (and in lifecycle code). For an event handler, use `try/catch` and put the error in state; with Actions (`startTransition(async ...)`) and `useActionState`, React 19 does forward thrown errors to the nearest boundary.

### Suspense

`<Suspense>` shows a **fallback** while something inside it is not ready yet: a lazily loaded component, a promise read with `use`, or data in a Suspense-enabled library or framework.

```tsx
import { lazy, Suspense } from "react";

// Code splitting: the chart library is downloaded only when this component renders
const DonationsChart = lazy(() => import("./DonationsChart"));

export function Dashboard() {
  return (
    <Suspense fallback={<div className="h-64 animate-pulse rounded-xl bg-neutral-800" />}>
      <DonationsChart />
    </Suspense>
  );
}
```

You can nest boundaries to reveal a page progressively: the header appears first, then the list, then the chart. Next.js builds on this for **streaming** (Chapter 17), where `loading.tsx` is an automatic Suspense boundary.

> **Difference:** **Suspense vs error boundary.** Suspense handles the **waiting** state ("not ready yet, show a skeleton"). An error boundary handles the **failed** state ("this broke, show a message"). A well-built section of UI usually has both: `<ErrorBoundary><Suspense>...</Suspense></ErrorBoundary>`.

> **In one line:** Error boundaries catch render errors and show a fallback instead of a blank page, and Suspense shows a fallback while code or data is still loading.

> **Looking ahead:** Suspense started as a way to wait for lazy-loaded code, and React 19's `use` and Server Components now let it wait for data as well. Libraries are following: TanStack Query has `useSuspenseQuery`, and frameworks stream HTML to the browser in pieces as each Suspense boundary is ready. Expect more apps to describe loading states by placing Suspense boundaries in the tree, instead of checking `isLoading` in every component. Expect error boundaries and Suspense to be used together as a pair around each part of a page that loads on its own. What to learn now: how to choose where boundaries go, so that each part of the screen loads and fails independently without the whole page flashing.

## 16.21 Performance

Most React apps are fast enough without any tuning. When one is not, **measure first**, then fix the real cause.

### Measure with the React DevTools Profiler

1. Install the **React Developer Tools** browser extension.
2. Open DevTools → **Profiler** → press record, perform the slow action, stop.
3. The flame chart shows every component that rendered, how long it took, and (with "Record why each component rendered" enabled in settings) **why**: props changed, state changed, parent rendered or context changed.
4. Turn on **Highlight updates when components render** in the Components tab settings to see re-renders flash on screen.

Always profile a **production build** (`npm run build && npm run preview`) for real numbers; development mode is slower and StrictMode doubles renders.

### The common fixes, in order

| Problem | Fix |
|---|---|
| State too high: typing in one input re-renders the whole page | **Move state down** into the component that uses it |
| Heavy child re-renders with the same props | `memo` + stable props (`useCallback`/`useMemo`), or the React Compiler |
| Expensive calculation on every render | `useMemo` |
| A list of thousands of rows | **Virtualisation**: render only visible rows (TanStack Virtual, react-window) |
| Input feels laggy during heavy updates | `useDeferredValue` or `startTransition` (section 16.8) |
| Large JavaScript bundle | Code splitting with `lazy` / `next/dynamic`, remove heavy libraries |
| Context value changes too often | Split the context, or use a store with selectors |
| Unstable keys recreate rows | Stable IDs as keys (section 16.5) |

```tsx
// "Move state down": only SearchInput re-renders on each key press, not the whole page
function SearchInput({ onSearch }: { onSearch: (q: string) => void }) {
  const [q, setQ] = useState("");
  return (
    <form onSubmit={(e) => { e.preventDefault(); onSearch(q); }}>
      <input value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search" />
    </form>
  );
}
```

> **Real-world example:** The portfolio's hero particle engine draws thousands of points every frame. Putting each frame's positions in React state would re-render 60 times a second. Instead, `ParticleCore.tsx` keeps the engine in a ref, draws directly on a `<canvas>` with the Canvas 2D API inside an effect, and pauses when the hero is off screen. React only mounts the canvas; the animation loop never touches React state. Use this pattern for anything frame-by-frame: maps, charts, games, live GPS trails in NOX.

> **In one line:** Profile first, then move state down, memoise heavy children, virtualise long lists and split code; keep per-frame animation out of React state.

## 16.22 Component architecture and folder structure

### Kinds of components

| Kind | Job | Example |
|---|---|---|
| **UI primitives** | Look and behaviour only, no business logic | `Button`, `Card`, `Input`, `Modal` |
| **Feature components** | Know about one domain | `DonorCard`, `DonorFilters` |
| **Container / screen components** | Fetch data, own state, compose features | `DonorSearch`, `DashboardPage` |
| **Layout components** | Page structure | `Shell`, `Sidebar`, `Navbar` |

Keep UI primitives "dumb" (props in, events out). Keep data fetching and state at the screen level, in custom hooks. This makes most components easy to reuse and test.

### Feature-based folders

Group code by **feature**, not by file type, once an app has more than a few screens.

```text
src/
├── main.tsx                     entry: providers (QueryClient, Auth) + <App />
├── App.tsx                      routes / top-level layout
├── components/
│   └── ui/                      shared primitives: Button, Card, Spinner
├── features/
│   └── donors/
│       ├── api/donors.api.ts    fetch functions for the NestJS endpoints
│       ├── hooks/useDonorSearch.ts   TanStack Query hooks
│       ├── components/
│       │   ├── DonorSearch.tsx       screen-level component
│       │   ├── DonorFilters.tsx
│       │   ├── DonorList.tsx
│       │   ├── DonorCard.tsx
│       │   └── DonorSearch.test.tsx  test next to the code it tests
│       ├── eligibility.ts       pure business rules (90-day cooldown)
│       ├── types.ts             Donor, BloodGroup, DonorSearchParams
│       └── index.ts             the feature's public exports
├── hooks/                       shared hooks: useDebouncedValue, useMediaQuery
├── stores/                      Zustand stores
└── lib/                         shared helpers: api client, formatters
```

How the layers connect:

```text
DonorSearch.tsx (screen)
   ├── useDonorSearch() ── searchDonors() ── fetch ── NestJS GET /donors
   │                                                   └── Prisma ── PostgreSQL
   ├── <DonorFilters value onChange>        (controlled by the screen's state)
   └── <DonorList donors onContact>
          └── <DonorCard> ── isEligible() from eligibility.ts
```

> **Tip:** Other features should import only from a feature's `index.ts` (`import { DonorSearch } from "@/features/donors"`), never from its internal files. This keeps each feature's insides free to change. The `@/` alias maps to `src/` through `paths` in `tsconfig.json` and an alias in `vite.config.ts` (Chapter 8).

> **Real-world example:** The portfolio uses a simpler structure that suits a single-page site: `components/` grouped by role (`layout/`, `hero/`, `sections/`, `mockups/`, `ui/`), `hooks/`, `lib/` for pure logic, and **all text in one file**, `content/site.ts`, validated by a Zod schema in `content/schema.ts`. Components never hard-code copy; they read `site.projects`, `site.faq` and so on. Changing a price is a one-line edit, and a bad edit fails the build.

## 16.23 Testing with React Testing Library

> **The problem it solved:** Older React testing tools (such as Enzyme) let tests reach into a component's internal state and methods. Tests broke whenever you refactored, even if the app still worked. **React Testing Library**, created by **Kent C. Dodds** in 2018, follows one principle: "The more your tests resemble the way your software is used, the more confidence they can give you." Tests find elements the way a user does (by label, role and text) and interact through real events.

### Setup with Vitest

```bash
npm install -D vitest jsdom @testing-library/react @testing-library/user-event @testing-library/jest-dom
```

```typescript
// vitest.config.ts
import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  resolve: { alias: { "@": new URL("./src", import.meta.url).pathname } },
  test: {
    environment: "jsdom",            // a simulated browser DOM in Node
    globals: true,                   // describe/it/expect without importing
    setupFiles: ["./vitest.setup.ts"],
  },
});
```

```typescript
// vitest.setup.ts
import "@testing-library/jest-dom/vitest";   // adds matchers like toBeInTheDocument()
import { cleanup } from "@testing-library/react";
import { afterEach } from "vitest";

afterEach(() => cleanup());                  // unmount everything between tests
```

Add `"test": "vitest run"` to `package.json` scripts and run `npm test`.

### Queries: find elements like a user

| Priority | Query | Finds by |
|---|---|---|
| 1 | `getByRole("button", { name: /save/i })` | Accessible role and name: the best default |
| 2 | `getByLabelText("Email")` | The label of a form field |
| 3 | `getByPlaceholderText`, `getByText` | Visible text |
| 4 | `getByDisplayValue`, `getByAltText`, `getByTitle` | Other visible attributes |
| Last | `getByTestId("send")` | A `data-testid` attribute, when nothing else works |

| Prefix | When nothing matches | Use for |
|---|---|---|
| `getBy...` | Throws | Elements that should be there now |
| `queryBy...` | Returns `null` | Asserting something is **absent** |
| `findBy...` | Waits, then throws (returns a promise) | Elements that appear **after** async work |

### A complete component test

```tsx
// DonorSearch.test.tsx
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ReactNode } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { DonorSearch } from "./DonorSearch";
import type { Donor } from "../types";

const donors: Donor[] = [
  { id: "1", name: "Ayesha Khan", bloodGroup: "O+", city: "Lahore", distanceKm: 2.4, lastDonationAt: null },
  { id: "2", name: "Bilal Ahmed", bloodGroup: "O+", city: "Lahore", distanceKm: 7.9,
    lastDonationAt: new Date().toISOString() },          // donated today → in cooldown
];

function renderWithClient(ui: ReactNode) {
  // A fresh cache per test, with retries off so failures show immediately
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(<QueryClientProvider client={client}>{ui}</QueryClientProvider>);
}

afterEach(() => vi.restoreAllMocks());

describe("DonorSearch", () => {
  it("asks for a blood group before searching", () => {
    const fetchSpy = vi.spyOn(globalThis, "fetch");
    renderWithClient(<DonorSearch onContact={() => {}} />);
    expect(screen.getByText(/choose a blood group/i)).toBeInTheDocument();
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it("shows donors and lets the user contact an eligible one", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue(Response.json(donors)); // fake API
    const onContact = vi.fn();
    const user = userEvent.setup();
    renderWithClient(<DonorSearch onContact={onContact} />);

    await user.selectOptions(screen.getByLabelText(/blood group/i), "O+");

    expect(await screen.findByText("Ayesha Khan")).toBeInTheDocument();     // waits for fetch
    expect(screen.getByText(/90-day cooldown/i)).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: /contact/i }));
    expect(onContact).toHaveBeenCalledWith(donors[0]);
  });

  it("shows an error message when the API fails", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue(new Response("boom", { status: 500 }));
    const user = userEvent.setup();
    renderWithClient(<DonorSearch onContact={() => {}} />);

    await user.selectOptions(screen.getByLabelText(/blood group/i), "A-");
    expect(await screen.findByRole("alert")).toHaveTextContent("Donor search failed (500)");
  });
});
```

### Testing hooks

```typescript
import { act, renderHook } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import { useDebouncedValue } from "@/hooks/useDebouncedValue";

it("updates only after the delay", () => {
  vi.useFakeTimers();                                   // control time
  const { result, rerender } = renderHook(({ v }) => useDebouncedValue(v, 300), {
    initialProps: { v: "a" },
  });
  rerender({ v: "ab" });
  expect(result.current).toBe("a");                    // not yet
  act(() => { vi.advanceTimersByTime(300); });
  expect(result.current).toBe("ab");                   // now
  vi.useRealTimers();
});
```

> **Tip:** When a component suspends (it uses `use(promise)` or `lazy`), wrap the first render in `await act(async () => { render(<Comp />); })` so React can finish revealing the Suspense boundary before you assert.

> **Difference:** **`fireEvent` vs `userEvent`.** `fireEvent.click(el)` dispatches one DOM event. `userEvent.click(el)` simulates what a real user does: pointer down, focus, pointer up, click, with the same checks a browser makes (a disabled button cannot be clicked). Prefer `userEvent`, and always `await` its calls.

> **Difference:** **component tests vs end-to-end tests.** React Testing Library tests one component or screen in a simulated DOM, with the API mocked; they are fast and run on every save. **Playwright** (Chapter 10) drives a real browser against the running app and backend; it is slower but proves the whole flow works. The portfolio has both: Vitest unit tests in `tests/unit` and a Playwright smoke test in `tests/e2e`.

> **In one line:** React Testing Library tests components the way users use them, by role, label and text, with real-feeling events and mocked network calls.

## 16.24 Putting it all together: the BloodBridge donor search

Here is the complete donor search screen whose folder structure appeared in section 16.22. It combines typed props, controlled inputs, a custom debounce hook, TanStack Query, `memo` and `useCallback`, conditional rendering and accessible markup. Every file below was type-checked with strict TypeScript and its tests pass.

### 1. Types and business rules

```typescript
// features/donors/types.ts
export type BloodGroup = "A+" | "A-" | "B+" | "B-" | "AB+" | "AB-" | "O+" | "O-";

export const BLOOD_GROUPS: BloodGroup[] = ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"];

export interface Donor {
  id: string;
  name: string;
  bloodGroup: BloodGroup;
  city: string;
  distanceKm: number;
  lastDonationAt: string | null; // ISO date string, or null if never donated
}

export interface DonorSearchParams {
  bloodGroup: BloodGroup | "";
  city: string;
  radiusKm: number;
}
```

```typescript
// features/donors/eligibility.ts
const COOLDOWN_DAYS = 90;
const DAY_MS = 24 * 60 * 60 * 1000;

/** A donor may donate again 90 days after their last donation. */
export function isEligible(lastDonationAt: string | null, now = new Date()): boolean {
  if (!lastDonationAt) return true;
  const days = (now.getTime() - new Date(lastDonationAt).getTime()) / DAY_MS;
  return days >= COOLDOWN_DAYS;
}
```

The fetch function `searchDonors` and the `useDonorSearch` hook are exactly the ones in section 16.16, and `useDebouncedValue` is from section 16.14.

### 2. The filters (controlled by the parent)

```tsx
// features/donors/components/DonorFilters.tsx
import { BLOOD_GROUPS, type BloodGroup, type DonorSearchParams } from "../types";

interface DonorFiltersProps {
  value: DonorSearchParams;
  onChange: (next: DonorSearchParams) => void;
}

export function DonorFilters({ value, onChange }: DonorFiltersProps) {
  return (
    <form role="search" className="grid gap-3 sm:grid-cols-3" onSubmit={(e) => e.preventDefault()}>
      <label className="grid gap-1">
        <span>Blood group</span>
        <select
          value={value.bloodGroup}
          onChange={(e) => onChange({ ...value, bloodGroup: e.target.value as BloodGroup | "" })}
        >
          <option value="">Choose…</option>
          {BLOOD_GROUPS.map((g) => <option key={g} value={g}>{g}</option>)}
        </select>
      </label>

      <label className="grid gap-1">
        <span>City</span>
        <input value={value.city} onChange={(e) => onChange({ ...value, city: e.target.value })} />
      </label>

      <label className="grid gap-1">
        <span>Radius: {value.radiusKm} km</span>
        <input
          type="range" min={1} max={50}
          value={value.radiusKm}
          onChange={(e) => onChange({ ...value, radiusKm: Number(e.target.value) })}
        />
      </label>
    </form>
  );
}
```

### 3. The list and card

```tsx
// features/donors/components/DonorCard.tsx
import { memo } from "react";
import { isEligible } from "../eligibility";
import type { Donor } from "../types";

interface DonorCardProps { donor: Donor; onContact: (donor: Donor) => void }

export const DonorCard = memo(function DonorCard({ donor, onContact }: DonorCardProps) {
  const eligible = isEligible(donor.lastDonationAt);          // derived, not stored
  return (
    <li className="rounded-xl border p-4">
      <h3 className="font-semibold">{donor.name}</h3>
      <p>{donor.bloodGroup} · {donor.city} · {donor.distanceKm.toFixed(1)} km</p>
      {eligible ? (
        <button type="button" onClick={() => onContact(donor)}>Contact</button>
      ) : (
        <p className="text-sm">In 90-day cooldown</p>
      )}
    </li>
  );
});
```

```tsx
// features/donors/components/DonorList.tsx
import type { Donor } from "../types";
import { DonorCard } from "./DonorCard";

export function DonorList({ donors, onContact }: { donors: Donor[]; onContact: (d: Donor) => void }) {
  if (donors.length === 0) return <p>No donors found in this area.</p>;
  return (
    <ul aria-label="Donors" className="grid gap-3">
      {donors.map((d) => <DonorCard key={d.id} donor={d} onContact={onContact} />)}
    </ul>
  );
}
```

### 4. The screen

```tsx
// features/donors/components/DonorSearch.tsx
import { useCallback, useState } from "react";
import { useDebouncedValue } from "@/hooks/useDebouncedValue";
import { useDonorSearch } from "../hooks/useDonorSearch";
import type { Donor, DonorSearchParams } from "../types";
import { DonorFilters } from "./DonorFilters";
import { DonorList } from "./DonorList";

const initial: DonorSearchParams = { bloodGroup: "", city: "", radiusKm: 10 };

export function DonorSearch({ onContact }: { onContact: (d: Donor) => void }) {
  const [filters, setFilters] = useState(initial);             // the only real state
  const debounced = useDebouncedValue(filters, 300);           // wait until typing pauses
  const { data, isPending, isError, error, isFetching } = useDonorSearch(debounced);

  // Stable identity so memoised DonorCard rows can skip re-rendering
  const handleContact = useCallback((d: Donor) => onContact(d), [onContact]);

  return (
    <section aria-labelledby="donor-search-title" className="grid gap-4">
      <h2 id="donor-search-title">Find a donor</h2>
      <DonorFilters value={filters} onChange={setFilters} />

      {filters.bloodGroup === "" ? (
        <p>Choose a blood group to start.</p>
      ) : isPending ? (
        <p role="status">Searching…</p>
      ) : isError ? (
        <p role="alert">{error.message}</p>
      ) : (
        <>
          {isFetching && <p role="status">Updating…</p>}
          <DonorList donors={data} onContact={handleContact} />
        </>
      )}
    </section>
  );
}
```

### 5. What happens when the user picks "O+"

```text
1. <select> onChange → setFilters({ bloodGroup: "O+", ... })   (trigger)
2. DonorSearch re-renders; useDebouncedValue still returns the OLD filters
3. 300 ms later the debounce effect sets the new value → another render
4. useDonorSearch sees a new key ["donors", {O+, "", 10}]; enabled = true
5. TanStack Query calls searchDonors() → GET /donors?radiusKm=10&bloodGroup=O%2B
6. NestJS DonorsController → DonorsService → Prisma radius query → PostgreSQL
7. JSON arrives → query cache updated → DonorSearch re-renders with data
8. Reconciliation: DonorCard rows mounted by key; commit inserts <li> nodes
9. Picking O+ again later: the cached result appears instantly (staleTime 30 s)
```

The tests from section 16.23 cover the empty state, the success path with an ineligible donor, the contact callback and the error path. Running them:

```bash
npm test
# ✓ features/donors/eligibility.test.ts (3 tests)
# ✓ features/donors/components/DonorSearch.test.tsx (3 tests)
```

> **Real-world example:** Pillpoint's medicine search is the same shape with different names: `MedicineFilters` (name, city, radius), `useStockSearch` (TanStack Query over `GET /stock`), `PharmacyCard` with a derived "in stock" badge, and a debounced text input. Once you can build this screen, you can build most list-and-filter screens in any product.

## React cheat sheet

| Goal | Code |
|---|---|
| Create an app | `npm create vite@latest app -- --template react-ts` |
| A component | `function Card({ title }: { title: string }) { return <h2>{title}</h2>; }` |
| Children | `{ children }: { children: ReactNode }` |
| A list | `items.map((x) => <li key={x.id}>{x.name}</li>)` |
| Conditional | `{ok ? <A /> : <B />}`, `{count > 0 && <A />}` |
| State | `const [v, setV] = useState(0)`; `setV((p) => p + 1)` |
| Update an object | `setF((f) => ({ ...f, city }))` |
| Effect with cleanup | `useEffect(() => { const s = sub(); return () => s.off(); }, [dep])` |
| DOM ref | `const r = useRef<HTMLInputElement>(null)`; `r.current?.focus()` |
| Cache a value / function | `useMemo(() => calc(a), [a])` · `useCallback(fn, [deps])` |
| Skip child re-render | `export const Row = memo(function Row(props) {...})` |
| Reducer | `const [s, dispatch] = useReducer(reducer, initial)` |
| Context (React 19) | `<Ctx value={v}>...</Ctx>`; `const v = use(Ctx)` |
| Reset a component | `<Form key={id} />` |
| Form action | `const [state, action, pending] = useActionState(fn, init)`; `<form action={action}>` |
| Optimistic UI | `const [opt, add] = useOptimistic(state, reducer)` |
| Read a promise | `const data = use(promise)` inside `<Suspense>` |
| Non-urgent update | `startTransition(() => setTab("all"))` |
| Lazy component | `const Chart = lazy(() => import("./Chart"))` |
| Server data | `useQuery({ queryKey: ["donors", p], queryFn })` |
| Test by role | `screen.getByRole("button", { name: /save/i })` |

## Chapter summary

- React was created at Facebook (open-sourced in 2013) to replace error-prone **imperative** DOM updates with **declarative** UI: **UI = f(state)**.
- Start client-only apps with **Vite**; use **Next.js** when you need routing, SEO and server rendering. Create React App is deprecated.
- A **component** is a pure function returning **JSX**, which compiles to `jsx()` calls that create plain **element** objects.
- **Props** flow down and are read-only; `children` holds nested content; prefer **composition** over many configuration props.
- Lists need stable, unique **keys**; never use random keys, and avoid index keys for lists that change.
- **State** (`useState`) is a per-render snapshot. Use updater functions for values that depend on the previous one, never mutate objects or arrays, lift shared state up, and **derive** everything you can.
- Rendering has three steps: **trigger, render, commit**. Reconciliation compares element trees by type and key; state belongs to a position in the tree. **Fiber** makes rendering interruptible and enables transitions.
- **`useEffect`** is only for synchronising with external systems, always with cleanup and complete dependencies. Many effects should be render calculations, event handlers or a `key`.
- **`useRef`** stores DOM nodes and non-visual values without re-rendering. In React 19, `ref` is a normal prop.
- **`useMemo`**, **`useCallback`** and **`memo`** avoid repeated work; use them after measuring, or let the **React Compiler** add them.
- **`useReducer`** centralises complex update logic in a pure, testable reducer; **context** shares rarely changing values; **custom hooks** share logic, not state.
- Forms: controlled or uncontrolled inputs; **React Hook Form + Zod** for real forms; always validate again on the server.
- **TanStack Query** manages **server state** as a cache with keys, staleness and invalidation; **Zustand** or **Redux Toolkit** manage global client state.
- **React 19** adds Actions, `useActionState`, `useFormStatus`, `useOptimistic`, `use`, `<Context value>`, ref cleanup and metadata support; 19.2 adds `<Activity>` and `useEffectEvent`; 19.3 makes `<ViewTransition>` stable.
- **Server Components** run only on the server and ship no JavaScript; **Client Components** start at a `"use client"` boundary.
- **Error boundaries** catch render errors; **Suspense** shows fallbacks while code or data loads.
- Organise by **feature**, keep UI primitives simple, and test with **React Testing Library** by role and label.

## Key terms

| Term | Simple meaning |
|---|---|
| Declarative UI | Describing what the screen should look like for the current data |
| Component | A function that returns a description of UI |
| JSX | HTML-like syntax that compiles to JavaScript function calls |
| Element | The plain object that describes one piece of UI |
| Props | Read-only inputs passed from a parent to a child |
| `children` | The prop holding whatever is nested inside a component |
| Key | A stable, unique ID that lets React match list items between renders |
| State | Data a component remembers between renders; changing it re-renders |
| Hook | A `use...` function that gives components React features |
| Snapshot | The fixed value of state during one render |
| Batching | Combining several state updates into one re-render |
| Lifting state up | Moving shared state to the closest common parent |
| Derived value | A value calculated from props or state during render |
| Render / commit | Calling components to compute UI / applying changes to the DOM |
| Virtual DOM | The in-memory tree of elements React compares between renders |
| Reconciliation | Comparing the old and new trees to find the minimal DOM changes |
| Fiber | React's internal unit of work and the engine that can pause rendering |
| Transition | A non-urgent update that React may interrupt to keep the UI responsive |
| Effect | Code that runs after commit to sync with an external system |
| Cleanup | The function an effect returns to undo its setup |
| Ref | A persistent box whose changes do not re-render |
| Memoisation | Reusing a previous result when inputs have not changed |
| Reducer | A pure function `(state, action) => newState` |
| Context | A way to pass a value to every component in a subtree |
| Prop drilling | Passing props through many layers that do not use them |
| Custom hook | Your own `use...` function that packages stateful logic |
| Controlled input | An input whose value is held in React state |
| Server state | A cached copy of data owned by the server |
| Query key | The identifier of a cache entry in TanStack Query |
| Action | An async function run in a transition, often a form's `action` |
| Optimistic update | Showing the expected result before the server confirms |
| Server Component | A component that runs only on the server and ships no JavaScript |
| Client Component | A component that runs in the browser; starts at `"use client"` |
| Hydration | Attaching React to server-rendered HTML so it becomes interactive |
| Error boundary | A component that catches render errors and shows a fallback |
| Suspense | A component that shows a fallback while children are loading |

## Exercises

1. Create a Vite React TypeScript app. Delete the starter content and render a `Greeting` component that takes a `name` prop. Explain what `createRoot` and `StrictMode` do in `main.tsx`.
2. Build a `Card` component with a `title` prop and `children`, and use it three times with different content. Then add an optional `actions` slot prop.
3. Render a list of five pharmacies from an array. Add a button that reverses the list. Give each row an uncontrolled `<input>`, type in one, reverse the list, and observe what happens with `key={index}` versus `key={p.id}`. Explain the result.
4. Write `{count && <p>...</p>}` with `count = 0` and see what renders. Fix it two different ways.
5. Build a units counter (1 to 10) with `useState`. Add a "+3" button that must work correctly; explain why `setUnits(units + 1)` three times does not.
6. Build a shopping list where items can be added, removed, renamed and sorted, without ever mutating state. Use `toSorted` for sorting.
7. Write a component that shows the window width, using `useEffect` with a resize listener and a cleanup. Then rewrite it as a `useWindowWidth` custom hook built on `useSyncExternalStore`.
8. Find an effect in one of your projects that could be a derived value or an event handler, and refactor it. Write down why the effect was unnecessary.
9. Convert the blood request form in section 16.12 into a reducer with one more action, `reset`, and write three Vitest tests for the reducer alone.
10. Create a `ThemeProvider` with context (`"light" | "dark"`) using the React 19 `<ThemeContext value>` syntax and a `useTheme` hook that throws outside the provider.
11. Build the donor registration form with React Hook Form and Zod, including a rule that `age` must be between 18 and 65. Write a test that submits an empty form and checks every error message.
12. Use TanStack Query to load a list from a public API, with a loading skeleton, an error state with a "Retry" button, and a mutation that invalidates the list.
13. Implement a comment box with `useActionState`, a reusable submit button using `useFormStatus`, and `useOptimistic` so new comments appear instantly.
14. Build the full donor search screen from section 16.24 against a mocked API, profile it with the React DevTools Profiler while typing in the city field, and reduce unnecessary renders. Report what changed.

## Interview questions

> **Interview:** What is the virtual DOM, and why does React use it?

The virtual DOM is the tree of plain JavaScript objects (React elements) that components return to describe the UI. When state changes, React re-runs components to produce a new tree and compares it with the previous one in a process called reconciliation, using two heuristics: elements of a different type are replaced with their whole subtree, and elements of the same type are updated in place, with list children matched by key. React then applies only the minimal set of changes to the real DOM during the commit phase. The benefit is not that a virtual DOM is magically faster than the DOM, but that developers can write declarative code that re-describes the whole UI while React keeps real DOM work small and consistent.

> **Interview:** Why are keys important in lists, and why is using the index as a key a problem?

Keys tell React which item in the new list corresponds to which item in the old list, so it can keep, move, insert or remove DOM nodes and component state correctly. If the index is the key, the key identifies a position rather than an item. When the list is reordered, filtered or has items inserted at the start, state such as input text or a checked box stays attached to the old position and appears on the wrong item, and React does more DOM work than needed. Keys should be stable and unique among siblings, normally the database ID; random keys are even worse because every render destroys and recreates every row.

> **Interview:** Explain how `useEffect` dependencies and cleanup work.

`useEffect` runs its setup function after React commits a render. The dependency array lists every reactive value the effect reads; React re-runs the effect only when one of them has changed since the last render, runs it after every render if the array is omitted, and runs it only on mount with an empty array. If the setup returns a function, React calls it before running the effect again and when the component unmounts, so subscriptions, timers and sockets are torn down. In development, StrictMode runs setup, cleanup and setup again on mount to reveal effects without proper cleanup. Effects are meant for synchronising with external systems; derived values and responses to user actions do not belong in effects.

> **Interview:** What is the difference between `useMemo`, `useCallback` and `React.memo`?

`useMemo` caches the result of a calculation between renders and recomputes it only when its dependencies change. `useCallback` caches a function's identity, which is equivalent to `useMemo(() => fn, deps)`. `React.memo` wraps a component so it skips re-rendering when its props are shallowly equal to the previous props. They work together: a memoised child only benefits if the objects and functions passed to it keep stable references, which `useMemo` and `useCallback` provide. They have a cost, so they should be used after profiling shows a problem, and the React Compiler can now insert this memoisation automatically.

> **Interview:** When would you choose `useReducer` over `useState`, and context over a library such as Zustand?

`useReducer` fits state with several related fields, rules about valid transitions, or many different update types, because all logic lives in one pure reducer that is easy to test, while `useState` is simplest for independent values. Context is a way to deliver a value to a subtree without prop drilling, but every consumer re-renders when the value changes, so it suits rarely changing data such as the current user, theme or locale. For frequently changing global client state, a store such as Zustand or Redux Toolkit is better because components subscribe to selected slices and re-render only when those change. Server data should usually live in TanStack Query rather than in either.

> **Interview:** What is the difference between server state and client state, and how does TanStack Query help?

Client state is owned by the browser, such as whether a modal is open or what is typed in a field. Server state is owned by the backend and the client holds a cached copy that can become stale, such as a list of donors. Server state needs caching, deduplication, background refetching, retries and invalidation after mutations, which are hard to implement correctly with `useEffect`. TanStack Query stores server data in a cache identified by query keys, exposes loading and error states, refetches stale data automatically, cancels outdated requests, and lets mutations invalidate related queries so every screen updates.

> **Interview:** What do `useActionState` and `useOptimistic` do in React 19?

`useActionState(action, initialState)` wraps an async action, typically used as a form's `action` prop. It returns the latest state returned by the action, a wrapped action to pass to the form, and a pending flag; the action receives the previous state and the submitted `FormData`, which makes it ideal for showing validation errors from the server. `useOptimistic(state, updateFn)` returns a temporary version of the state that includes changes you add while an action is running, so the UI updates immediately; when the action finishes, React discards the optimistic version and shows the real state, which also handles rollback if the request failed.

> **Interview:** What are React Server Components, and how are they different from server-side rendering?

Server Components are components that run only on the server or at build time. They can be async, read databases and secrets directly, and their code is never sent to the browser; only their rendered output is streamed to the client. They cannot use state, effects or event handlers, so interactive parts are Client Components marked with a `"use client"` boundary and receive serialisable props. Server-side rendering is different: it renders Client Components to HTML on the server for a fast first paint, but still ships their JavaScript and hydrates them in the browser. Frameworks such as Next.js App Router combine both.

> **Interview:** What does an error boundary catch, and what does it not catch?

An error boundary is a class component implementing `getDerivedStateFromError` and usually `componentDidCatch`. It catches errors thrown while rendering its descendants and in their lifecycle code, then renders a fallback instead of unmounting the whole app. It does not catch errors in event handlers, timers or promise callbacks that run outside rendering, errors during server rendering, or errors in the boundary itself; those must be handled with `try/catch` and state. In React 19, errors thrown inside Actions run through transitions are passed to the nearest boundary. Many teams use the `react-error-boundary` package for resets and hooks.

> **Interview:** How would you find and fix a slow React screen?

First reproduce it in a production build and record it with the React DevTools Profiler, enabling "why did this render" to see which components render, how long they take and why. Typical fixes are moving state down so fewer components re-render, splitting contexts that change often, memoising heavy children with stable props or enabling the React Compiler, using `useMemo` for expensive calculations, virtualising long lists, marking heavy updates as transitions or using `useDeferredValue`, and code-splitting large components with `lazy`. Per-frame work such as animations or live maps should run outside React state, for example on a canvas driven from a ref. After each change, profile again to confirm the improvement.
