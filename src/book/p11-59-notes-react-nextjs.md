# Chapter 59: Revision Notes: React and Next.js

These notes are a fast review of React and Next.js for interviews and for the week before you start a new frontend job. They do not teach from zero. Each section gives the main rules as bullets, one short example, one box to memorise and a pointer to the full explanation. For detail, read Chapter 16 (React) and Chapter 17 (Next.js). Chapter 15 (TypeScript) and Chapter 13 (Tailwind CSS) explain the typing and styling used in the examples. Testing is covered in Chapter 48 (Software Testing from A to Z). The versions match the rest of the book: React 19 and Next.js 16 with the App Router. Where an older version behaves differently, such as Next.js 15 in your portfolio, the notes say so, because interviewers often ask about the change.

## 59.1 Components and JSX

- A **component** is a function that returns JSX. Its name must start with a capital letter.
- **JSX** is syntax that compiles to function calls. It returns **one** root element; use a Fragment `<>...</>` to group.
- Use `className` instead of `class` and `htmlFor` instead of `for`. Put any JavaScript expression inside `{}`.
- Components must be **pure**: the same props and state always give the same JSX, with no side effects during render.
- The core idea is **UI = f(state)**. You describe the screen for the current data, and React updates the DOM.

```tsx
// A pure component: no fetch, no mutation, no random values while rendering
export function DonorBadge({ name, group }: { name: string; group: string }) {
  return (
    <>
      <strong className="text-red-700">{group}</strong> {name}
    </>
  );
}
```

> **Remember:** Lowercase tags (`div`, `button`) are HTML elements. Capitalised tags (`DonorBadge`) are your components. Writing `donorBadge` makes React treat it as an unknown HTML tag.

Full detail: Chapter 16, section 16.3

## 59.2 Props and children

- **Props** are the inputs of a component. They are read-only: never change them inside the child.
- `children` is the content placed between a component's opening and closing tags. Type it as `ReactNode`.
- Prefer **composition** (passing JSX as `children` or as named props) over adding many boolean props.
- To wrap a native element, extend its props type, for example `ComponentProps<"button">`, and spread the rest.

```tsx
import type { ReactNode } from "react";

export function Card({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="rounded border p-4">
      <h2 className="font-bold">{title}</h2>
      {children}
    </section>
  );
}
```

> **Common mistake:** Copying a prop into state with `useState(props.value)` and expecting it to follow the parent. The initial value is used only on the first render, so the child shows old data when the prop changes. Use the prop directly, or reset the child with a `key`.

Full detail: Chapter 16, section 16.4

## 59.3 Lists, keys, conditions and events

- Render lists with `map`. Every item needs a **stable, unique `key`**, usually the database ID.
- The array index is a poor key when items can be added, removed or sorted. React then attaches state to the wrong row.
- Conditional rendering: `cond ? <A /> : <B />`, or `cond && <A />`. Beware `0 && ...`, which renders `0`.
- Event handlers are props such as `onClick` and `onChange`. Pass a function, do not call it: `onClick={save}`, not `onClick={save()}`.
- A child reports events up through a callback prop. The parent owns the state (**lifting state up**).

```tsx
type Order = { id: string; item: string; qty: number };

export function OrderList({ orders, onCancel }: {
  orders: Order[];
  onCancel: (id: string) => void;
}) {
  if (orders.length === 0) return <p>No orders yet.</p>;
  return (
    <ul>
      {orders.map((o) => (
        <li key={o.id}>
          {o.item} × {o.qty}
          {o.qty > 0 && <button onClick={() => onCancel(o.id)}>Cancel</button>}
        </li>
      ))}
    </ul>
  );
}
```

> **Real-world example:** A food delivery app like foodpanda could show a rider's live order list that reorders as new orders arrive. With `key={index}`, a half-typed note in the first row would jump to whichever order moved into position 0. With `key={order.id}`, each note stays with its own order.

Full detail: Chapter 16, sections 16.5 and 16.6

## 59.4 State with `useState`

- `const [value, setValue] = useState(initial)` stores data that, when changed, re-renders the component.
- State is a **snapshot**: inside one render, `value` never changes. Calling the setter schedules the next render.
- When the new value depends on the old one, use the **updater form**: `setCount((c) => c + 1)`.
- React **batches** several setter calls in the same event into one re-render.
- Update objects and arrays **immutably**: create a new object or array, never mutate the old one.
- Do not store what you can calculate. Derive totals and filtered lists during render.

```tsx
import { useState } from "react";

type Item = { id: string; name: string; priceRs: number; qty: number };

export function Cart() {
  const [items, setItems] = useState<Item[]>([]);

  function add(item: Item) {
    setItems((prev) => [...prev, item]);                         // new array
  }
  function changeQty(id: string, qty: number) {
    setItems((prev) => prev.map((i) => (i.id === id ? { ...i, qty } : i))); // new object
  }

  const total = items.reduce((sum, i) => sum + i.priceRs * i.qty, 0); // derived, not state
  return <p onClick={() => add({ id: "p1", name: "Tea", priceRs: 450, qty: 1 })}>Rs {total}</p>;
}
```

| Update | Wrong (mutates) | Right (new value) |
|---|---|---|
| Add to array | `items.push(x)` | `[...items, x]` |
| Remove | `items.splice(i, 1)` | `items.filter((x) => x.id !== id)` |
| Change one item | `items[i].qty = 2` | `items.map((x) => x.id === id ? { ...x, qty: 2 } : x)` |
| Change a field | `form.city = "Lahore"` | `{ ...form, city: "Lahore" }` |

> **Common mistake:** Calling `setCount(count + 1)` three times and expecting `+3`. All three read the same snapshot, so the result is `+1`. Use `setCount((c) => c + 1)` three times.

Full detail: Chapter 16, section 16.7

## 59.5 How rendering works

- A render is **triggered** by the first mount, a state change, or a parent re-rendering.
- React then **renders** (calls your components to get new JSX) and **commits** (applies the minimum DOM changes).
- **Reconciliation** compares the new tree with the old one. Same type at the same position keeps its state; a different type or `key` resets it.
- A parent re-render re-renders all its children by default, even with the same props, unless they are memoised.
- **StrictMode** in development renders twice and runs effects twice (mount, unmount, mount) to expose impure code.

```tsx
// Changing the key throws away the old form and its state
<PatientForm key={patientId} patientId={patientId} />
```

> **From the past:** In September 2017 the React team released **React 16**, which contained **Fiber**, a full rewrite of React's core rendering engine. The public API stayed almost the same, so most apps upgraded without code changes. Fiber split work into small units that React could pause and resume. That design is what later made concurrent features such as transitions and Suspense possible.

> **In one line:** React re-runs your components to get new JSX, compares it with the old tree, and changes only the DOM nodes that differ.

Full detail: Chapter 16, section 16.8

## 59.6 `useEffect`

- An **effect** synchronises a component with something **outside React**: a socket, a timer, a browser API, a non-React widget.
- The dependency array decides when it re-runs: no array (every render), `[]` (once after mount), `[a, b]` (when `a` or `b` change).
- Return a **cleanup** function to undo the effect: close the socket, clear the timer, abort the fetch.
- You often do **not** need an effect: derive values during render, and handle user actions in event handlers.
- `useEffectEvent` (React 19.2) reads the latest props inside an effect without making them dependencies.

```tsx
import { useEffect, useState } from "react";
import { io } from "socket.io-client";

export function LiveDeviceCount({ orgId }: { orgId: string }) {
  const [count, setCount] = useState(0);

  useEffect(() => {
    const socket = io(process.env.NEXT_PUBLIC_WS_URL!, { query: { orgId } });
    socket.on("devices:count", setCount);
    return () => {
      socket.disconnect();          // cleanup: runs before the next effect and on unmount
    };
  }, [orgId]);                       // reconnect only when the organisation changes

  return <span>{count} devices online</span>;
}
```

| You want to | Use |
|---|---|
| Compute a value from props or state | A plain variable in render (or `useMemo`) |
| Subscribe to a socket, timer or browser event | `useEffect` with cleanup |
| Fetch server data in a client app | TanStack Query (or a Server Component in Next.js) |

> **Common mistake:** Fetching in an effect without cleanup. If the user changes the search quickly, an older slow response can arrive last and overwrite the newer one. Use an `AbortController` or an `ignore` flag in the cleanup, or let TanStack Query handle it.

> **From the past:** In March 2018 **React 16.3** marked three class lifecycle methods, `componentWillMount`, `componentWillReceiveProps` and `componentWillUpdate`, as unsafe and added `UNSAFE_` versions of their names. With the coming async rendering, React might call them several times before a commit, so side effects inside them would run more than once. Teams had to move that work into `componentDidMount` and `componentDidUpdate`. Effects and StrictMode's double run come from the same rule: render may repeat, so side effects belong after the commit.

Full detail: Chapter 16, section 16.9

## 59.7 `useRef`

- `useRef(initial)` returns a box `{ current }` that survives re-renders. Changing `current` does **not** re-render.
- Use it for **DOM elements** (focus, scroll, measure) and for **values that do not affect the screen** (timer IDs, previous values).
- Do not read or write `ref.current` during render; do it in effects and event handlers.
- In React 19, `ref` is a normal prop on function components, so `forwardRef` is no longer needed.

```tsx
import { useRef } from "react";

export function SearchBox() {
  const inputRef = useRef<HTMLInputElement>(null);
  return (
    <>
      <input ref={inputRef} placeholder="Search medicines" />
      <button onClick={() => inputRef.current?.focus()}>Focus</button>
    </>
  );
}
```

> **Difference:** **`useState` vs `useRef`.** Both keep a value between renders. Changing state re-renders the component and updates the screen. Changing a ref does not re-render, so the screen does not change. Use state for anything the user sees, and a ref for DOM nodes and behind-the-scenes values such as an interval ID.

> **Remember:** Never read or write `ref.current` during render. Refs are for event handlers and effects.

Full detail: Chapter 16, section 16.10

## 59.8 `useMemo`, `useCallback`, `memo` and the React Compiler

- `useMemo(() => calc(a), [a])` caches a **calculated value** until `a` changes.
- `useCallback(fn, [deps])` caches a **function**, so its identity stays the same between renders.
- `memo(Component)` skips re-rendering a child when all its props are equal (shallow comparison).
- These only help together: `memo` on a child is useless if the parent passes a new object or function each render.
- The **React Compiler** (1.0 in 2025) inserts this memoisation automatically. In Next.js 16, set `reactCompiler: true`.
- Measure first with the React DevTools Profiler. Do not memoise everything by habit.

```tsx
import { memo, useCallback, useMemo, useState } from "react";

const Row = memo(function Row({ name, onPick }: { name: string; onPick: (n: string) => void }) {
  return <li onClick={() => onPick(name)}>{name}</li>;
});

export function Patients({ all }: { all: string[] }) {
  const [q, setQ] = useState("");
  const shown = useMemo(() => all.filter((n) => n.toLowerCase().includes(q)), [all, q]);
  const pick = useCallback((n: string) => console.log("picked", n), []);
  return (
    <>
      <input value={q} onChange={(e) => setQ(e.target.value.toLowerCase())} />
      <ul>{shown.map((n) => <Row key={n} name={n} onPick={pick} />)}</ul>
    </>
  );
}
```

> **Difference:** **`useMemo` vs `useCallback` vs `memo`.** `useMemo` caches the **result** of a function. `useCallback` caches the **function itself**; it is the same as `useMemo(() => fn, deps)`. `memo` wraps a **component** and skips its render when props are unchanged. The first two are hooks used inside a component; `memo` is used on the component from outside.

> **Looking ahead:** The React Compiler is released and supported in Vite and Next.js. Expect new projects to turn it on by default and hand-written `useMemo` and `useCallback` to become rare in new code. You will still read them in older codebases for years. Learn the rules of React (pure render, no mutation) now, because the compiler only optimises code that follows them.

> **Common mistake:** Wrapping a child in `memo` while passing it an inline object such as `style={{ color: "red" }}`. A new object is created on every render, so `memo` never skips anything.

Full detail: Chapter 16, sections 16.11 and 16.21

## 59.9 `useReducer` and `useContext`

- `useReducer(reducer, initial)` suits state with **several fields and rules**, where many events change it.
- A **reducer** is a pure function `(state, action) => newState`. Use a discriminated union for actions.
- **Context** shares a value with a whole subtree without passing props through every level (prop drilling).
- React 19: render the context directly as a provider, `<ThemeContext value={...}>`, and read it with `use(ThemeContext)` or `useContext`.
- Every consumer re-renders when the context value changes. Keep context for slow-changing values (user, theme, locale).

```tsx
import { createContext, useReducer, type ReactNode } from "react";

type State = { status: "idle" | "booked" | "cancelled"; slot: string | null };
type Action = { type: "book"; slot: string } | { type: "cancel" };

function reducer(state: State, action: Action): State {
  switch (action.type) {
    case "book":
      return { status: "booked", slot: action.slot };
    case "cancel":
      return { status: "cancelled", slot: null };
  }
}

const BookingContext = createContext<{ state: State; dispatch: (a: Action) => void } | null>(null);

export function BookingProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(reducer, { status: "idle", slot: null });
  return <BookingContext value={{ state, dispatch }}>{children}</BookingContext>;
}
// In any child: const ctx = use(BookingContext); ctx?.dispatch({ type: "cancel" });
```

> **Real-world example:** A hospital appointment screen could keep the booking flow (pick doctor, pick slot, confirm, cancel) in a reducer, because each step has rules about what may come next. The logged-in staff member and their role would sit in context, because almost every screen needs them and they rarely change.

Full detail: Chapter 16, sections 16.12 and 16.13

## 59.10 Custom hooks and the rules of hooks

- A **custom hook** is a function whose name starts with `use` and that calls other hooks. It shares **logic**, not state: each caller gets its own state.
- **Rules of hooks:** call hooks only at the top level of a component or custom hook. Never inside conditions, loops or nested functions.
- The reason: React matches hooks to their state by **call order** on every render.
- For browser data sources (online status, window size), `useSyncExternalStore` is the correct subscription hook.

```tsx
import { useEffect, useState } from "react";

export function useDebouncedValue<T>(value: T, delayMs = 300): T {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const id = setTimeout(() => setDebounced(value), delayMs);
    return () => clearTimeout(id);          // a new keystroke cancels the old timer
  }, [value, delayMs]);
  return debounced;
}
```

> **Remember:** `use` (the React 19 API) is the one exception to the rules of hooks: it may be called inside `if` blocks. Every `useXxx` hook must still run in the same order on every render.

> **From the past:** At **React Conf** in October 2018, **Sophie Alpert** and **Dan Abramov** introduced **Hooks**, and they shipped in **React 16.8** in February 2019. Before hooks, logic such as "subscribe and unsubscribe" was split across several class lifecycle methods, and sharing it needed wrapper patterns such as higher-order components. Hooks let one function hold one concern and be reused as a custom hook. The React team released an ESLint plugin with the rules of hooks at the same time, which is why breaking those rules shows up as a lint error.

Full detail: Chapter 16, section 16.14

## 59.11 Forms

- A **controlled** input takes its `value` from state and updates it on `onChange`. React is the source of truth.
- An **uncontrolled** input keeps its own value in the DOM. Read it on submit with `FormData` or a ref, and set a starting value with `defaultValue`.
- For large forms, use **React Hook Form** with a **Zod** schema through `zodResolver`.
- Validate again on the server. Client validation is for the user's comfort, not for security.

```tsx
"use client";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";

const schema = z.object({
  phone: z.string().regex(/^03\d{9}$/, "Use 03XXXXXXXXX"),
  amountRs: z.coerce.number().int().min(10).max(50000),
});
type Input = z.input<typeof schema>;
type Output = z.output<typeof schema>;

export function SendMoneyForm({ onSend }: { onSend: (v: Output) => Promise<void> }) {
  const { register, handleSubmit, formState } = useForm<Input, unknown, Output>({
    resolver: zodResolver(schema),
  });
  return (
    <form onSubmit={handleSubmit(onSend)}>
      <input {...register("phone")} inputMode="tel" />
      <input {...register("amountRs")} inputMode="numeric" />
      {formState.errors.amountRs && <p role="alert">{formState.errors.amountRs.message}</p>}
      <button disabled={formState.isSubmitting}>Send</button>
    </form>
  );
}
```

> **Difference:** **Controlled vs uncontrolled inputs.** A controlled input re-renders on every keystroke and lets you react instantly, for example to format a phone number. An uncontrolled input does not re-render while typing and is read only when needed, which is simpler and faster for big forms. React Hook Form and React 19 form actions both lean on uncontrolled inputs.

> **Common mistake:** Setting `value` without `onChange`. React then makes the input read-only and warns in the console. Use `defaultValue` for an uncontrolled input.

Full detail: Chapter 16, section 16.15

## 59.12 Server data and global state

- **Server state** (data owned by the API) and **client state** (UI choices such as an open modal) are different problems.
- **TanStack Query** handles server state: caching by `queryKey`, loading and error states, retries, refetching and invalidation.
- Use `useMutation` to change data, then `invalidateQueries` so lists refetch.
- For client state shared by many components, use **Zustand** for small apps or **Redux Toolkit** for large teams with strict rules.

```tsx
"use client";
import { useQuery } from "@tanstack/react-query";

type Ride = { id: string; status: string };

export function useRides(city: string) {
  return useQuery({
    queryKey: ["rides", city],                       // the cache key; changes refetch
    queryFn: async (): Promise<Ride[]> => {
      const res = await fetch(`/api/rides?city=${encodeURIComponent(city)}`);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return res.json();
    },
    staleTime: 30_000,                               // fresh for 30 seconds
  });
}
```

| Kind of state | Example | Tool |
|---|---|---|
| Local UI | Is this dropdown open? | `useState` |
| Complex local | Multi-step checkout | `useReducer` |
| Shared, rarely changes | Logged-in user, theme | Context |
| Shared, changes often | Cart, map filters | Zustand or Redux Toolkit |
| Server data | Orders, rides, donors | TanStack Query or Server Components |
| In the URL | Search text, page, sort | `searchParams` |

> **From the past:** At Facebook's F8 conference in 2014, engineer **Jing Chen** presented **Flux**, the data-flow pattern Facebook used with React. She described a stubborn bug: the chat unread count kept showing messages the user had already read, because several parts of the page updated shared data in different ways. Flux made data flow in one direction through a single dispatcher. The idea led to Redux in 2015, and it still explains why reducers and one-way data flow make state bugs easier to find.

Full detail: Chapter 16, sections 16.16 and 16.17

## 59.13 React 19: Actions, `useOptimistic` and `use`

- An **Action** is an async function run inside a transition. React tracks its pending state, errors and form reset for you.
- `<form action={fn}>` calls `fn(formData)` on submit. The form fields reset after success.
- `useActionState(fn, initial)` returns `[state, formAction, isPending]`. The action receives `(prevState, formData)`.
- `useFormStatus()` gives a child button the `pending` state of its parent form.
- `useOptimistic` shows the expected result at once and rolls back if the action fails.
- `use(promise)` reads a promise inside `<Suspense>`. `use(Context)` reads a context, even inside an `if`.

```tsx
"use client";
import { useActionState } from "react";

type State = { error: string | null };

async function enrol(_prev: State, formData: FormData): Promise<State> {
  const res = await fetch("/api/enrolments", { method: "POST", body: formData });
  return res.ok ? { error: null } : { error: "Course is full" };
}

export function EnrolForm({ courseId }: { courseId: string }) {
  const [state, formAction, isPending] = useActionState(enrol, { error: null });
  return (
    <form action={formAction}>
      <input type="hidden" name="courseId" value={courseId} />
      <button disabled={isPending}>{isPending ? "Enrolling…" : "Enrol"}</button>
      {state.error && <p role="alert">{state.error}</p>}
    </form>
  );
}
```

> **Real-world example:** A university LMS could use this exact form for course enrolment. `isPending` disables the button so a nervous student cannot enrol twice by double-clicking. `useOptimistic` could show "Enrolled" immediately on a fast course list, and switch back with an error message if the seat was taken by someone else a moment earlier.

> **In one line:** React 19 Actions turn "submit, show pending, show error, update UI" into built-in features instead of hand-written loading flags.

> **Looking ahead:** Next.js and React Router already build their form features on React Actions. Expect more forms to be plain `<form action>` with server functions and fewer hand-written `onSubmit` handlers with manual loading flags. Learn how a plain HTML form submits data, because Actions are built directly on it.

> **Remember:** `useActionState` passes `(prevState, formData)` to the action, while a plain `<form action={fn}>` passes only `formData`.

Full detail: Chapter 16, section 16.18

## 59.14 Error boundaries and Suspense

- An **error boundary** catches errors thrown while rendering its children and shows a fallback. It must be a class component, or use the `react-error-boundary` package.
- Error boundaries do **not** catch errors in event handlers or in async code after render. Handle those with `try/catch`.
- `<Suspense fallback={...}>` shows the fallback while a child is waiting: a lazy component, `use(promise)`, or streamed server data.
- Place boundaries around **independent parts** of a page so one slow or broken widget does not blank the whole screen.

```tsx
import { lazy, Suspense } from "react";
import { ErrorBoundary } from "react-error-boundary";

const SalesChart = lazy(() => import("./SalesChart"));   // code-split: loaded on demand

export function Dashboard() {
  return (
    <ErrorBoundary fallback={<p>Chart failed to load.</p>}>
      <Suspense fallback={<p>Loading chart…</p>}>
        <SalesChart />
      </Suspense>
    </ErrorBoundary>
  );
}
```

> **Remember:** Suspense handles **waiting**, error boundaries handle **failing**. Put the error boundary outside the Suspense boundary so it catches errors from both loading and rendering.

Full detail: Chapter 16, section 16.20

## 59.15 Next.js App Router files

- **Folders are URL segments.** A folder becomes a public route only when it has `page.tsx` (or `route.ts`).
- `layout.tsx` wraps a segment and its children and **keeps its state** across navigation. The root layout must render `html` and `body`.
- `loading.tsx` is an automatic Suspense boundary. `error.tsx` is an automatic error boundary and must be a Client Component.
- `not-found.tsx` renders for `notFound()` and unknown URLs. `global-error.tsx` catches errors in the root layout.
- In Next.js 16.3 and later `error.tsx` receives `retry()`. Older versions receive `reset()`.

| File | Role | Default |
|---|---|---|
| `page.tsx` | The route's own UI | Server |
| `layout.tsx` | Shared UI that persists | Server |
| `template.tsx` | Shared UI that re-mounts on every navigation | Server |
| `loading.tsx` | Instant loading UI (Suspense) | Server |
| `error.tsx` | Error UI (error boundary) | Client (required) |
| `not-found.tsx` | 404 UI | Server |
| `route.ts` | HTTP endpoint, no UI | Server only |
| `default.tsx` | Fallback for a parallel route slot | Server |

> **Common mistake:** Expecting `error.tsx` to catch an error thrown by the `layout.tsx` in the same folder. The boundary sits **inside** the layout, so it cannot. The error goes to the parent segment's `error.tsx`, or to `global-error.tsx` for the root layout.

Full detail: Chapter 17, section 17.3

## 59.16 Routing

- `[id]` is a **dynamic segment**, `[...slug]` is catch-all, `[[...slug]]` is optional catch-all.
- Since Next.js 15, `params` and `searchParams` are **Promises**. `await` them in Server Components, or call `use(params)` in Client Components.
- `PageProps<"/medicines/[id]">` and `LayoutProps<"/">` are generated global types for your routes.
- `(group)` folders organise routes without changing the URL. `_private` folders are never routes.
- `generateStaticParams` lists the dynamic pages to prerender at build time.
- Navigate with `<Link>` (prefetched), `useRouter()` from `next/navigation` (client) or `redirect()` (server).

```tsx
// src/app/orders/[id]/page.tsx
import { notFound } from "next/navigation";
import { getOrder } from "@/lib/api";

export default async function OrderPage({ params }: PageProps<"/orders/[id]">) {
  const { id } = await params;               // params is a Promise
  const order = await getOrder(id);
  if (!order) notFound();                    // shows not-found.tsx
  return <h1>Order {order.id}: {order.status}</h1>;
}
```

> **Common mistake:** Importing `useRouter` from `next/router` inside `app/`. That is the Pages Router hook and throws "NextRouter was not mounted". In the App Router, import `useRouter`, `usePathname` and `useSearchParams` from `next/navigation`.

Full detail: Chapter 17, sections 17.4 and 17.5

## 59.17 Server Components and Client Components

- In the App Router every component is a **Server Component** by default. It can be `async`, read the database or secrets, and sends **no JavaScript** to the browser.
- `"use client"` at the top of a file marks a **boundary**. That file and everything it imports also run in the browser and are hydrated.
- Only Client Components can use state, effects, event handlers and browser APIs.
- Props crossing the boundary must be **serialisable**. Functions are not allowed, except Server Functions.
- A Client Component cannot import a Server Component, but it can receive one as `children`.
- Push `"use client"` down to the leaves (a button, a map). Add `import "server-only"` to modules with secrets.

```tsx
// app/products/page.tsx  (Server Component)
import { AddToCart } from "./AddToCart";

export default async function ProductsPage() {
  const res = await fetch(`${process.env.API_URL}/products`);
  const products: { id: string; name: string }[] = await res.json();
  return products.map((p) => (
    <div key={p.id}>{p.name} <AddToCart productId={p.id} /></div>
  ));
}
```

```tsx
// app/products/AddToCart.tsx  (Client Component: only this ships JS)
"use client";
import { useState } from "react";

export function AddToCart({ productId }: { productId: string }) {
  const [added, setAdded] = useState(false);
  return <button onClick={() => setAdded(true)}>{added ? "Added" : `Add ${productId}`}</button>;
}
```

> **Difference:** **Server Components vs SSR.** SSR renders Client Components to HTML on the server for a fast first paint, then sends all their JavaScript so the browser can hydrate them. Server Components are never hydrated and send no JavaScript at all, only their rendered output. A Next.js page uses both: Server Components for data and static UI, and SSR for the first HTML of the Client Components inside them.

> **In one line:** Server Components fetch and render on the server with zero JavaScript, and `"use client"` marks the interactive islands that ship to the browser.

> **Looking ahead:** Server Components started in Next.js, and other React frameworks such as React Router have been adding support. Expect "what runs where" to become a normal design question in any React framework, not only in Next.js. Learn the serialisation rules at the boundary now, because they are the same everywhere.

> **Common mistake:** Passing a normal function, such as `onSelect={handle}`, from a Server Component to a Client Component. Functions cannot be serialised, so the build fails. Pass data, or a Server Function.

Full detail: Chapter 16, section 16.19, and Chapter 17, section 17.6

## 59.18 Rendering strategies

- **CSR** renders in the browser, **SSG** at build time, **SSR** on every request, **ISR** at build and then regenerated in the background.
- **Streaming** sends HTML in chunks as each Suspense boundary finishes.
- **Partial Prerendering (PPR)** serves a static shell from a CDN and streams the dynamic holes per request.
- A route becomes dynamic when it reads `cookies()`, `headers()`, `searchParams`, `connection()` or uncached data.
- Check the `next build` output: `○` static, `◐` partial prerender, `ƒ` dynamic.

| Strategy | HTML made | Freshness | Good for |
|---|---|---|---|
| CSR | In the browser | Live | Private dashboards |
| SSG | At build | Until next deploy | Portfolio, docs |
| SSR | Every request | Always fresh | Personal pages, search |
| ISR | Build, then regenerated | Minutes old | Product and blog pages |
| PPR | Shell at build, holes per request | Mixed | Most real pages |

```text
Route (app)
┌ ○ /about              static, built once
├ ◐ /search             static shell + streamed results
└ ƒ /api/health         dynamic, runs on every request
```

> **Difference:** **SSG vs SSR vs ISR.** SSG renders once at build: fastest, but frozen until the next deploy. SSR renders for every visitor: always fresh, but each visitor waits for the server. ISR serves a static copy and refreshes it in the background after a time or an event, so it is almost as fast as SSG and almost as fresh as SSR.

> **From the past:** In October 2016 the company **ZEIT**, led by **Guillermo Rauch**, released **Next.js** as an open-source framework for server-rendered React. At the time most React apps were client-rendered and needed a long hand-written webpack setup. Next.js offered file-based routing and server rendering with almost no configuration. ZEIT renamed itself **Vercel** in 2020, and the same goal, sensible defaults for rendering, still drives the App Router.

> **Remember:** Reading `cookies()`, `headers()` or `searchParams` makes that part dynamic. With Cache Components it must sit inside `<Suspense>`.

Full detail: Chapter 17, section 17.7

## 59.19 Data fetching and caching

- In a Server Component, simply `await` the data. No `useEffect`, no API key in the browser.
- Start independent requests together with `Promise.all`, or put them in separate Suspense boundaries, to avoid **waterfalls**.
- React `cache(fn)` deduplicates calls **within one request**, for example from `generateMetadata` and the page.
- With **Cache Components** (`cacheComponents: true`), caching is opt-in: `"use cache"` plus `cacheLife` and `cacheTag`.
- After a change, `updateTag(tag)` (Server Actions only) expires at once; `revalidateTag(tag, "max")` refreshes in the background.
- A cached function cannot call `cookies()` or `headers()`. Read them outside and pass the values in as arguments.

```typescript
// src/lib/catalogue.ts
import "server-only";
import { cacheLife, cacheTag } from "next/cache";

export async function getProduct(id: string) {
  "use cache";                                   // `id` becomes part of the cache key
  cacheLife("hours");
  cacheTag("products", `product-${id}`);
  const res = await fetch(`${process.env.API_URL}/products/${encodeURIComponent(id)}`);
  if (!res.ok) throw new Error(`API error ${res.status}`);
  return (await res.json()) as { id: string; name: string; priceRs: number };
}
```

| Previous model (Next.js 15) | Cache Components (Next.js 16) |
|---|---|
| `fetch(url, { next: { revalidate: 60 } })` | `"use cache"` + `cacheLife(...)` |
| `fetch(url, { next: { tags: ["x"] } })` | `cacheTag("x")` |
| `export const revalidate = 3600` | `"use cache"` + `cacheLife("hours")` |
| `export const dynamic = "force-dynamic"` | Nothing: uncached code is dynamic; wrap it in Suspense |
| `unstable_cache(fn, keys, opts)` | `"use cache"` inside `fn` |

> **Real-world example:** An online store like Daraz could cache each product page with `cacheTag("product-123")`, so millions of visitors get it from the cache. When a seller changes the price, the backend calls a webhook that runs `revalidateTag("product-123", "max")`. The stock count and the cart, which are per user, stay outside the cache and stream in per request.

> **Looking ahead:** Cache Components is opt-in today, and the older `revalidate` options still work. Expect declared caching with a static shell and streamed dynamic parts to become the normal style for new Next.js apps. For each piece of data, practise answering three questions: is it public or per user, how stale may it be, and which event should refresh it.

> **Common mistake:** Writing independent `await` calls one after another. Three 200 ms requests then take 600 ms. Use `Promise.all`.

Full detail: Chapter 17, section 17.8

## 59.20 Server Actions

- A **Server Function** is an async function marked `"use server"`. It runs on the server but client code calls it like a normal function.
- Used to change data, usually from `<form action={...}>`, it is called a **Server Action**. Next.js sends the POST request for you.
- Pair it with `useActionState` for returned errors and pending state.
- After the change, call `updateTag`, `revalidateTag` or `revalidatePath`, then optionally `redirect()`.
- An action is a **public endpoint**. Validate with Zod, check the session and check ownership inside every action.

```typescript
// app/wallet/actions.ts
"use server";
import { updateTag } from "next/cache";
import { z } from "zod";
import { verifySession } from "@/lib/session";

const schema = z.object({ to: z.string().regex(/^03\d{9}$/), amountRs: z.coerce.number().positive() });

export async function sendMoney(_prev: { error: string | null }, formData: FormData) {
  const session = await verifySession();                     // who is calling?
  const parsed = schema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: "Check the phone number and amount" };
  const res = await fetch(`${process.env.API_URL}/transfers`, {
    method: "POST",
    headers: { "Content-Type": "application/json", "x-user-id": session.userId },
    body: JSON.stringify(parsed.data),
  });
  if (!res.ok) return { error: "Transfer failed" };
  updateTag(`balance-${session.userId}`);                    // the user sees the new balance
  return { error: null };
}
```

> **Real-world example:** A payments app like JazzCash or Easypaisa could use a Server Action for "send money" on its web portal. The form works even before JavaScript loads, and the pending state stops double submission. The action must still check the session and the sender's balance in the backend, because anyone can POST to the action directly with any amount.

> **Common mistake:** Calling `redirect()` inside `try`. `redirect()` and `notFound()` work by throwing a special error, and your `catch` swallows it. Call them after the `try/catch`, or rethrow with `unstable_rethrow(error)`.

> **In one line:** Server Actions are `"use server"` functions that forms call like local functions, running on the server to validate, authorise, mutate and refresh the cache.

Full detail: Chapter 17, section 17.9

## 59.21 Route Handlers, Proxy and authentication

- `route.ts` exports functions named after HTTP methods (`GET`, `POST` ...) using the Web `Request` and `Response` APIs.
- Use Route Handlers for URLs that **others** call: webhooks, OAuth callbacks, feeds, a third party. Your own forms should use Server Actions.
- **Proxy** (`proxy.ts`, called `middleware.ts` before Next.js 16) runs before routes to redirect, rewrite or add headers.
- Always give Proxy a `matcher`. Keep it to fast, **optimistic** checks such as "is there a session cookie?".
- The **real** check lives in a `server-only` data access layer (`verifySession`) called where data is read or changed.

```typescript
// src/proxy.ts
import { NextResponse, type NextRequest } from "next/server";

export function proxy(request: NextRequest) {
  if (!request.cookies.has("session")) {
    return NextResponse.redirect(new URL("/login", request.url));
  }
  return NextResponse.next();
}

export const config = { matcher: ["/dashboard/:path*"] };
```

> **Difference:** **Server Action vs Route Handler vs NestJS endpoint.** A Server Action is for your own Next.js UI to change data, with forms and cache updates built in. A Route Handler is a normal URL that anyone can call, such as a payment webhook. A NestJS endpoint is the real backend shared by the website and the Flutter app. In your stack, actions and handlers are thin layers that call NestJS.

> **Warning:** Never make Proxy the only authorisation check. A wrong matcher or a moved route skips it, and Server Actions may not pass through the matcher you expect. Check the session again in every Server Component, Server Action and Route Handler that touches private data, and again in NestJS.

> **Looking ahead:** The rename from middleware to Proxy shows the direction: a thin, fast layer in front of the app, with real logic next to the data. Expect auth libraries to follow the same split of optimistic check plus data access layer. Learn the pattern, not one library's API.

> **Common mistake:** A Proxy with no `matcher` runs for every request, including `/_next/static` files, and can redirect CSS and images to the login page.

Full detail: Chapter 17, sections 17.10, 17.11 and 17.15

## 59.22 Metadata, built-in components and environment variables

- Export `metadata` (static) or `generateMetadata` (dynamic) from a page or layout. `sitemap.ts`, `robots.ts` and `opengraph-image.tsx` generate SEO files.
- `next/image` resizes, lazy-loads and prevents layout shift. Give `width` and `height`, or `fill` with a sized parent.
- `next/font` self-hosts fonts at build time, so there is no request to Google and no layout shift.
- Only variables starting with `NEXT_PUBLIC_` reach the browser, and they are **inlined at build time**.
- A **hydration mismatch** happens when server HTML differs from the first client render. Common causes: `Date.now()`, `Math.random()`, `window` checks during render, and invalid HTML nesting.

```tsx
import type { Metadata } from "next";

export async function generateMetadata({ params }: PageProps<"/doctors/[id]">): Promise<Metadata> {
  const { id } = await params;
  return { title: `Doctor ${id}`, description: "Book an appointment online." };
}
```

> **Common mistake:** Putting an API secret in `NEXT_PUBLIC_API_KEY` "so the client can use it". Everything with that prefix is copied into the JavaScript bundle and anyone can read it. Keep secrets in unprefixed variables and use them only in Server Components, Server Actions and Route Handlers.

Full detail: Chapter 17, sections 17.12, 17.13, 17.14 and 17.21

## React and Next.js cheat sheet

| Goal | Code |
|---|---|
| State / updater | `const [v, setV] = useState(0)` · `setV((p) => p + 1)` |
| Effect with cleanup | `useEffect(() => { const s = sub(); return () => s.off(); }, [dep])` |
| DOM ref | `const r = useRef<HTMLInputElement>(null)`; `r.current?.focus()` |
| Memoise | `useMemo(() => calc(a), [a])` · `useCallback(fn, [d])` · `memo(Comp)` |
| Reducer / context | `useReducer(reducer, init)` · `<Ctx value={v}>` · `use(Ctx)` |
| Form action | `const [state, action, pending] = useActionState(fn, init)` |
| Lazy + Suspense | `lazy(() => import("./Chart"))` inside `<Suspense fallback={...}>` |
| Server data (client) | `useQuery({ queryKey: ["k", p], queryFn })` |
| New Next.js app | `npx create-next-app@latest my-app` |
| Page / layout | `app/x/page.tsx` · `app/x/layout.tsx` |
| Dynamic route | `app/orders/[id]/page.tsx`; `const { id } = await params` |
| Client Component | `"use client"` as the first line |
| Keep on server | `import "server-only"` |
| Cache data | `"use cache"; cacheLife("hours"); cacheTag("t")` |
| Invalidate | `updateTag("t")` (action) · `revalidateTag("t", "max")` · `revalidatePath("/x")` |
| Server Action | `"use server"` file; `<form action={action}>` |
| API endpoint | `app/api/x/route.ts` with `export async function GET(req)` |
| Proxy | `proxy.ts` exporting `proxy(request)` and `config.matcher` |
| Server redirect / 404 | `redirect("/login")` · `notFound()` from `next/navigation` |
| Client navigation | `<Link href="/x">` · `useRouter().push("/x")` |
| Build and check | `npm run build` and read `○ ◐ ƒ` per route |

## Chapter summary

- React describes the UI as a pure function of state. Props come in, state lives inside, and every change triggers render and commit.
- State is a snapshot. Use the updater form for values based on the old value, update immutably and derive what you can.
- Effects are for syncing with outside systems and need cleanup. Many effects in real code should be plain calculations or event handlers.
- Refs hold values that do not affect the screen. `useMemo`, `useCallback` and `memo` remove wasted work, and the React Compiler can add them for you.
- `useReducer` suits state with rules, context removes prop drilling, and custom hooks share logic under the rules of hooks.
- React 19 Actions, `useActionState`, `useOptimistic` and `use` make async forms and data first-class.
- In the App Router, folders are routes, special files handle layouts, loading, errors and 404s, and `params` must be awaited.
- Server Components are the default and send no JavaScript; `"use client"` marks interactive leaves.
- Next.js prerenders a static shell and streams dynamic parts. Cache Components makes caching explicit with `"use cache"`, `cacheLife` and `cacheTag`.
- Server Actions handle your own mutations, Route Handlers serve outside callers, and Proxy does only fast optimistic checks. Every action and handler re-checks the session.

## Key terms

| Term | Simple meaning |
|---|---|
| Reconciliation | Comparing new and old trees to find the smallest DOM change |
| Action | An async function React runs in a transition, with pending state |
| Server Component | A component that runs only on the server and ships no JS |
| Client Component | A component marked `"use client"` that runs in the browser too |
| Hydration | Attaching event handlers to server-rendered HTML in the browser |
| Partial Prerendering | A static shell at build with dynamic parts streamed per request |
| Cache Components | Next.js 16 mode where caching is declared with `"use cache"` |
| Server Action | A `"use server"` function used to change data, often from a form |
| Route Handler | A `route.ts` HTTP endpoint inside a Next.js app |
| Proxy | Code in `proxy.ts` that runs before routes (formerly middleware) |

## Exercises

1. Write a `Counter` with a button that adds 3 per click using three setter calls. Make it work correctly, then explain why `setCount(count + 1)` three times fails.
2. Rewrite a component that stores `fullName` in state and syncs it with `useEffect` from `firstName` and `lastName`, so it derives the value instead.
3. Create a hospital booking reducer with the actions `pickDoctor`, `pickSlot`, `confirm` and `cancel`, typed as a discriminated union. Reject `confirm` when no slot is chosen.
4. Build a Next.js route `/orders/[id]` that awaits `params`, calls `notFound()` for unknown IDs and has its own `loading.tsx` and `error.tsx`.
5. Split a product page into a Server Component that fetches data and a small `"use client"` `AddToCart` button. Run `npm run build` and record which routes show `○`, `◐` or `ƒ`.
6. Enable `cacheComponents`, cache a `getProduct(id)` function with `cacheLife("hours")` and `cacheTag`, and add a Route Handler webhook protected by a secret that calls `revalidateTag`.
7. Write a Server Action for an LMS enrolment form with Zod validation, `verifySession`, `useActionState` and `updateTag`. Then call the action with `curl` without logging in and confirm it is rejected.
8. Add a `proxy.ts` that redirects logged-out users away from `/dashboard`, with a matcher. Then explain in writing why the dashboard page still calls `verifySession`.

## Interview questions

> **Interview:** What happens when you call a state setter in React?

The setter does not change the variable in the current render. It queues an update and asks React to render the component again. React batches updates from the same event, calls the component with the new state, compares the new JSX with the old tree during reconciliation and commits only the DOM changes that differ. Because each render sees a fixed snapshot, an update based on the old value should use the updater form, `setCount((c) => c + 1)`.

> **Interview:** Why do list items need keys, and why is the index a poor key?

Keys tell React which item is which between renders, so it can keep each item's state and DOM node and move them instead of rebuilding them. If you use the index and the list is sorted, filtered or has items inserted, a different item ends up at each index. React then gives the old item's state, such as typed text or a checked box, to the wrong row. A stable ID from the data, such as an order ID, keeps state attached to the correct item.

> **Interview:** When should you use `useEffect`, and when should you not?

Use an effect to synchronise with a system outside React: a WebSocket, a timer, a browser event listener or a non-React widget, with a cleanup function that undoes it. Do not use an effect to compute values from props or state; calculate them during render instead. Do not use one to respond to a user action; put that logic in the event handler. For data fetching, prefer TanStack Query on the client or a Server Component in Next.js, because hand-written fetch effects need careful handling of races and cleanup.

> **Interview:** Explain the difference between `useMemo`, `useCallback` and `memo`.

`useMemo` caches the result of a calculation until its dependencies change. `useCallback` caches a function so it keeps the same identity between renders. `memo` wraps a component and skips its render when its props are shallowly equal. They usually work together: `memo` on a child only helps if the parent passes stable props, which is what `useCallback` and `useMemo` provide. Use them after measuring with the Profiler, or turn on the React Compiler, which inserts them automatically where safe.

> **Interview:** What are the rules of hooks and why do they exist?

Hooks may only be called at the top level of a function component or a custom hook, never inside conditions, loops or nested functions, and never from normal functions. React does not identify hooks by name. It stores their state in a list and matches each call to its slot by call order. If a condition skips a hook on one render, every later hook reads the wrong state. The ESLint rules of hooks plugin catches violations. React 19's `use` is the one API that may be called conditionally.

> **Interview:** What is the difference between Server Components and server-side rendering?

Server-side rendering turns components into HTML on the server for a fast first paint, but all of those components' JavaScript is still sent to the browser and hydrated. Server Components run only on the server and are never hydrated; the browser receives their rendered output and none of their code. In Next.js both happen together. Server Components handle data and static UI with zero JavaScript, while Client Components inside them are server-rendered to HTML and then hydrated.

> **Interview:** How do you decide which components need `"use client"`?

A component needs to be a Client Component if it uses state, effects, event handlers, refs to DOM nodes or browser APIs such as `window` or geolocation. Everything else should stay a Server Component. Put `"use client"` as low in the tree as possible, on leaves like a button, a map or a form, because the directive pulls the file and all its imports into the browser bundle. Server Components can still be passed to Client Components as `children`.

> **Interview:** Explain SSG, SSR, ISR and Partial Prerendering.

SSG builds HTML once at build time, so it is fast but fixed until the next deploy. SSR builds HTML on every request, so it is fresh but each visitor waits. ISR serves a static page and regenerates it in the background after a time limit or on demand, giving near-static speed with near-fresh data. Partial Prerendering mixes them in one route: a static shell is built ahead and served from a CDN, and the parts inside Suspense that need request data are streamed in per request. In Next.js 16 with Cache Components, every route works this way.

> **Interview:** How does caching work in Next.js 16, and how do you invalidate it?

With Cache Components enabled, nothing is cached unless you say so. You add `"use cache"` to an async function or component, set its lifetime with `cacheLife`, and label it with `cacheTag`. The arguments become part of the cache key. After a change, a Server Action can call `updateTag` to expire the entry immediately, so the user reads their own write. A webhook or Route Handler can call `revalidateTag(tag, "max")`, which serves the stale copy while it refreshes in the background. Per-user data such as cookies must be read outside the cached function and passed in.

> **Interview:** Are Server Actions secure by default?

No. A Server Action becomes a public POST endpoint, and anyone who finds its ID can call it with any data, even if the button is hidden. Next.js handles the transport, not your business rules. Inside every action, validate the input with a schema such as Zod, verify the session, and check that the user may change that specific record. Keep `next` and `react` updated, because flaws in the underlying protocol have been found and patched before.

> **Interview:** What is Proxy in Next.js 16, and what should it not be used for?

Proxy is the `proxy.ts` file, called `middleware.ts` before Next.js 16, that runs before a request reaches a route. It is good for fast redirects, rewrites, A/B tests and headers, limited by a `matcher`. It should not be the only authorisation check, because a wrong matcher or a moved route skips it. It should also not run slow database queries or try to cache data. The real permission check belongs in a data access layer called from Server Components, Server Actions, Route Handlers and the backend.

> **Interview:** What causes a hydration mismatch, and how do you fix it?

A hydration mismatch happens when the HTML rendered on the server differs from what React renders on the first client pass. Common causes are values that differ between the two, such as `Date.now()`, `Math.random()`, the user's locale or time zone, and checks of `window` during render. Invalid HTML nesting, such as a `div` inside a `p`, and browser extensions that change the DOM also cause it. Fix it by making the first render identical: move browser-only values into an effect, pass a fixed value from the server, or load the component with `next/dynamic` and `ssr: false` from a Client Component.
