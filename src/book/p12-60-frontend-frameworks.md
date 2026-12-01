# Chapter 60: More Frontend Frameworks: Vue, Nuxt, Angular, Svelte and Astro

React and Next.js are your main frontend tools, and Chapters 16 and 17 taught them in depth. They are the most common choice in job adverts, but they are not the only one. A bank in Karachi may run its internet banking on **Angular**. A Chinese or European startup may build its whole product in **Vue** and **Nuxt**. A newsroom may publish interactive charts with **Svelte**. A documentation team may move its site to **Astro** because pages load faster. As a freelancer you will meet all of these, often in a codebase you did not choose.

The good news is that these frameworks solve the same problems as React. Every one of them splits the screen into **components**, keeps **state**, updates the page when the state changes, maps URLs to pages, fetches data, handles forms and builds a bundle for production. Once you see these shared ideas, a new framework is mostly new syntax plus a few new rules. The differences that matter are in **how** each one tracks changes (its reactivity model), how much it decides for you, and how much JavaScript it sends to the browser.

This chapter teaches five frameworks one after another, in the same order each time: the problem it solved, setup, components, reactivity, state, routing, data fetching, forms, testing, and build and deploy. Every section builds the same small feature, a product list with a cart for an online store, so you can compare like with like. The chapter then compares all of them with React and Next.js, gives you a guide for choosing, and ends with a complete mini store in Nuxt with an Astro marketing site in front of it.

**What you will learn in this chapter**

- The ideas every modern frontend framework shares, and the three places where they really differ
- **Vue 3** with the Composition API: single-file components, `ref`, `reactive`, `computed`, `watch`, props, emits, `defineModel`, slots, composables, Pinia and Vue Router
- **Nuxt 4**: the `app/` directory, file-based routing, `useFetch`, server routes with Nitro, `useState`, route middleware, route rules and SEO
- **Angular**: standalone components, the new control flow (`@if`, `@for`, `@defer`), signals, `input()` and `output()`, dependency injection, the router, `httpResource` and Signal Forms
- **Svelte 5** runes (`$state`, `$derived`, `$effect`, `$props`) and **SvelteKit 3**: routing, `load` functions, form actions and adapters
- **Astro**: `.astro` components, islands and client directives, server islands, content collections, actions and on-demand rendering
- How to test each framework with Vitest, and how to build and deploy each one
- A side-by-side comparison with React and Next.js, and a guide for choosing
- A complete mini store built with Nuxt and an Astro landing site

> **Analogy:** Think of five ways to furnish a new flat. **React** is a big hardware shop: it sells excellent tools and parts, but you choose every piece yourself, from the router to the form library. **Angular** is a full-service interior company: it arrives with a fixed plan, its own tools, its own rules and a thick manual, and every flat it furnishes looks organised in the same way. **Vue** is a well-designed furniture kit: the parts fit together, the instructions are friendly, and you can add official extras when you need them. **Svelte** is a factory that builds the furniture before delivery: what arrives is already assembled, so there are no tools left in the flat. **Astro** is a printed catalogue with a few interactive pages glued in: most of it is paper (plain HTML), and only the order form needs batteries (JavaScript). We will come back to these five flats throughout the chapter.

## 60.1 What every frontend framework shares

### The same five jobs

Strip away the syntax and every framework in this chapter does five jobs:

1. **Components.** Split the screen into reusable pieces with their own markup, logic and styles.
2. **Reactivity.** Keep state in variables and update the DOM when the state changes, without you writing `document.querySelector` by hand.
3. **Routing.** Map a URL such as `/products/42` to a page, and change pages without a full reload.
4. **Data.** Fetch data from an API (your NestJS or FastAPI backend), show loading and error states, and cache results.
5. **Build.** Turn your source files into small, optimised files for the browser, and optionally render HTML on the server.

The first two jobs belong to the **UI framework** (React, Vue, Angular, Svelte). The last three are often handled by a **meta-framework** built on top of it. A meta-framework adds file-based routing, server rendering, server routes and a production build. Next.js is the meta-framework for React. Each UI framework in this chapter has its own.

| UI framework | Meta-framework | Created by | Language of templates |
|---|---|---|---|
| React | Next.js | Meta / Vercel | JSX (JavaScript with tags) |
| Vue | Nuxt | Evan You and the Vue team / NuxtLabs | HTML-based templates (`.vue` files) |
| Angular | Angular itself (router, SSR built in) | Google | HTML-based templates with control-flow blocks |
| Svelte | SvelteKit | Rich Harris and the Svelte team | HTML-based templates (`.svelte` files) |
| Any of them | Astro | The Astro team (now at Cloudflare) | `.astro` files, HTML with a JavaScript header |

Angular is the odd one out. It has always shipped its router, HTTP client, forms and server rendering in the same project, so it does not need a separate meta-framework.

### Where they really differ

Three questions explain most of the differences:

- **How does it know what changed?** React re-runs your whole component function and compares a new virtual DOM with the old one. Vue, Angular (with signals) and Svelte 5 track exactly which piece of state each part of the page reads, so they update only that part. This is called **fine-grained reactivity**.
- **How much does it decide for you?** Angular decides almost everything. Vue and Svelte decide a lot but stay flexible. React decides very little.
- **How much JavaScript reaches the browser?** A classic single-page app (SPA) sends the whole app. Server rendering sends HTML first and then **hydrates** it, which means the browser downloads the JavaScript again and attaches event handlers to the existing HTML. Astro sends almost no JavaScript, only for the few interactive parts.

> **Difference:** **Virtual DOM diffing vs fine-grained reactivity.** With a virtual DOM (React), a state change re-runs the component function, builds a new tree of plain objects, compares it with the previous tree and patches the real DOM where they differ. With fine-grained reactivity (Vue's `ref`, Angular signals, Svelte runes), each piece of state keeps a list of the exact places that read it. When the state changes, only those places update. The virtual DOM is simpler to reason about because "the function just runs again". Fine-grained reactivity does less work per update and needs no `useMemo` or `useCallback`, but you must understand which values are reactive and which are plain.

### The running example: a mini store

Every framework section builds the same feature against the same small REST API, so you can compare them fairly. The API could be your NestJS backend from Chapter 23. These are the shared TypeScript types:

```typescript
// shared/types.ts  (the same shapes in every framework)
export interface Product {
  id: number;
  name: string;
  price: number;      // in rupees, whole numbers to avoid float rounding
  imageUrl: string;
  inStock: boolean;
}

export interface CartItem {
  product: Product;
  quantity: number;
}

export interface OrderRequest {
  name: string;
  phone: string;      // e.g. 03001234567
  address: string;
  items: { productId: number; quantity: number }[];
}
```

The API has three endpoints:

```text
GET  /api/products?q=kurta    list products, optional search text
GET  /api/products/:id        one product, 404 if missing
POST /api/orders              place an order, returns { orderId }
```

In each framework we will build a `ProductCard` component, a cart with a live item count and total, a product list page with search, a product detail page at `/products/:id`, and a checkout form with validation.

> **In one line:** All modern frontend frameworks do the same five jobs (components, reactivity, routing, data and build); they differ mainly in how they track changes, how much they decide for you and how much JavaScript they ship.

## 60.2 Vue 3 and the Composition API

> **The problem it solved:** In 2013 **Evan You** was working at Google Creative Lab, building interactive prototypes with **AngularJS**. He liked its data binding (change a variable and the page updates) but found the framework heavy for small projects. He asked himself what would happen if he kept only the part he liked. The result was **Vue**, which he released in February 2014 as a light, approachable library: you could add one `script` tag to an existing page and make part of it reactive, then grow into a full single-page app. Vue 2 (2016) added a virtual DOM and server rendering. **Vue 3**, released in September 2020, was a rewrite in TypeScript with a faster reactivity system based on JavaScript **Proxies** and a new way to organise component logic, the **Composition API**. Vue is maintained by an independent team funded by sponsors rather than by one large company.

### Creating a Vue project

The official scaffolding tool is `create-vue`, which sets up a project on **Vite**, the fast build tool you met in Chapter 16. It asks which extras you want.

```bash
# Create a project. Answer yes to TypeScript, Router, Pinia, Vitest and ESLint.
npm create vue@latest mini-store-vue
cd mini-store-vue
npm install
npm run dev          # dev server at http://localhost:5173
```

The project looks like this:

```text
mini-store-vue/
├── index.html              the single HTML page; Vite injects the app
├── package.json            scripts: dev, build, preview, test:unit
├── vite.config.ts          Vite plugins (vue) and the @ alias to src/
├── tsconfig.json           TypeScript settings, split into app and node
└── src/
    ├── main.ts             creates the app, installs Pinia and the router
    ├── App.vue             root component with the layout and RouterView
    ├── router/index.ts     the route table
    ├── stores/             Pinia stores (shared state)
    ├── components/         reusable pieces such as ProductCard.vue
    ├── composables/        reusable logic such as useProducts.ts
    └── views/              one component per page
```

`main.ts` connects the pieces. It is short and you will rarely change it:

```typescript
// src/main.ts
import { createApp } from 'vue';
import { createPinia } from 'pinia';
import App from './App.vue';
import router from './router';

const app = createApp(App);  // the root component
app.use(createPinia());      // shared state stores
app.use(router);             // URL-to-page mapping
app.mount('#app');           // render into the div with id="app" in index.html
```

### Single-file components

A Vue component lives in a **single-file component** (SFC), a `.vue` file with up to three blocks: `script` for logic, `template` for markup and `style` for CSS. The `setup` attribute on the script block turns on the modern **`script setup`** syntax: every variable and import at the top level is available in the template.

```html
<!-- src/components/ProductCard.vue -->
<script setup lang="ts">
import type { Product } from '@/types';

// Props: data passed in by the parent. Typed with a TypeScript interface.
const props = defineProps<{ product: Product }>();

// Emits: events this component sends up to its parent.
const emit = defineEmits<{ add: [product: Product] }>();

function addToCart() {
  emit('add', props.product);
}
</script>

<template>
  <article class="card">
    <img :src="product.imageUrl" :alt="product.name" />
    <h3>{{ product.name }}</h3>
    <p>Rs {{ product.price.toLocaleString() }}</p>
    <button :disabled="!product.inStock" @click="addToCart">
      {{ product.inStock ? 'Add to cart' : 'Out of stock' }}
    </button>
  </article>
</template>

<style scoped>
.card { border: 1px solid #ddd; border-radius: 8px; padding: 1rem; }
</style>
```

The template looks like HTML with a few extras:

| Syntax | Meaning | React equivalent |
|---|---|---|
| `{{ expr }}` | Print a value as text | `{expr}` |
| `:src="expr"` (short for `v-bind:src`) | Bind an attribute to an expression | `src={expr}` |
| `@click="fn"` (short for `v-on:click`) | Listen to an event | `onClick={fn}` |
| `v-if` / `v-else-if` / `v-else` | Render conditionally | `cond ? a : b` |
| `v-for="p in products" :key="p.id"` | Render a list | `products.map(p => ...)` with `key` |
| `v-model="name"` | Two-way binding for inputs | `value` plus `onChange` |
| `v-show` | Toggle with CSS `display` | No direct equivalent |

`scoped` on the style block makes the CSS apply only to this component. Vue adds a unique attribute to the elements and rewrites the selectors, so `.card` here cannot clash with a `.card` elsewhere.

> **Difference:** **`v-if` vs `v-show`.** `v-if` really adds and removes the element and its child components, so the hidden branch costs nothing but toggling is slower. `v-show` always renders the element and only switches CSS `display: none`. Use `v-if` for content that rarely changes or is expensive. Use `v-show` for something the user toggles often, such as a dropdown.

### Reactivity: ref, reactive and computed

In Vue 3 you make state reactive by wrapping it. The two basic tools are `ref` and `reactive`, and `computed` derives values from them.

```html
<!-- src/components/CounterDemo.vue -->
<script setup lang="ts">
import { ref, reactive, computed, watch } from 'vue';

const quantity = ref(1);                 // a reactive box around one value
const filters = reactive({ q: '', inStockOnly: false }); // a reactive object

// computed caches its result and recalculates only when quantity changes
const total = computed(() => quantity.value * 2500);

function increment() {
  quantity.value++;                      // in script you must use .value
}

// watch runs a side effect when a source changes
watch(() => filters.q, (newQ, oldQ) => {
  console.log(`search changed from "${oldQ}" to "${newQ}"`);
});
</script>

<template>
  <!-- in the template, refs are unwrapped: no .value needed -->
  <button @click="increment">Quantity: {{ quantity }}</button>
  <p>Total: Rs {{ total }}</p>
  <input v-model="filters.q" placeholder="Search" />
</template>
```

How does Vue know that `total` depends on `quantity`? When `computed` runs its function the first time, Vue records every reactive value that was read. A `ref` is an object with a getter and setter on `.value`. A `reactive` object is a JavaScript **Proxy**, an object that intercepts every property read and write. Reads register a dependency. Writes notify every dependent computed value, watcher and piece of template. This is the fine-grained reactivity described in section 60.1.

> **Difference:** **`ref` vs `reactive`.** `ref` wraps any value, including numbers and strings, and you read it with `.value` in script. You can replace the whole value (`items.value = []`). `reactive` works only on objects and arrays, needs no `.value`, but loses reactivity if you destructure it or replace the whole object. The Vue docs recommend `ref` as the default for everything, because it behaves the same way for every type. Use `reactive` for a group of related fields such as form filters, if you prefer the shorter syntax.

> **Common mistake:** Destructuring a reactive object: `const { q } = filters;`. The variable `q` is now a plain string copied at that moment, so changing `filters.q` later does not update it and the template stops reacting. Either keep using `filters.q`, or convert with `const { q } = toRefs(filters);`, which gives you a ref for each property. The same rule applies to Pinia stores, where you use `storeToRefs`.

> **Difference:** **`computed` vs `watch` vs `watchEffect`.** `computed` returns a new read-only value derived from others, is cached, and must have no side effects. `watch` runs a callback when a source you name changes, gives you the old and new values, and is for side effects such as saving to `localStorage` or calling an API. `watchEffect` runs a function immediately and re-runs it whenever any reactive value it read changes, without naming the sources. Prefer `computed` for derived data, `watch` when you need control, and `watchEffect` for quick effects.

### defineModel and slots

A child component often needs to change a value owned by its parent, such as a quantity picker. `defineModel` (stable since Vue 3.4) declares a prop and its update event in one line, so the parent can write `v-model="qty"` on your component. **Slots** pass markup instead of data, like `children` in React: the child puts a `slot` element where the parent's content should go, and named slots fill several places.

```html
<!-- src/components/QuantityPicker.vue: the parent writes v-model="qty" -->
<script setup lang="ts">
const model = defineModel<number>({ required: true });   // behaves like a ref
</script>

<template>
  <button @click="model = Math.max(1, model - 1)">-</button>
  <slot name="label">{{ model }}</slot>   <!-- default content if the parent gives none -->
  <button @click="model++">+</button>
</template>
```

Assigning to `model` emits `update:modelValue`, and the parent's `qty` changes. Event **modifiers** shorten common handlers: `@submit.prevent` calls `preventDefault`, `@click.stop` stops bubbling and `@click.self` fires only for clicks on the element itself.

### Composables: reusable logic

A **composable** is a function whose name starts with `use` and that uses Vue's reactivity inside. It is Vue's version of a custom React hook, with one important difference: it runs once when the component is set up, not on every render.

```typescript
// src/composables/useProducts.ts
import { ref, watch, type Ref } from 'vue';
import type { Product } from '@/types';

export function useProducts(query: Ref<string>) {
  const products = ref<Product[]>([]);
  const loading = ref(false);
  const error = ref<string | null>(null);

  async function load() {
    loading.value = true;
    error.value = null;
    try {
      const res = await fetch(`/api/products?q=${encodeURIComponent(query.value)}`);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      products.value = await res.json();
    } catch (e) {
      error.value = (e as Error).message;
    } finally {
      loading.value = false;
    }
  }

  // Load now, then again whenever the search text changes.
  watch(query, load, { immediate: true });

  return { products, loading, error, reload: load };
}
```

> **Difference:** **Vue composables vs React hooks.** A React hook runs on every render, so it must be called in the same order every time, and values captured in closures can go stale, which is why `useEffect` needs a dependency array. A Vue composable runs once in `setup`. The refs it returns stay the same objects for the life of the component, and dependencies are tracked automatically. There is no rule about call order inside conditions in the same way, and no dependency arrays to forget.

### State across components: Pinia

When many components share state, such as a cart, Vue's official answer is **Pinia**. A Pinia store is a composable that lives outside any component and is shared by all of them. The **setup store** style below uses the same `ref` and `computed` you already know.

```typescript
// src/stores/cart.ts
import { defineStore } from 'pinia';
import { ref, computed } from 'vue';
import type { CartItem, Product } from '@/types';

export const useCartStore = defineStore('cart', () => {
  const items = ref<CartItem[]>([]);           // state

  const count = computed(() =>                // getters
    items.value.reduce((sum, i) => sum + i.quantity, 0));
  const total = computed(() =>
    items.value.reduce((sum, i) => sum + i.product.price * i.quantity, 0));

  function add(product: Product) {            // actions
    const line = items.value.find((i) => i.product.id === product.id);
    if (line) line.quantity++;
    else items.value.push({ product, quantity: 1 });
  }

  function remove(productId: number) {
    items.value = items.value.filter((i) => i.product.id !== productId);
  }

  return { items, count, total, add, remove };
});
```

Any component can now use the store:

```html
<!-- src/components/CartBadge.vue -->
<script setup lang="ts">
import { storeToRefs } from 'pinia';
import { useCartStore } from '@/stores/cart';

const cart = useCartStore();
const { count, total } = storeToRefs(cart);   // keep reactivity when destructuring
</script>

<template>
  <span>Cart: {{ count }} items, Rs {{ total }}</span>
</template>
```

> **The problem it solved:** Vue's first official store was **Vuex**, modelled on Flux and Redux, with separate mutations and actions and string-based names that TypeScript could not check well. In 2019 **Eduardo San Martin Morote**, a Vue core team member who also maintains Vue Router, started **Pinia** as an experiment in what a store could look like with the Composition API. It dropped mutations, gave full type inference and supported many small stores instead of one large one. It worked so well that it became the official recommendation, and Vuex went into maintenance mode.

> **Real-world example:** A **university LMS** could keep each concern in its own small Pinia store: `useAuthStore` for the logged-in student, `useCoursesStore` for enrolled courses, and `useQuizStore` for the answers of a quiz in progress. The quiz store can save its state to `localStorage` in a `watch`, so a student whose Wi-Fi drops in the middle of a timed quiz gets her answers back after a refresh. Small stores also load lazily: the quiz code is only downloaded when a student opens a quiz page.

### Routing with Vue Router

**Vue Router** is the official router. Version 5, released in 2026, merged file-based routing into the core package but kept the classic route table working with no breaking changes. The route table is still the clearest way to learn it:

```typescript
// src/router/index.ts
import { createRouter, createWebHistory } from 'vue-router';
import ProductListView from '@/views/ProductListView.vue';

const router = createRouter({
  history: createWebHistory(),        // real URLs like /products/42, not /#/products/42
  routes: [
    { path: '/', name: 'home', component: ProductListView },
    {
      path: '/products/:id',
      name: 'product',
      component: () => import('@/views/ProductView.vue'),  // lazy-loaded chunk
      props: true,                     // pass :id to the component as a prop
    },
    { path: '/checkout', component: () => import('@/views/CheckoutView.vue') },
  ],
});

export default router;
```

`App.vue` shows the current page with the `RouterView` component, and links use `RouterLink`, for example `RouterLink to="/checkout"`, which changes the URL without a full reload. A **navigation guard** such as `router.beforeEach((to) => ...)` runs before every navigation and can return a different route to redirect, for example to a login page.

Inside a page, `useRoute()` gives the current route (params, query) and `useRouter()` lets you navigate in code with `router.push('/checkout')`.

### The product list page

Now the pieces come together. The page owns the search text, uses the composable to fetch, and puts items in the store.

```html
<!-- src/views/ProductListView.vue -->
<script setup lang="ts">
import { ref } from 'vue';
import ProductCard from '@/components/ProductCard.vue';
import { useProducts } from '@/composables/useProducts';
import { useCartStore } from '@/stores/cart';

const q = ref('');
const { products, loading, error } = useProducts(q);
const cart = useCartStore();
</script>

<template>
  <input v-model.trim="q" placeholder="Search products" />
  <p v-if="loading">Loading...</p>
  <p v-else-if="error" class="error">Could not load products: {{ error }}</p>
  <div v-else class="grid">
    <ProductCard
      v-for="p in products"
      :key="p.id"
      :product="p"
      @add="cart.add"
    />
  </div>
</template>
```

`v-model.trim` removes spaces from both ends of the input. Every key press changes `q`, which triggers the watcher in `useProducts`. A real app would debounce this, for example with `useDebounceFn` from the popular **VueUse** library of composables.

### Forms and validation

Vue has no official form library, because `v-model` already handles most of the work. For a checkout form you bind each field and validate with `computed`:

```html
<!-- src/views/CheckoutView.vue -->
<script setup lang="ts">
import { reactive, computed, ref } from 'vue';
import { useRouter } from 'vue-router';
import { useCartStore } from '@/stores/cart';

const cart = useCartStore();
const router = useRouter();
const form = reactive({ name: '', phone: '', address: '' });
const submitted = ref(false);

const errors = computed(() => ({
  name: form.name.trim().length < 2 ? 'Enter your name' : '',
  phone: /^03\d{9}$/.test(form.phone) ? '' : 'Phone must look like 03001234567',
}));
const isValid = computed(() => Object.values(errors.value).every((e) => e === ''));

async function placeOrder() {
  submitted.value = true;
  if (!isValid.value) return;
  const res = await fetch('/api/orders', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      ...form,
      items: cart.items.map((i) => ({ productId: i.product.id, quantity: i.quantity })),
    }),
  });
  const { orderId } = await res.json();
  router.push(`/thanks/${orderId}`);
}
</script>

<template>
  <form @submit.prevent="placeOrder" novalidate>
    <label>Name <input v-model="form.name" autocomplete="name" /></label>
    <small v-if="submitted && errors.name">{{ errors.name }}</small>
    <label>Phone <input v-model="form.phone" inputmode="numeric" /></label>
    <small v-if="submitted && errors.phone">{{ errors.phone }}</small>
    <label>Address <textarea v-model="form.address" /></label>

    <button :disabled="cart.count === 0">Place order (Rs {{ cart.total }})</button>
  </form>
</template>
```

For large forms, teams add a library such as **VeeValidate** or **FormKit**, often with a **Zod** schema shared with the backend. Whatever you use on the client, the server must validate again, because anyone can send a request without your form (Chapter 24, auth and security).

### Testing Vue components

`create-vue` sets up **Vitest** (Chapter 48) and **Vue Test Utils**, the official library for mounting components in tests. Store logic is tested without any component:

```typescript
// src/stores/cart.spec.ts
import { describe, it, expect, beforeEach } from 'vitest';
import { setActivePinia, createPinia } from 'pinia';
import { useCartStore } from './cart';

const kurta = { id: 1, name: 'Kurta', price: 2500, imageUrl: '', inStock: true };

describe('cart store', () => {
  beforeEach(() => setActivePinia(createPinia()));   // fresh store per test

  it('adds a product and increases quantity on second add', () => {
    const cart = useCartStore();
    cart.add(kurta);
    cart.add(kurta);
    expect(cart.count).toBe(2);
    expect(cart.total).toBe(5000);
  });
});
```

A component test mounts the component, interacts with it and checks the output:

```typescript
// src/components/ProductCard.spec.ts
import { describe, it, expect } from 'vitest';
import { mount } from '@vue/test-utils';
import ProductCard from './ProductCard.vue';

describe('ProductCard', () => {
  it('emits add with the product when clicked', async () => {
    const product = { id: 7, name: 'Lawn suit', price: 4200, imageUrl: '', inStock: true };
    const wrapper = mount(ProductCard, { props: { product } });

    expect(wrapper.text()).toContain('Lawn suit');
    await wrapper.get('button').trigger('click');   // await lets the DOM update

    expect(wrapper.emitted('add')?.[0]).toEqual([product]);
  });
});
```

Run them with `npm run test:unit`. For end-to-end tests across pages, use **Playwright**, which `create-vue` can also add.

### Build and deploy

```bash
npm run build      # type-checks, then writes static files to dist/
npm run preview    # serves dist/ locally to check the production build
```

A plain Vue app is a static SPA: `dist/` holds `index.html` plus hashed JavaScript and CSS files. Any static host can serve it, including Nginx, Netlify, Vercel, Cloudflare Pages or an S3 bucket behind a CDN (Chapter 35). One server rule is essential: every unknown path must return `index.html`, so that a refresh on `/products/42` loads the app instead of a 404. In Nginx that is `try_files $uri $uri/ /index.html;`.

> **From the past:** In June 2019 Evan You published a request for comments (RFC) on GitHub called the "Function-based Component API", the early form of the Composition API. Many developers read it as a plan to remove the Options API, the `data`, `methods` and `computed` object style they had used for years. The reaction on Reddit and Hacker News was fierce, and one widely shared blog post called it "Vue's darkest day". The core team responded quickly: they clarified that the Options API would stay fully supported, revised the RFC and renamed it. Vue 3 shipped both styles side by side, and they still coexist. The lesson for framework authors and for your own APIs is to say clearly what is **not** changing, because users fear losing working code more than they value new features.

> **From the past:** Vue 2 reached its **end of life on 31 December 2023**, after Vue 3 had been the default version since February 2022. From that date the core team stopped shipping security fixes for Vue 2. Many companies had large Vue 2 apps and had delayed the upgrade, because Vue 3 changed the reactivity system, the global API and many libraries such as Vuex and the old Vue Router. Some paid for extended commercial support, others rushed migrations. The lesson: when a framework announces a major version, plan the upgrade early, keep dependencies current, and treat "end of life" as a security deadline, not a suggestion.

> **In one line:** Vue gives you HTML-like templates, refs and computed values that track their own dependencies, Pinia for shared state and Vue Router for pages, all with a gentle learning curve.

## 60.3 Nuxt: the full-stack Vue framework

> **The problem it solved:** A plain Vue app renders in the browser, so search engines and slow phones first see an empty page, exactly the problem Next.js solved for React. Next.js was released in October 2016. Within days, the brothers **Sébastien and Alexandre Chopin** started **Nuxt** to bring the same ideas to Vue: server-side rendering, file-based routing and sensible defaults. Nuxt 3 (2022) was a rewrite on Vue 3 and Vite, with a new server engine called **Nitro** that can deploy the same app to Node.js, serverless functions or edge platforms. **Nuxt 4**, released in July 2025, was a stability-focused release that moved app code into an `app/` folder and improved data fetching. In the same month **NuxtLabs**, the company behind Nuxt, announced that it was joining **Vercel**, with Nuxt staying open source under the MIT licence.

### Creating a Nuxt project

```bash
npm create nuxt@latest mini-store-nuxt
cd mini-store-nuxt
npm run dev                         # http://localhost:3000
npx nuxt module add pinia           # adds @pinia/nuxt and registers it
```

A Nuxt 4 project separates browser-facing code (`app/`), server code (`server/`) and code used by both (`shared/`):

```text
mini-store-nuxt/
├── nuxt.config.ts          modules, runtime config, route rules
├── app/
│   ├── app.vue             root component; renders NuxtLayout and NuxtPage
│   ├── pages/              file-based routes
│   │   ├── index.vue                 → /
│   │   ├── products/[id].vue         → /products/42
│   │   └── checkout.vue              → /checkout
│   ├── layouts/default.vue the shared page frame (header, footer)
│   ├── components/         auto-imported components (ProductCard.vue)
│   ├── composables/        auto-imported composables (useCart.ts)
│   ├── middleware/         route middleware (auth.ts)
│   └── stores/             Pinia stores
├── server/
│   ├── api/                API routes: products.get.ts → GET /api/products
│   └── utils/              server-only helpers, auto-imported in server/
├── shared/types.ts         types used by app and server (#shared alias)
└── public/                 static files served as-is (favicon, robots.txt)
```

Nuxt **auto-imports** Vue functions (`ref`, `computed`), Nuxt functions (`useFetch`, `navigateTo`) and everything in `app/components` and `app/composables`. You still can import explicitly, and in shared code it is clearer to do so.

> **Common mistake:** Putting a database client or a secret API key in `app/` code. Everything under `app/` can end up in the browser bundle. Code that talks to PostgreSQL, uses private keys or calls a paid AI API belongs in `server/`, which Nuxt never sends to the browser. Secrets go in `runtimeConfig` (not in `runtimeConfig.public`) and are read on the server with `useRuntimeConfig(event)`.

### Pages, layouts and links

The root `app.vue` contains just a `NuxtLayout` wrapping a `NuxtPage`, which render the current layout and page. The default layout holds the shared header:

```html
<!-- app/layouts/default.vue -->
<script setup lang="ts">
import { useCartStore } from '~/stores/cart';
const cart = useCartStore();
</script>

<template>
  <header>
    <NuxtLink to="/">Mini Store</NuxtLink>
    <NuxtLink to="/checkout">Cart ({{ cart.count }})</NuxtLink>
  </header>
  <main><slot /></main>
</template>
```

`NuxtLink` works like `RouterLink` but also **prefetches** the code for linked pages when the link scrolls into view, so the next page opens quickly. The `~` alias points to the `app/` folder.

### Data fetching with useFetch

The most important Nuxt function is `useFetch`. On the first visit it runs **on the server** during server rendering, puts the result into the HTML **payload**, and the browser reuses that result during hydration instead of fetching again. On later client-side navigations it runs in the browser.

```html
<!-- app/pages/index.vue -->
<script setup lang="ts">
import type { Product } from '#shared/types';
import { useCartStore } from '~/stores/cart';

const q = ref('');
const cart = useCartStore();

// Reactive query: changing q refetches automatically.
const { data: products, status, error } = await useFetch<Product[]>('/api/products', {
  query: { q },
});

useSeoMeta({
  title: 'Mini Store: kurtas, lawn and more',
  description: 'Shop the latest products with cash on delivery.',
});
</script>

<template>
  <input v-model="q" placeholder="Search" />
  <p v-if="status === 'pending'">Loading...</p>
  <p v-else-if="error">Could not load products.</p>
  <div v-else class="grid">
    <ProductCard v-for="p in products" :key="p.id" :product="p" @add="cart.add" />
  </div>
</template>
```

`await useFetch` at the top level is allowed because Nuxt pages support async setup. `status` is one of `'idle'`, `'pending'`, `'success'` or `'error'`. `useSeoMeta` sets the title and meta tags in the server-rendered HTML, which is what search engines and link previews read.

> **Difference:** **`useFetch` vs `$fetch` vs `useAsyncData`.** `$fetch` is a plain fetch helper (from the `ofetch` library) that parses JSON and throws on HTTP errors. Use it in event handlers, such as submitting an order. `useFetch` wraps `$fetch` for page data: it runs during server rendering, transfers the result to the browser so it is not fetched twice, and returns reactive `data`, `status`, `error` and `refresh`. `useAsyncData` does the same for any async function, for example when you call an SDK instead of a URL. Calling `$fetch` directly in `script setup` for page data is a mistake: it runs once on the server and once again in the browser.

### Dynamic routes

A file named `[id].vue` creates a dynamic segment. `useRoute()` gives the parameter:

```html
<!-- app/pages/products/[id].vue -->
<script setup lang="ts">
import type { Product } from '#shared/types';

const route = useRoute();
const { data: product, error } = await useFetch<Product>(
  `/api/products/${route.params.id}`,
);

// Turn an API 404 into Nuxt's error page with the right status code.
if (error.value) {
  throw createError({ statusCode: 404, statusMessage: 'Product not found', fatal: true });
}

useSeoMeta({ title: () => product.value?.name ?? 'Product' });
</script>

<template>
  <section v-if="product">
    <h1>{{ product.name }}</h1>
    <p>Rs {{ product.price }}</p>
  </section>
</template>
```

### Server routes with Nitro

Files in `server/api/` become API endpoints. The suffix `.get.ts` or `.post.ts` limits the HTTP method. Handlers use **h3**, the small HTTP library under Nitro.

```typescript
// server/api/products.get.ts  → GET /api/products?q=...
import type { Product } from '#shared/types';
import { products } from '../utils/catalogue';

export default defineEventHandler((event): Product[] => {
  const { q } = getQuery(event);                  // query string as an object
  const term = typeof q === 'string' ? q.toLowerCase() : '';
  return products.filter((p) => p.name.toLowerCase().includes(term));
});
```

A file at `server/api/products/[id].get.ts` handles `GET /api/products/42`. It reads the id with `getRouterParam(event, 'id')`, and when no product matches it throws `createError({ statusCode: 404, statusMessage: 'Product not found' })`, which Nitro turns into a 404 JSON response. Returning an object sends it as JSON.

In a real project these handlers would call your NestJS API or query PostgreSQL through Prisma (Chapter 31). Nuxt server routes are a good fit for a **backend for frontend** (BFF): a thin server layer that holds secrets, combines several backend calls into one, and shapes data for the pages.

### Shared state with useState and Pinia

On the server, one Node.js process renders pages for many users at once. A plain `ref` defined at module level would be **shared by every request**, so one customer could see another customer's cart. Nuxt gives two safe tools:

- `useState('key', () => initial)` creates state that is unique to each request on the server and is transferred to the browser with the payload.
- Pinia stores in Nuxt are created per request by the `@pinia/nuxt` module, and their state is also serialised into the payload.

For example, `useState<'PKR' | 'USD'>('currency', () => 'PKR')` in a composable gives every request its own currency setting.

> **Warning:** Never keep per-user data in a module-level variable in server-rendered code (`const cart = ref([])` outside any function). It lives for the life of the server process and is shared between all users. This bug can leak one person's name, address or order to another person, which is a privacy incident. Use `useState`, Pinia, or data loaded per request.

### Route middleware

Route middleware runs before a page is shown, on the server during the first load and in the browser after that. It is the place for "must be logged in" checks.

```typescript
// app/middleware/auth.ts
export default defineNuxtRouteMiddleware((to) => {
  const user = useState<{ id: number } | null>('user', () => null);
  if (!user.value) {
    return navigateTo(`/login?next=${encodeURIComponent(to.fullPath)}`);
  }
});
```

A page opts in with `definePageMeta({ middleware: 'auth' })` at the top of its `script setup`. Remember that this protects the **page**, not the data. The server route that returns orders must check the session too.

### Rendering modes with route rules

Nuxt renders every page on the server by default. **Route rules** in `nuxt.config.ts` let you choose a different strategy per URL pattern, a mix that Nuxt calls **hybrid rendering**:

```typescript
// nuxt.config.ts
export default defineNuxtConfig({
  modules: ['@pinia/nuxt'],
  runtimeConfig: {
    ordersApiKey: '',              // server only; set NUXT_ORDERS_API_KEY in production
    public: { siteName: 'Mini Store' },   // safe to expose to the browser
  },
  routeRules: {
    '/': { prerender: true },              // static HTML generated at build time
    '/products/**': { swr: 60 },           // server-rendered, cached for 60 seconds
    '/checkout': { ssr: false },           // browser-only SPA page
  },
});
```

| Rule | What happens | Good for |
|---|---|---|
| default | Render on every request | Personalised pages |
| `prerender: true` | Render once at build time | Home, about, policy pages |
| `swr: 60` | Render, cache, serve stale while refreshing in the background | Product pages |
| `isr: true` | Like `swr`, cached on the CDN until the next deploy (on supporting hosts) | Large catalogues |
| `ssr: false` | Send an empty shell and render in the browser | Dashboards behind login |

### Testing and building Nuxt

Pinia stores and plain functions test exactly as in section 60.2. For components that use Nuxt features such as `useFetch` or auto-imports, the official **@nuxt/test-utils** package provides a Nuxt test environment (add the comment `// @vitest-environment nuxt` at the top of a test file) and `mountSuspended`, which mounts a component inside a real Nuxt app. The rest of the test looks like a Vue Test Utils test.

```bash
npm run build                 # writes a self-contained server to .output/
node .output/server/index.mjs # run it; PORT and NUXT_* env vars configure it
npx nuxt generate             # alternative: prerender every page to static files
```

`.output/` contains everything needed to run, including the dependencies it uses, so a Docker image only needs Node.js and that folder. Nitro **presets** change the output for other hosts. On Vercel, Netlify or Cloudflare the preset is detected automatically.

> **From the past:** In July 2026 the Nuxt team released Nuxt 4.5.1 and 3.21.10 to fix eight security advisories at once, including a high-severity flaw that allowed remote code execution on the server. Apps that had pinned an old Nuxt version and never updated were exposed. This is the same lesson as the React Server Components flaw of December 2025 described in Chapter 17: once a framework renders on your server, a framework bug is a server bug. Watch the security advisories of every framework you deploy, keep `npm audit` and Dependabot or Renovate running, and be able to ship a patch release within a day.

> **Looking ahead:** Nuxt 4.7, released in November 2026, already lets you build with **Nitro v3**, and the team has said Nuxt 5 will be built on it. Expect Nuxt 5 to make the server layer more independent of Node.js-specific APIs and closer to web standard `Request` and `Response` objects, as other frameworks have done. To be ready, keep server code in `server/`, use h3 helpers instead of Node.js `req` and `res` directly, and learn the Fetch API's `Request` and `Response` well.

> **In one line:** Nuxt is to Vue what Next.js is to React: file-based pages, server rendering with `useFetch`, API routes in `server/`, and per-route rendering rules.

## 60.4 Angular: the complete platform

> **The problem it solved:** In 2009 **Miško Hevery** and **Adam Abrons** built a tool for web designers, and Google released its core as **AngularJS** in 2010. AngularJS introduced two-way data binding and dependency injection to frontend developers, and it became hugely popular for large business apps. But its change detection (the **digest cycle**, which re-checked every bound value until nothing changed) became slow on big pages, and its design predated modern JavaScript. In 2016 Google released **Angular** (first called Angular 2), a complete rewrite in TypeScript built around components, modules and a compiler. Angular's selling point has always been that it is a **platform**: router, forms, HTTP client, testing, internationalisation, animations and a command-line tool all come from one team, with one upgrade path. Since version 16 (2023), Angular has been moving to **signals** for reactivity and to **standalone components** without modules.

### Creating an Angular project

```bash
npm install -g @angular/cli         # the `ng` command
ng new mini-store-ng                # choose CSS and whether to enable SSR
cd mini-store-ng
ng serve                            # http://localhost:4200
ng generate component product-card  # creates product-card.ts, .html, .css, .spec.ts
ng generate service cart            # creates cart.ts with an injectable class
```

Since Angular 20 the generated files drop the old `.component.ts` and `.service.ts` suffixes, so a component lives in `product-card.ts` with a class named `ProductCard`.

```text
mini-store-ng/
├── angular.json            build and serve configuration for the CLI
├── package.json
└── src/
    ├── main.ts             bootstraps the root component with appConfig
    ├── index.html
    ├── styles.css          global styles
    └── app/
        ├── app.ts          root component (class App)
        ├── app.html        its template
        ├── app.config.ts   application-wide providers (router, HTTP)
        ├── app.routes.ts   the route table
        ├── cart.ts         CartService
        └── product-card/   ProductCard component files
```

```typescript
// src/app/app.config.ts
import { ApplicationConfig, provideBrowserGlobalErrorListeners } from '@angular/core';
import { provideRouter, withComponentInputBinding } from '@angular/router';
import { provideHttpClient } from '@angular/common/http';
import { routes } from './app.routes';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideRouter(routes, withComponentInputBinding()), // route params become inputs
    provideHttpClient(),                                // HttpClient, uses fetch by default
  ],
};
```

New Angular apps are **zoneless** by default since Angular 21. Older Angular used a library called **Zone.js** that patched every browser API (timers, events, promises) to guess when something might have changed, then checked the whole component tree. With signals, Angular knows exactly which components read changed state, so Zone.js is no longer needed.

### Components and templates

An Angular component is a TypeScript class with the `@Component` **decorator**, the same decorator idea NestJS borrowed from Angular (Chapter 23). Components are **standalone** by default: each one lists what it uses in its own `imports` array.

```typescript
// src/app/product-card/product-card.ts
import { Component, input, output } from '@angular/core';
import { DecimalPipe } from '@angular/common';
import { Product } from '../types';

@Component({
  selector: 'app-product-card',          // used as an element in other templates
  imports: [DecimalPipe],                // the `number` pipe below comes from here
  template: `
    <article class="card">
      <img [src]="product().imageUrl" [alt]="product().name" />
      <h3>{{ product().name }}</h3>
      <p>Rs {{ product().price | number }}</p>
      <button [disabled]="!product().inStock" (click)="added.emit(product())">
        @if (product().inStock) { Add to cart } @else { Out of stock }
      </button>
    </article>
  `,
  styles: `.card { border: 1px solid #ddd; border-radius: 8px; padding: 1rem; }`,
})
export class ProductCard {
  product = input.required<Product>();   // a signal input: read with product()
  added = output<Product>();             // an event the parent can listen to
}
```

| Angular syntax | Meaning |
|---|---|
| `{{ expr }}` | Interpolate text |
| `[prop]="expr"` | Property binding |
| `(event)="handler()"` | Event binding |
| `[(ngModel)]` or a `model()` input | Two-way binding |
| `@if (cond) { } @else { }` | Conditional block |
| `@for (p of list; track p.id) { } @empty { }` | Loop, with required tracking and an empty branch |
| `@switch (value) { @case (x) { } }` | Switch block |
| `@defer (on viewport) { }` | Lazy-load part of a template |
| `value \| pipe` | Transform a value for display (date, currency, number) |

The `@if`, `@for` and `@defer` blocks are the **built-in control flow**, added in Angular 17 (2023). They replaced the older `*ngIf` and `*ngFor` directives, which you will still see in older code. `@for` requires a `track` expression, the same idea as a `key` in React and Vue, so that Angular can reuse DOM elements when the list changes. Styles in a component are **encapsulated** by default, like Vue's `scoped`.

### Signals

A **signal** is a wrapper around a value that tells Angular when the value changes. You read it by calling it like a function.

```typescript
// signals-demo.ts
import { signal, computed, effect, linkedSignal } from '@angular/core';

const quantity = signal(1);                     // writable signal
const price = signal(2500);
const total = computed(() => quantity() * price()); // derived, cached, read-only

quantity.set(3);                                // replace the value
quantity.update((q) => q + 1);                  // compute from the old value
console.log(total());                           // 10000

// linkedSignal: writable, but resets whenever its source changes
const selectedSize = linkedSignal(() => (price() > 3000 ? 'M' : 'S'));

// effect: a side effect that re-runs when the signals it reads change.
// Effects need an injection context, so in an app they go in a constructor.
effect(() => localStorage.setItem('qty', String(quantity())));
```

The rules are the same as Vue's: `computed` for derived values, `effect` only for side effects such as logging, saving to `localStorage` or drawing on a canvas. Angular warns against using `effect` to copy one signal into another. Use `computed` or `linkedSignal` for that.

> **Difference:** **Signals vs RxJS observables.** Angular has used **RxJS** observables since 2016 for HTTP, router events and forms. An observable is a stream of values over time with powerful operators such as `debounceTime`, `switchMap` and `retry`. A signal always has a current value that you can read synchronously, and it is simple to use in templates. Use signals for state that the screen shows. Use RxJS for complex event streams, such as type-ahead search with cancellation or WebSocket messages. The `@angular/core/rxjs-interop` package converts between them with `toSignal` and `toObservable`.

> **Common mistake:** Forgetting the brackets when reading a signal in a template: `{{ product.name }}` instead of `{{ product().name }}`. A signal is a function, so `product.name` reads the `name` property of the function itself, which is the string `"product"` or undefined, and the page shows the wrong value with no error. Every signal read needs `()`. The Angular language service in your editor flags many of these.

### Services and dependency injection

A **service** is a class that holds shared logic or state. Angular creates it and **injects** it into the components that ask for it. This is **dependency injection** (DI), the same pattern you used in NestJS. `providedIn: 'root'` means one shared instance for the whole app.

```typescript
// src/app/cart.ts
import { Injectable, computed, signal } from '@angular/core';
import { CartItem, Product } from './types';

@Injectable({ providedIn: 'root' })
export class CartService {
  private readonly _items = signal<CartItem[]>([]);
  readonly items = this._items.asReadonly();       // components cannot write directly

  readonly count = computed(() => this._items().reduce((s, i) => s + i.quantity, 0));
  readonly total = computed(() =>
    this._items().reduce((s, i) => s + i.product.price * i.quantity, 0));

  add(product: Product): void {
    this._items.update((items) => {
      const line = items.find((i) => i.product.id === product.id);
      return line
        ? items.map((i) => (i === line ? { ...i, quantity: i.quantity + 1 } : i))
        : [...items, { product, quantity: 1 }];
    });
  }
}
```

Notice the **immutable update**: `update` returns a new array instead of changing the old one. A signal notifies readers when its value is a different reference. Changing an object inside the array without creating a new array would not notify anyone, the same rule as `setState` in React.

A component gets the service by calling `inject()` in a field, `protected readonly cart = inject(CartService);`, and its template reads `{{ cart.count() }}`. Every component that injects `CartService` gets the same instance, so the header badge and the checkout page always agree.

> **Difference:** **Angular services vs Pinia stores vs React context.** All three share state between components. An Angular service is a class created by the DI container, and DI can also give a component a different instance (for example a test double, or one cart per tab) by changing the providers. A Pinia store is a module-level composable identified by name. React context passes a value down the tree, but it does not make the value reactive by itself; every consumer re-renders when the value changes. Angular's DI is the most powerful and the most formal of the three.

### Routing

```typescript
// src/app/app.routes.ts
import { Routes } from '@angular/router';
import { ProductList } from './product-list';
import { cartNotEmptyGuard } from './cart-guard';

export const routes: Routes = [
  { path: '', component: ProductList, title: 'Mini Store' },
  {
    path: 'products/:id',
    loadComponent: () => import('./product-page').then((m) => m.ProductPage), // lazy
  },
  {
    path: 'checkout',
    canActivate: [cartNotEmptyGuard],
    loadComponent: () => import('./checkout').then((m) => m.Checkout),
  },
  { path: '**', redirectTo: '' },     // unknown URLs go home
];
```

A **guard** is a function that decides whether navigation may continue. `cartNotEmptyGuard` is a `CanActivateFn` that calls `inject(CartService)` and returns `true` when `count()` is above zero, or `inject(Router).parseUrl('/')` to redirect home.

Because `withComponentInputBinding()` is on, the `:id` parameter arrives as an input called `id`. Links use the `routerLink` directive, and `router-outlet` in `app.html` shows the current page.

### Data fetching with httpResource

Angular's classic `HttpClient` returns observables. Since Angular 22, the **Resource API** is stable. `httpResource` makes an HTTP request whenever the signals it reads change, and exposes the result as signals.

```typescript
// src/app/product-list.ts
import { Component, inject, signal } from '@angular/core';
import { httpResource } from '@angular/common/http';
import { ProductCard } from './product-card/product-card';
import { CartService } from './cart';
import { Product } from './types';

@Component({
  selector: 'app-product-list',
  imports: [ProductCard],
  template: `
    <input [value]="query()" (input)="query.set($any($event.target).value)"
           placeholder="Search products" />

    @if (products.isLoading()) {
      <p>Loading...</p>
    } @else if (products.error()) {
      <p class="error">Could not load products.</p>
    } @else {
      @for (p of products.value() ?? []; track p.id) {
        <app-product-card [product]="p" (added)="cart.add($event)" />
      } @empty {
        <p>No products match "{{ query() }}".</p>
      }
    }
  `,
})
export class ProductList {
  protected readonly cart = inject(CartService);
  protected readonly query = signal('');

  // Re-requests automatically when query() changes; earlier requests are cancelled.
  protected readonly products = httpResource<Product[]>(() => ({
    url: '/api/products',
    params: { q: this.query() },
  }));
}
```

The detail page combines a route input with a resource:

```typescript
// src/app/product-page.ts
import { Component, input } from '@angular/core';
import { httpResource } from '@angular/common/http';
import { Product } from './types';

@Component({
  selector: 'app-product-page',
  template: `
    @if (product.hasValue()) {
      <h1>{{ product.value().name }}</h1>
      <p>Rs {{ product.value().price }}</p>
    } @else if (product.error()) {
      <p>Product not found.</p>
    }
  `,
})
export class ProductPage {
  id = input.required<string>();                     // from the :id route parameter
  product = httpResource<Product>(() => `/api/products/${this.id()}`);
}
```

### Forms with Signal Forms

Angular has three form systems. **Template-driven forms** (`ngModel`) are the oldest and simplest. **Reactive forms** (`FormGroup`, `FormControl`) have been the standard for complex forms since 2016 and are everywhere in existing code. **Signal Forms**, stable since Angular 22, build the form from a signal that holds your data model, with validation rules in a schema function.

```typescript
// src/app/checkout.ts
import { Component, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Router } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { form, FormField, required, minLength, pattern } from '@angular/forms/signals';
import { CartService } from './cart';

interface CheckoutData { name: string; phone: string; address: string; }

@Component({
  selector: 'app-checkout',
  imports: [FormField],
  templateUrl: './checkout.html',
})
export class Checkout {
  private readonly http = inject(HttpClient);
  private readonly router = inject(Router);
  protected readonly cart = inject(CartService);

  protected readonly model = signal<CheckoutData>({ name: '', phone: '', address: '' });

  protected readonly checkoutForm = form(this.model, (path) => {
    required(path.name, { message: 'Enter your name' });
    required(path.phone, { message: 'Enter your phone number' });
    pattern(path.phone, /^03\d{9}$/, { message: 'Phone must look like 03001234567' });
    minLength(path.address, 10, { message: 'Enter a full address' });
  });

  async onSubmit(event: Event) {
    event.preventDefault();
    if (this.checkoutForm().invalid()) return;
    const items = this.cart.items().map((i) => ({ productId: i.product.id, quantity: i.quantity }));
    const { orderId } = await firstValueFrom(
      this.http.post<{ orderId: number }>('/api/orders', { ...this.model(), items }),
    );
    await this.router.navigate(['/thanks', orderId]);
  }
}
```

```html
<!-- src/app/checkout.html -->
<form (submit)="onSubmit($event)" novalidate>
  <label>Name <input [formField]="checkoutForm.name" /></label>
  @if (checkoutForm.name().touched() && checkoutForm.name().invalid()) {
    @for (e of checkoutForm.name().errors(); track e) { <small>{{ e.message }}</small> }
  }

  <label>Phone <input [formField]="checkoutForm.phone" inputmode="numeric" /></label>
  @if (checkoutForm.phone().touched() && checkoutForm.phone().invalid()) {
    @for (e of checkoutForm.phone().errors(); track e) { <small>{{ e.message }}</small> }
  }

  <label>Address <textarea [formField]="checkoutForm.address"></textarea></label>

  <button type="submit" [disabled]="checkoutForm().invalid()">
    Place order (Rs {{ cart.total() }})
  </button>
</form>
```

Each node of the form tree, such as `checkoutForm.phone`, is called like a function to get its state: `value()`, `valid()`, `invalid()`, `touched()`, `dirty()` and `errors()`. The `[formField]` directive binds an input in both directions, so typing updates `model`, and setting `model` updates the input.

> **Difference:** **Reactive forms vs Signal Forms.** Reactive forms build a tree of `FormControl` objects in code, expose changes as RxJS observables (`valueChanges`), and keep their own copy of the values. Signal Forms start from your own data model signal, keep it as the single source of truth, and expose every piece of state as a signal. For a new app on Angular 22, start with Signal Forms. In an existing app, reactive forms remain fully supported, and the Angular docs include a migration guide.

> **Real-world example:** A **hospital** system could build its staff portal in Angular. Registration desks, doctors and lab staff each get a feature area loaded lazily by the router, and guards check the user's role before a route opens. The appointment form uses Signal Forms with cross-field rules (a follow-up date must be after the first visit), and a shared `PatientService` caches the current patient record so that the history, prescriptions and lab results tabs all read the same signal. Angular's fixed structure helps here because a hospital portal lives for many years and passes through many developers.

### Testing Angular

Since Angular 21, new projects use **Vitest** as the default test runner, replacing the old Karma and Jasmine setup. `ng test` runs the tests. **TestBed** is Angular's testing module: it creates components with real dependency injection.

```typescript
// src/app/product-card/product-card.spec.ts
import { describe, it, expect } from 'vitest';
import { TestBed } from '@angular/core/testing';
import { ProductCard } from './product-card';

describe('ProductCard', () => {
  it('emits the product when the button is clicked', async () => {
    const product = { id: 1, name: 'Kurta', price: 2500, imageUrl: '', inStock: true };
    const fixture = TestBed.createComponent(ProductCard);
    fixture.componentRef.setInput('product', product);   // set a signal input
    await fixture.whenStable();                           // wait for rendering

    let emitted: unknown;
    fixture.componentInstance.added.subscribe((p) => (emitted = p));
    (fixture.nativeElement as HTMLElement).querySelector('button')!.click();

    expect(emitted).toEqual(product);
    expect(fixture.nativeElement.textContent).toContain('2,500');
  });
});
```

Services with signals are plain classes and easy to test: `TestBed.inject(CartService)` gives you an instance, and you call `add` and check `count()`.

### Build, server rendering and deploy

```bash
ng build                           # production build into dist/mini-store-ng/
ng add @angular/ssr                # add server rendering to an existing app
node dist/mini-store-ng/server/server.mjs   # run the SSR server after ng build
```

Without SSR, `dist/mini-store-ng/browser/` is a static SPA, deployed like the Vue app in section 60.2. With SSR, Angular renders on an Express server and uses **incremental hydration** with `@defer` blocks, so parts of the page wake up only when needed. Angular's SSR also supports per-route render modes (server, client or prerender) in a `app.routes.server.ts` file.

> **From the past:** Google announced that **AngularJS** long-term support would end on 30 June 2021, then extended it by six months because of the COVID-19 pandemic. Support ended for good on **31 December 2021**. Thousands of business apps, many in banks and governments, were still on AngularJS more than five years after Angular 2 shipped, because moving to Angular meant a rewrite, not an upgrade. Some companies ran both frameworks side by side with the `ngUpgrade` bridge and moved one screen at a time. Others bought commercial support from third parties. The lesson is that a framework rewrite without a gradual upgrade path leaves users stranded for years, which is why later Angular versions offer automatic migrations with `ng update`.

> **From the past:** In February 2020 **Angular 9** made **Ivy** the default compiler and runtime, replacing the older **View Engine**. Ivy compiled each component into small instructions that build and update the DOM, so unused framework features could be removed by tree-shaking and bundles shrank. The switch took the team several years and was announced long before release. View Engine stayed available as a fallback for libraries, and it was fully removed in **Angular 13** (November 2021). Ivy also made later work possible: standalone components, signals and zoneless change detection all rest on it. The lesson: a large internal rewrite can succeed when it keeps the public API stable and ships behind a fallback for a few releases.

> **Looking ahead:** Angular 22 (June 2026) completed the move to a signal-first framework: Signal Forms and the Resource API are stable, zoneless is the default and `OnPush` change detection is the default for new components. Angular also moved to **one major release a year**, so Angular 23 is expected around June 2027, with each major supported for two years. Expect new Angular code to use signals everywhere and RxJS only for real event streams. Learn `signal`, `computed`, `linkedSignal`, `httpResource` and Signal Forms now, and also learn to read reactive forms and RxJS, because most existing Angular code you will be paid to maintain uses them.

> **In one line:** Angular is a complete, opinionated platform: TypeScript classes with decorators, dependency injection, built-in control flow, signals for state, and one CLI for generating, testing, building and updating.

## 60.5 Svelte 5 and SvelteKit

> **The problem it solved:** **Rich Harris** was a graphics editor at **The Guardian** and later **The New York Times**, building interactive news pieces that had to load fast on any phone. Frameworks of the time shipped a large runtime library that did its work in the browser. In November 2016 he released **Svelte** with a different idea: make the framework a **compiler**. Svelte reads your components at build time and turns them into small JavaScript that updates the DOM directly, so there is almost no framework code left for the browser to download. Svelte 3 (2019) made reactivity part of the language with plain `let` variables. **SvelteKit**, its meta-framework, reached 1.0 in December 2022. **Svelte 5**, released in October 2024, replaced the compiler "magic" with explicit **runes**, and **SvelteKit 3**, released in October 2026, moved configuration into `vite.config.ts` and requires Svelte 5. Rich Harris joined Vercel in 2021 to work on Svelte full time.

### Creating a SvelteKit project

```bash
npx sv create mini-store-svelte    # choose the SvelteKit minimal template, TypeScript,
cd mini-store-svelte               # and add-ons such as vitest and playwright
npm run dev                        # http://localhost:5173
```

```text
mini-store-svelte/
├── vite.config.ts            the sveltekit() plugin with all SvelteKit options
├── package.json              "imports" maps #lib to src/lib
└── src/
    ├── app.html              page shell
    ├── lib/
    │   ├── cart.svelte.ts    shared state (runes work in .svelte.ts files)
    │   ├── types.ts
    │   └── ProductCard.svelte
    └── routes/
        ├── +layout.svelte            frame around every page
        ├── +page.svelte              → /
        ├── +page.server.ts           load data for / on the server
        ├── products/[id]/    +page.svelte, +page.server.ts → /products/42
        └── checkout/         +page.svelte, +page.server.ts → /checkout
```

In SvelteKit 3 shared code is imported through Node's standard **subpath imports**: `#lib/cart.svelte.ts` instead of SvelteKit 2's `$lib/cart.svelte`. The file extension is required.

```typescript
// vite.config.ts
import adapter from '@sveltejs/adapter-node';
import { sveltekit } from '@sveltejs/kit/vite';
import { defineConfig } from 'vite';

export default defineConfig({
  plugins: [sveltekit({ adapter: adapter() })],  // adapter decides the build output
});
```

### Components and runes

A `.svelte` file has a `script`, markup and an optional `style`, like a Vue SFC. **Runes** are special symbols starting with `$` that the compiler understands. They look like functions but are language keywords.

```html
<!-- src/lib/ProductCard.svelte -->
<script lang="ts">
  import type { Product } from '#lib/types.ts';

  // $props: declare the props. Callbacks replace Svelte 4's createEventDispatcher.
  let { product, onadd }: { product: Product; onadd: (p: Product) => void } = $props();

  let quantity = $state(1);                         // reactive local state
  let subtotal = $derived(quantity * product.price); // recalculates when either changes
</script>

<article class="card">
  <img src={product.imageUrl} alt={product.name} />
  <h3>{product.name}</h3>
  <button onclick={() => quantity--} disabled={quantity === 1}>-</button>
  <span>{quantity}</span>
  <button onclick={() => quantity++}>+</button>

  {#if product.inStock}
    <button onclick={() => onadd(product)}>Add (Rs {subtotal})</button>
  {:else}
    <p>Out of stock</p>
  {/if}
</article>

<style>
  .card { border: 1px solid #ddd; border-radius: 8px; padding: 1rem; } /* scoped */
</style>
```

| Rune or block | Purpose |
|---|---|
| `$state(value)` | Reactive state. Objects and arrays become deeply reactive proxies |
| `$derived(expr)` | A value computed from other state, cached |
| `$effect(() => ...)` | A side effect that re-runs when the state it reads changes |
| `$props()` | Read the component's props |
| `$bindable()` | Mark a prop that the parent may bind with `bind:value` |
| `{#if} {:else} {/if}` | Conditional markup |
| `{#each items as item (item.id)}` | List, with a key in brackets |
| `{#snippet name()} ... {/snippet}` and `{@render name()}` | Reusable chunks of markup, replacing slots |
| `bind:value={x}` | Two-way binding for inputs |

Events are plain attributes: `onclick`, `oninput`, `onsubmit`. Styles are scoped by default.

> **From the past:** In September 2023 the Svelte team published "Introducing runes". Svelte 3 and 4 had made reactivity implicit: any top-level `let` in a component was reactive, and `$:` marked derived values. Developers loved how little code it needed, but it had limits that grew with app size. Reactivity worked only at the top level of `.svelte` files, not in plain `.js` modules, and the rules for when `$:` re-ran surprised people. Runes made reactivity explicit with `$state` and `$derived` and let it work in `.svelte.js` and `.svelte.ts` files too. Some long-time users complained that Svelte was starting to look like other frameworks, but Svelte 5 shipped runes in October 2024, together with a migration script, and kept old-style components working. The lesson: implicit magic is pleasant in small examples and costly in large codebases, and explicit rules scale better.

### Shared state in .svelte.ts files

Runes also work in files ending in `.svelte.ts`, which makes shared state a small class:

```typescript
// src/lib/cart.svelte.ts
import type { CartItem, Product } from '#lib/types.ts';

export class Cart {
  items = $state<CartItem[]>([]);
  count = $derived(this.items.reduce((s, i) => s + i.quantity, 0));
  total = $derived(this.items.reduce((s, i) => s + i.product.price * i.quantity, 0));

  add(product: Product) {
    const line = this.items.find((i) => i.product.id === product.id);
    if (line) line.quantity++;            // deep reactivity: mutation is tracked
    else this.items.push({ product, quantity: 1 });
  }
}
```

Each user needs their own cart, so the layout creates one instance and shares it through **context**, which is scoped to one component tree and therefore to one request during server rendering:

```html
<!-- src/routes/+layout.svelte -->
<script lang="ts">
  import { setContext } from 'svelte';
  import { Cart } from '#lib/cart.svelte.ts';

  let { children } = $props();
  const cart = new Cart();
  setContext('cart', cart);        // children call getContext<Cart>('cart')
</script>

<header><a href="/">Mini Store</a> <a href="/checkout">Cart ({cart.count})</a></header>
{@render children()}
```

> **Common mistake:** Exporting `export const cart = new Cart();` from a module and importing it everywhere. In a browser-only app that is fine. In SvelteKit, the module is loaded once on the server and shared by every request, so all customers would write into the same cart during server rendering. Create per-user state inside a component (usually the root layout) and pass it down with context, or load it per request in a `load` function.

### Routing and loading data

SvelteKit routes are folders in `src/routes`. A `+page.svelte` file is the page. A `+page.server.ts` file next to it runs **only on the server** and exports a `load` function whose return value becomes the page's `data` prop.

```typescript
// src/routes/+page.server.ts
import type { PageServerLoad } from './$types';
import type { Product } from '#lib/types.ts';

const API = process.env.API_URL ?? 'http://localhost:3001';   // your NestJS API

export const load: PageServerLoad = async ({ fetch, url }) => {
  const q = url.searchParams.get('q') ?? '';
  const res = await fetch(`${API}/api/products?q=${encodeURIComponent(q)}`);
  const products: Product[] = await res.json();
  return { q, products };
};
```

```html
<!-- src/routes/+page.svelte -->
<script lang="ts">
  import { getContext } from 'svelte';
  import type { PageProps } from './$types';
  import type { Cart } from '#lib/cart.svelte.ts';
  import ProductCard from '#lib/ProductCard.svelte';

  let { data }: PageProps = $props();    // fully typed from the load function
  const cart = getContext<Cart>('cart');
</script>

<!-- A plain GET form: works without JavaScript, and SvelteKit makes it client-side -->
<form method="GET"><input name="q" value={data.q} placeholder="Search" /></form>

{#each data.products as p (p.id)}
  <ProductCard product={p} onadd={(prod) => cart.add(prod)} />
{:else}
  <p>No products found.</p>
{/each}
```

`./$types` is generated by SvelteKit for each route, so `data.products` has the right type without you writing it. The product detail page lives in `src/routes/products/[id]/`. Its `load` reads `params.id`, and when the API returns 404 it calls `error(404, 'Product not found')` from `@sveltejs/kit`, which renders the nearest `+error.svelte` page with the right status code.

> **Difference:** **`+page.server.ts` vs `+page.ts`.** A `load` in `+page.server.ts` always runs on the server, so it can use secrets, a database client or private APIs, and its result must be serialisable data. A `load` in `+page.ts` is **universal**: it runs on the server for the first request and in the browser for later navigations, so it must not use secrets, but it can return things like component classes. Use the server version for anything that touches private data.

### Forms with form actions

SvelteKit's answer to forms is the **form action**: a server function that receives a normal HTML form post. It works without JavaScript, and `use:enhance` upgrades it to a fetch request without a full reload.

```typescript
// src/routes/checkout/+page.server.ts
import { fail, redirect } from '@sveltejs/kit';
import type { Actions } from './$types';

export const actions = {
  default: async ({ request, fetch }) => {
    const data = await request.formData();
    const name = String(data.get('name') ?? '').trim();
    const phone = String(data.get('phone') ?? '');
    const address = String(data.get('address') ?? '').trim();
    const items = JSON.parse(String(data.get('items') ?? '[]'));

    if (name.length < 2 || !/^03\d{9}$/.test(phone) || address.length < 10) {
      // Return the values so the form can be refilled, with a 400 status.
      return fail(400, { name, phone, address, message: 'Please check your details' });
    }

    const res = await fetch(`${process.env.API_URL}/api/orders`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, phone, address, items }),
    });
    const { orderId } = await res.json();
    redirect(303, `/thanks/${orderId}`);     // 303: follow with a GET request
  },
} satisfies Actions;
```

```html
<!-- src/routes/checkout/+page.svelte -->
<script lang="ts">
  import { enhance } from '$app/forms';
  import { getContext } from 'svelte';
  import type { PageProps } from './$types';
  import type { Cart } from '#lib/cart.svelte.ts';

  let { form }: PageProps = $props();     // the value returned by fail(), if any
  const cart = getContext<Cart>('cart');
  const items = $derived(JSON.stringify(
    cart.items.map((i) => ({ productId: i.product.id, quantity: i.quantity }))));
</script>

<form method="POST" use:enhance>
  {#if form?.message}<p class="error">{form.message}</p>{/if}
  <input name="name" value={form?.name ?? ''} placeholder="Name" />
  <input name="phone" value={form?.phone ?? ''} placeholder="03001234567" />
  <textarea name="address">{form?.address ?? ''}</textarea>
  <input type="hidden" name="items" value={items} />
  <button disabled={cart.count === 0}>Place order (Rs {cart.total})</button>
</form>
```

> **Real-world example:** A food delivery app like **foodpanda** could build its live order-tracking page in SvelteKit. The page is server-rendered so it opens instantly from an SMS link, even on a cheap phone on a slow network. After hydration, a small Svelte component subscribes to a Socket.IO channel (Chapter 25) and moves the rider's marker on the map. Because Svelte compiles to direct DOM updates, updating one marker and one "arriving in 6 minutes" label every few seconds costs very little battery and CPU.

### Testing and deploying SvelteKit

Test files that use runes must also end in `.svelte.test.ts`, so the compiler processes them:

```typescript
// src/lib/cart.svelte.test.ts
import { describe, it, expect } from 'vitest';
import { Cart } from './cart.svelte.ts';

describe('Cart', () => {
  it('updates derived count and total', () => {
    const cart = new Cart();
    const kurta = { id: 1, name: 'Kurta', price: 2500, imageUrl: '', inStock: true };
    cart.add(kurta);
    cart.add(kurta);
    expect(cart.count).toBe(2);
    expect(cart.total).toBe(5000);
  });
});
```

For components, use `@testing-library/svelte` or Vitest's browser mode, and Playwright for whole pages. To deploy, the **adapter** in `vite.config.ts` decides the output:

| Adapter | Output | Run with |
|---|---|---|
| `adapter-auto` | Detects Vercel, Netlify or Cloudflare during their builds | The host |
| `adapter-node` | A Node.js server in `build/` | `node build` (in Docker or on a VPS) |
| `adapter-static` | Plain HTML, CSS and JS for every prerendered page | Any static host |
| `adapter-cloudflare`, `adapter-vercel`, `adapter-netlify` | Platform-specific functions | The platform |

> **Looking ahead:** SvelteKit's team calls **remote functions** its top priority. These are functions in `.remote.ts` files that you call from components like normal async functions, while they always run on the server, with type safety across the network. They depend on **async Svelte**, which allows `await` directly in components. Both are still behind experimental flags in SvelteKit 3. Expect them to become the main way to load and change data in SvelteKit, with `load` functions and form actions kept for compatibility. Learn `load` and form actions now, because they teach the server and client boundary that remote functions will hide.

> **In one line:** Svelte is a compiler that turns components with explicit runes into small direct DOM updates, and SvelteKit adds file-based routes, server `load` functions, progressive form actions and adapters for every host.

## 60.6 Astro: content first, islands of interactivity

> **The problem it solved:** By the late 2010s many content sites, such as blogs, documentation, marketing pages and online catalogues, were built as React or Vue apps. Each page downloaded and hydrated the whole framework just to show text and images, with one or two interactive widgets. In 2019 **Katie Sylor-Miller**, a frontend architect at **Etsy**, coined the term **islands architecture** for a different approach: render the page as static HTML, and hydrate only small, separate interactive regions. **Jason Miller**, creator of Preact, described the pattern in a widely read blog post in 2020. **Fred K. Schott** and his team built **Astro** around it, released 1.0 in August 2022, and founded The Astro Technology Company. On **16 January 2026** **Cloudflare** announced that the Astro team was joining the company, with Astro staying MIT-licensed and open source. Astro 6 followed in March 2026, and Astro 7 introduced a compiler written in Rust.

### Creating an Astro project

```bash
npm create astro@latest mini-store-site
cd mini-store-site
npx astro add vue svelte        # add UI framework integrations for islands
npx astro add node              # add an adapter for on-demand (server) pages
npm run dev                     # http://localhost:4321
```

```text
mini-store-site/
├── astro.config.mjs         integrations and adapter
├── src/
│   ├── pages/               file-based routes (.astro, .md, endpoints .ts)
│   │   ├── index.astro               → /
│   │   └── products/[id].astro       → /products/42
│   ├── layouts/Layout.astro  shared HTML frame
│   ├── components/          .astro components and framework islands
│   ├── content/guides/      Markdown files for a content collection
│   ├── content.config.ts    collection definitions and schemas
│   ├── actions/index.ts     type-safe server functions for forms
│   └── stores/cart.ts       nanostores shared between islands
└── public/                  static files
```

```javascript
// astro.config.mjs
import { defineConfig } from 'astro/config';
import vue from '@astrojs/vue';
import svelte from '@astrojs/svelte';
import node from '@astrojs/node';

export default defineConfig({
  integrations: [vue(), svelte()],
  adapter: node({ mode: 'standalone' }),   // pages default to static; opt in per page
});
```

### Astro components

An `.astro` file has a **frontmatter** script between `---` fences, which runs on the server (or at build time) and never reaches the browser. Below it is HTML with JSX-like expressions.

```html
---
// src/pages/index.astro
import Layout from '../layouts/Layout.astro';
import AddToCart from '../components/AddToCart.vue';
import CartCount from '../components/CartCount.svelte';
import type { Product } from '../types';

// Top-level await: runs at build time for a static page.
const products: Product[] = await fetch('http://localhost:3001/api/products')
  .then((r) => r.json());
---
<Layout title="Mini Store">
  <CartCount client:load />
  <ul>
    {products.map((p) => (
      <li>
        <a href={`/products/${p.id}`}>{p.name}</a> Rs {p.price}
        <AddToCart product={p} client:visible />
      </li>
    ))}
  </ul>
</Layout>
```

Everything in this page is plain HTML, except the two components with a `client:` directive. Those are **islands**: Astro renders them to HTML on the server, then ships their JavaScript and hydrates them in the browser.

| Directive | When the island hydrates |
|---|---|
| (none) | Never. The component renders to static HTML only |
| `client:load` | Immediately on page load |
| `client:idle` | When the browser is idle |
| `client:visible` | When the component scrolls into view |
| `client:media="(max-width: 640px)"` | When a CSS media query matches |
| `client:only="vue"` | Skip server rendering; render only in the browser |

> **Common mistake:** Adding a Vue or React component to an Astro page and wondering why its button does nothing. Without a `client:` directive, Astro renders the component to static HTML and sends no JavaScript for it, so event handlers never attach. This is the correct default for content, but every interactive component needs a directive. Choose the lightest one that works: `client:visible` for things below the fold, `client:load` only for what must work at once.

### Sharing state between islands

Islands are separate apps, possibly in different frameworks, so they cannot share a Pinia store or a Svelte context. The Astro docs recommend **nanostores**, a tiny framework-agnostic store library:

```typescript
// src/stores/cart.ts
import { atom } from 'nanostores';
export const cartCount = atom(0);
```

```html
<!-- src/components/AddToCart.vue -->
<script setup lang="ts">
import { cartCount } from '../stores/cart';
import type { Product } from '../types';
defineProps<{ product: Product }>();
</script>

<template>
  <button @click="cartCount.set(cartCount.get() + 1)">Add {{ product.name }}</button>
</template>
```

```html
<!-- src/components/CartCount.svelte -->
<script lang="ts">
  import { cartCount } from '../stores/cart';
</script>

<!-- nanostores atoms follow the Svelte store contract, so $cartCount subscribes -->
<span>Cart: {$cartCount}</span>
```

A Vue island writes and a Svelte island reads, in the same page.

### Routing, static paths and on-demand pages

By default every Astro page is **prerendered** to HTML at build time. A dynamic route must tell Astro which pages to build with `getStaticPaths`:

```html
---
// src/pages/products/[id].astro
import Layout from '../../layouts/Layout.astro';
import type { Product } from '../../types';

export async function getStaticPaths() {
  const products: Product[] = await fetch('http://localhost:3001/api/products')
    .then((r) => r.json());
  return products.map((product) => ({ params: { id: String(product.id) }, props: { product } }));
}

const { product } = Astro.props;
---
<Layout title={product.name}>
  <h1>{product.name}</h1>
  <p>Rs {product.price}</p>
</Layout>
```

For pages that must be fresh on every request, such as an order status page, add `export const prerender = false;` to the frontmatter. With the Node adapter installed, Astro renders that page on the server per request, where `Astro.params`, `Astro.cookies` and `Astro.request` are available.

A **server island** mixes the two. With the `server:defer` directive, the page is cached as static HTML, and one component, such as "Recommended for you", is rendered separately on the server and filled in after the page loads:

```html
<RecommendedProducts server:defer>
  <p slot="fallback">Loading your recommendations...</p>
</RecommendedProducts>
```

> **Difference:** **Client islands vs server islands.** A client island (`client:visible`) is a UI framework component whose JavaScript runs in the browser, for interactivity such as an add-to-cart button. A server island (`server:defer`) is rendered on the server in a separate request after the main page, for personalised or slow content such as recommendations or a logged-in user's name, and it sends HTML, not framework JavaScript. Use client islands for clicks and typing, server islands to keep the main page cacheable while some parts are personal.

### Content collections and actions

**Content collections** load structured content, such as Markdown buying guides, and check it against a Zod schema at build time:

```typescript
// src/content.config.ts
import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

const guides = defineCollection({
  loader: glob({ base: './src/content/guides', pattern: '**/*.md' }),
  schema: z.object({
    title: z.string(),
    pubDate: z.coerce.date(),
    category: z.enum(['fashion', 'electronics', 'home']),
  }),
});

export const collections = { guides };
```

A page then calls `await getCollection('guides')` from `astro:content`, and a Markdown file with a missing `title` fails the build instead of producing a broken page.

**Actions** are type-safe server functions. They validate input with Zod and can be the target of a plain HTML form:

```typescript
// src/actions/index.ts
import { defineAction } from 'astro:actions';
import { z } from 'astro/zod';

export const server = {
  subscribe: defineAction({
    accept: 'form',                                    // read from FormData
    input: z.object({ email: z.email() }),
    handler: async ({ email }) => {
      // Save to your database or mailing service here (server only).
      return { message: `Subscribed ${email}` };
    },
  }),
};
```

In an on-demand page, `<form method="POST" action={actions.subscribe}>` submits to it, and `Astro.getActionResult(actions.subscribe)` reads the result. From an island, `await actions.subscribe(formData)` calls it like a function.

### Testing and deploying Astro

Test plain TypeScript and island components with Vitest, using `getViteConfig()` from `astro/config` in `vitest.config.ts` so tests understand Astro's imports. Test whole pages with Playwright against `npm run preview`.

```bash
npm run build             # static pages and assets into dist/ (dist/client with an adapter)
npm run preview           # check the production build locally
node ./dist/server/entry.mjs   # run on-demand pages with the Node adapter
```

A fully static Astro site (no adapter) deploys to any static host or CDN. With an adapter, deploy like a Node.js app, or use the Cloudflare, Vercel or Netlify adapters.

> **Real-world example:** Your **Pillpoint** pharmacy app could put an Astro site in front of the Next.js app: the home page, "how it works", city pages such as "pharmacies in Lahore" and a blog of health guides, all prerendered and almost free of JavaScript, so they score well on Core Web Vitals and search. A single `client:visible` search box island sends users into the Next.js app with their query. Your **portfolio** could do the same: Markdown case studies in a content collection, one island for the contact form, and an action that validates the form with Zod on the server.

> **From the past:** The islands idea came from production work rather than theory. When Katie Sylor-Miller described "component islands" in 2019, she was working on **Etsy's** frontend, a large site where most of each page was content but some parts, such as favourites and the cart, had to be interactive. In 2020 Jason Miller's post "Islands Architecture" laid out the pattern in detail: server-render HTML for the whole page, put placeholders around interactive widgets, and hydrate each widget independently so a slow one does not block the rest. Astro, and later "partial hydration" features in other frameworks, made the idea mainstream. The lesson: measure how much of your page is really interactive before shipping a whole SPA for it.

> **Looking ahead:** Since joining Cloudflare in January 2026, Astro has rebuilt its dev server on Vite's environment API so that local development can run in the same runtime as production, including Cloudflare's `workerd`, and Astro 7 introduced a compiler written in Rust. Expect Astro to keep moving towards edge deployment, live content collections that fetch data per request, and built-in caching. Astro remains host-independent, but expect its Cloudflare integration to be the most polished. Learn the islands model and HTTP caching headers well: they carry over to every content-heavy framework.

> **In one line:** Astro renders pages to HTML on the server or at build time and sends JavaScript only for the islands you mark with a `client:` directive, which makes it the natural choice for content-heavy sites.

## 60.7 Comparing them with React and Next.js

### The same idea in four syntaxes

You already know React well. This table maps each React habit to the other three UI frameworks. Astro is left out because it uses whichever of them you choose for its islands.

| Concept | React | Vue 3 | Angular | Svelte 5 |
|---|---|---|---|---|
| Local state | `const [n, setN] = useState(0)` | `const n = ref(0)` | `n = signal(0)` | `let n = $state(0)` |
| Update state | `setN(n + 1)` | `n.value++` | `n.update(v => v + 1)` | `n++` |
| Derived value | Plain expression or `useMemo` | `computed(() => n.value * 2)` | `computed(() => n() * 2)` | `$derived(n * 2)` |
| Side effect | `useEffect(fn, [n])` | `watch(n, fn)` or `watchEffect` | `effect(fn)` | `$effect(fn)` |
| Props in | Function parameter | `defineProps` | `input()` | `$props()` |
| Events out | Callback prop | `defineEmits` | `output()` | Callback prop |
| Conditional | `{ok && <A />}` | `v-if` | `@if` | `{#if}` |
| List | `items.map(...)` with `key` | `v-for` with `:key` | `@for` with `track` | `{#each}` with `(key)` |
| Two-way input | `value` plus `onChange` | `v-model` | `[formField]` or `model()` | `bind:value` |
| Children or markup | `children` prop | Slots | Content projection (`ng-content`) | Snippets and `{@render}` |
| Shared state | Context, Zustand, Redux | Pinia | Service with DI | Class in `.svelte.ts` plus context |
| Meta-framework | Next.js | Nuxt | Built-in SSR | SvelteKit |
| Re-render unit | Whole component function | Only what read the changed ref | Only what read the changed signal | Only what read the changed state |

Read the last row twice. It is the deepest difference. In React, a state change re-runs the whole component and its children unless you memoise. In the other three, components are set up once and only the exact bindings that read a changed value update. That is why Vue, Angular and Svelte have no rules like "hooks must not be called inside conditions" and no dependency arrays.

### Strengths and trade-offs

| | React and Next.js | Vue and Nuxt | Angular | Svelte and SvelteKit | Astro |
|---|---|---|---|---|---|
| Learning curve | Medium; many choices | Gentle | Steep at first | Gentle | Gentle |
| Decides for you | Little | A fair amount | Almost everything | A fair amount | Content structure |
| Typical runtime size | Medium | Small to medium | Larger | Very small | Near zero by default |
| Best at | Large ecosystems, jobs | Fast productive teams, gradual adoption | Large enterprise apps, long-lived teams | Fast, small interactive UIs | Content and marketing sites |
| Typical users | Startups to big tech | Startups, agencies, Asia and Europe | Banks, governments, large companies | Media, startups, dashboards | Docs, blogs, landing pages |
| Mobile story | React Native | Capacitor, NativeScript | Ionic, NativeScript | Capacitor | Not applicable |

> **Difference:** **Next.js vs Nuxt vs SvelteKit vs Astro.** The first three are app frameworks: every page can be interactive, the whole UI framework hydrates in the browser, and they excel at dashboards, stores and logged-in apps. Astro is a content framework: pages are HTML by default and only islands hydrate, so it excels at sites where most of the page is reading, not clicking. Next.js has React Server Components, which also cut client JavaScript but inside a React app. Nuxt and SvelteKit offer per-route rules for static, cached or dynamic rendering. Pick an app framework when most screens are interactive and Astro when most are content.

> **Difference:** **Templates vs JSX.** Vue, Angular and Svelte use HTML-based templates with special attributes or blocks (`v-if`, `@if`, `{#if}`). React uses JSX, where markup is JavaScript and you use normal `map` and ternaries. Templates are easier for designers and let the compiler optimise because it knows which parts are static. JSX gives the full power of JavaScript in markup and needs no new syntax for loops. Vue also supports JSX if you want it, but templates are the norm.

> **Looking ahead:** Fine-grained reactivity is spreading everywhere. **Vue 3.6** adds **Vapor Mode**, an opt-in compile mode that, like Svelte, skips the virtual DOM and generates direct DOM updates; it was in release candidate stage in late 2026. Angular rebuilt itself on signals. A proposal to add **signals** to JavaScript itself has been at TC39, the committee that designs the language, since April 2024, with authors from the Angular, Vue, Svelte, Solid and other teams. Expect frameworks to converge on signals, with JSX or templates as the main remaining difference. If you understand `signal`, `computed` and `effect` in one framework, you understand them in all of them.

> **In one line:** React re-runs components and diffs a virtual DOM, while Vue, Angular and Svelte track exactly which values each binding reads; everything else is syntax and how many decisions the framework makes for you.

## 60.8 Choosing a framework

When a client or employer lets you choose, ask these questions in order:

1. **What does the team already know?** A team that knows React will ship faster in Next.js than in a "better" framework they must learn. This usually decides it.
2. **Is it mostly content or mostly app?** A marketing site, blog, docs or catalogue fits Astro. A dashboard, store checkout or admin panel fits an app framework.
3. **How big and long-lived is it?** Many teams, strict structure and a ten-year life favour Angular. A small team that wants speed favours Vue or Svelte.
4. **What is the hiring market?** In Pakistan and the Gulf, React and Angular jobs are the most common, Vue is strong in agencies and in many Asian and European companies, and Svelte and Astro jobs are fewer but growing.
5. **What does it need to integrate with?** A Laravel backend often pairs with Vue through Inertia. A Firebase or Google Cloud shop may prefer Angular with AngularFire. A Cloudflare deployment fits Astro well.

> **Real-world example:** A payments app like **JazzCash** or a bank's internet banking site could choose Angular for its web portal. The portal has dozens of forms (transfers, bill payments, beneficiaries) with strict validation, many developers across several teams, regular security audits, and must be maintained for years. Angular's DI makes it easy to swap a real `PaymentsService` for a fake in tests. Its CLI generates every feature in the same shape, and `ng update` runs automatic migrations between versions. The same company's public marketing pages could be a separate Astro site that ships almost no JavaScript.

> **Tip:** On a freelance job in an unfamiliar framework, spend the first hour reading three files: the package manifest (versions), the router (what pages exist) and one store or service (how state flows). Then build one small feature end to end before estimating anything bigger. Because every framework does the same five jobs (section 60.1), you are learning where they live, not how to program.

## 60.9 Putting it all together: a mini store with Nuxt and Astro

This section joins the pieces into one deployable project for an online store like **Daraz**, on a small scale. The Nuxt app is the shop (catalogue, cart, checkout). An Astro site serves the marketing pages and sends shoppers into the shop.

```text
  Browser
     │
     │  https://example.pk/              https://shop.example.pk/
     ▼                                         ▼
  Astro site (static, CDN)               Nuxt app (Node.js in Docker)
  home, guides, city pages               app/pages: list, product, checkout
  one search island ─── link with ?q ──► server/api: products, orders (BFF)
                                               │
                                               ▼
                                         NestJS API ─► PostgreSQL
                                         (Chapter 23)  (Prisma, Chapter 31)
```

### The server side: catalogue and orders

The Nuxt server routes act as a backend for frontend. The product routes were shown in section 60.3. The order route validates the body with **Zod** before forwarding it, because a browser can send anything:

```typescript
// server/api/orders.post.ts
import { z } from 'zod';

const OrderSchema = z.object({
  name: z.string().trim().min(2),
  phone: z.string().regex(/^03\d{9}$/),
  address: z.string().trim().min(10),
  items: z.array(z.object({
    productId: z.number().int().positive(),
    quantity: z.number().int().min(1).max(20),
  })).min(1),
});

export default defineEventHandler(async (event) => {
  // Throws a 400 error with Zod's details if the body is invalid.
  const order = await readValidatedBody(event, OrderSchema.parse);
  const config = useRuntimeConfig(event);

  // Forward to the real backend. The API key never reaches the browser.
  return await $fetch<{ orderId: number }>(`${config.apiBase}/orders`, {
    method: 'POST',
    body: order,
    headers: { 'x-api-key': config.ordersApiKey },
  });
});
```

Add `apiBase: 'http://localhost:3001'` next to `ordersApiKey` in the `runtimeConfig` from section 60.3, and override both in production with the environment variables `NUXT_API_BASE` and `NUXT_ORDERS_API_KEY`. Prices are never taken from the browser. The NestJS API looks up each `productId` in PostgreSQL and computes the total itself.

### The client side: a cart that survives a refresh

The Pinia store from section 60.2 works unchanged in Nuxt. One addition saves the cart in the browser:

```typescript
// app/stores/cart.ts  (additions inside the setup store, before the return)
if (import.meta.client) {                       // never runs during server rendering
  const saved = localStorage.getItem('cart');
  if (saved) items.value = JSON.parse(saved);
  watch(items, (v) => localStorage.setItem('cart', JSON.stringify(v)), { deep: true });
}
```

The server cannot read `localStorage`, so it always renders an empty cart, while the browser may restore three items. If the header showed the count during server rendering, the HTML from the server ("Cart (0)") would not match the browser's first render ("Cart (3)"), a **hydration mismatch**. Nuxt's `ClientOnly` component avoids this by rendering its content only in the browser:

```html
<!-- in app/layouts/default.vue -->
<ClientOnly>
  <NuxtLink to="/checkout">Cart ({{ cart.count }})</NuxtLink>
  <template #fallback><NuxtLink to="/checkout">Cart</NuxtLink></template>
</ClientOnly>
```

> **Common mistake:** Reading browser-only values (`localStorage`, `window.innerWidth`, the current time) while rendering a server-rendered page. The server and browser produce different HTML, the framework logs a hydration mismatch warning, and the page may flicker or attach events to the wrong elements. This applies equally to Next.js, Nuxt, SvelteKit, Angular SSR and Astro islands. Read such values after mount (`onMounted`, `afterNextRender`, `$effect`, `useEffect`) or wrap the part in a client-only component.

The checkout page is the Vue form from section 60.2 with one change: it posts with `$fetch` inside the event handler, which is the right tool for actions, and empties the cart on success:

```typescript
// app/pages/checkout.vue  (inside script setup; the template is as in section 60.2)
const errorMessage = ref('');                     // shown under the form

async function placeOrder() {
  errorMessage.value = '';
  try {
    const { orderId } = await $fetch('/api/orders', {
      method: 'POST',
      body: {
        ...form,
        items: cart.items.map((i) => ({ productId: i.product.id, quantity: i.quantity })),
      },
    });
    cart.items = [];                               // empty the cart after success
    await navigateTo(`/thanks/${orderId}`);
  } catch {
    errorMessage.value = 'Please check your details and try again.';  // 400 from Zod
  }
}
```

Because `$fetch` knows the type returned by `server/api/orders.post.ts`, `orderId` is typed as a number without any manual interface. This end-to-end type safety is one of Nuxt's quiet strengths.

### Shipping it

The Nuxt app runs in a container (Chapter 33). The multi-stage Dockerfile builds once and copies only `.output/` into a small runtime image:

```dockerfile
# Dockerfile for the Nuxt shop
FROM node:22-alpine AS build
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
RUN npm run build

FROM node:22-alpine
WORKDIR /app
ENV NODE_ENV=production PORT=3000
COPY --from=build /app/.output ./.output
EXPOSE 3000
USER node
CMD ["node", ".output/server/index.mjs"]
```

The Astro marketing site has no adapter, so `npm run build` produces `dist/`, which any CDN or static host can serve. A GitHub Actions workflow (Chapter 34) runs `npm test` and `npm run build` for both projects, pushes the shop image to a registry and uploads the Astro `dist/` folder.

> **Real-world example:** A large online store like **Daraz** could split its frontend the same way at a much bigger scale. Category and campaign landing pages ("11.11 sale") are prerendered or cached with `swr` route rules, so a traffic spike hits the CDN rather than the servers. Product pages are server-rendered and cached for a minute, so prices stay fresh. Cart and checkout are rendered per request and never cached, because they are personal. Search results are server-rendered for search engines, with filters as islands or client components. Each route gets the cheapest rendering mode that is still correct.

You can rebuild this same store in any framework from this chapter. The routes, the cart store, the BFF validation, the hydration rule and the Docker image all map one to one. Only the syntax changes.

## Frontend frameworks cheat sheet

| Task | Vue / Nuxt | Angular | Svelte / SvelteKit | Astro |
|---|---|---|---|---|
| Create | `npm create vue@latest`, `npm create nuxt@latest` | `ng new app` | `npx sv create app` | `npm create astro@latest` |
| Dev server port | 5173 / 3000 | 4200 | 5173 | 4321 |
| State | `ref`, `reactive` | `signal` | `$state` | Island framework's state |
| Derived | `computed` | `computed`, `linkedSignal` | `$derived` | Island framework's |
| Shared state | Pinia | `@Injectable` service | `.svelte.ts` class plus context | nanostores |
| Page routes | `router/index.ts` / `app/pages/` | `app.routes.ts` | `src/routes/+page.svelte` | `src/pages/*.astro` |
| Page data | `useFetch` | `httpResource` | `load` in `+page.server.ts` | Frontmatter `await fetch` |
| Server endpoints | `server/api/*.get.ts` | Express in `server.ts` | `+server.ts` | `src/pages/api/*.ts`, actions |
| Forms | `v-model` plus validation | Signal Forms | Form actions plus `use:enhance` | Actions |
| Unit tests | Vitest plus Vue Test Utils | `ng test` (Vitest) plus TestBed | Vitest, `.svelte.test.ts` | Vitest with `getViteConfig` |
| Build | `npm run build` | `ng build` | `npm run build` | `npm run build` |
| Output | `dist/` / `.output/` | `dist/app/browser` (+ `server`) | Depends on adapter | `dist/` |

## Chapter summary

- Every frontend framework does five jobs: components, reactivity, routing, data and build. UI frameworks handle the first two, and meta-frameworks (Next.js, Nuxt, SvelteKit, Astro) add routing, server rendering and builds.
- React re-runs component functions and diffs a virtual DOM. Vue, Angular signals and Svelte runes use **fine-grained reactivity**, updating only the bindings that read changed state.
- **Vue 3** uses single-file components, `script setup`, `ref`, `reactive`, `computed` and `watch`, with `defineProps`, `defineEmits`, `defineModel`, slots and composables. **Pinia** holds shared state and **Vue Router** maps URLs to views.
- **Nuxt 4** adds the `app/`, `server/` and `shared/` folders, file-based pages, `useFetch` for server-and-client data, Nitro server routes, `useState`, route middleware and per-route rendering rules. It builds to `.output/`.
- **Angular** is a full platform: standalone components with decorators, built-in control flow (`@if`, `@for`, `@defer`), signals (`signal`, `computed`, `effect`, `linkedSignal`), `input()` and `output()`, services with dependency injection, a router with guards, `httpResource`, Signal Forms, Vitest-based tests and built-in SSR. It is zoneless by default.
- **Svelte 5** compiles components with runes (`$state`, `$derived`, `$effect`, `$props`) to direct DOM updates. **SvelteKit 3** adds file-based routes, `load` functions, form actions with `use:enhance`, and adapters, configured in `vite.config.ts`.
- **Astro** renders HTML by default and hydrates only **islands** marked with `client:` directives. It adds server islands, content collections with Zod schemas, actions and on-demand pages through adapters.
- In server-rendered apps, never keep per-user state in module-level variables, never read browser-only values during rendering, and keep secrets in server-only code.
- Choose by team skills first, then by content versus app, size and lifetime, hiring market and integrations.

## Key terms

| Term | Simple meaning |
|---|---|
| Meta-framework | A framework built on a UI framework that adds routing, server rendering and builds (Next.js, Nuxt, SvelteKit) |
| Fine-grained reactivity | Updating only the exact parts of the page that read a changed value |
| Virtual DOM | A tree of plain objects that React compares with the previous tree to find DOM changes |
| Hydration | The browser attaching JavaScript and event handlers to HTML that the server rendered |
| Hydration mismatch | When the browser's first render differs from the server HTML |
| Single-file component (SFC) | A `.vue` file holding a component's script, template and style |
| `ref` / `reactive` | Vue's reactive wrapper for any value / reactive proxy for an object |
| `computed` | A cached value derived from reactive state (Vue and Angular) |
| Composable | A Vue function starting with `use` that packages reactive logic |
| Pinia | Vue's official store library for shared state |
| `useFetch` | Nuxt's data function that fetches on the server and reuses the result in the browser |
| Nitro | Nuxt's server engine, which builds server routes for many hosts |
| Route rules | Nuxt settings that choose prerender, cache or SPA mode per URL pattern |
| Standalone component | An Angular component that lists its own imports, without an NgModule |
| Signal | A reactive value read by calling it, such as `count()` in Angular |
| Dependency injection (DI) | The framework creating services and passing them to the classes that need them |
| Zoneless | Angular change detection driven by signals instead of Zone.js |
| `httpResource` | Angular's signal-based HTTP request that re-runs when its inputs change |
| Signal Forms | Angular's form system built from a model signal and a schema of rules |
| Rune | A `$`-prefixed Svelte 5 keyword such as `$state` or `$derived` |
| `load` function | A SvelteKit function that fetches a page's data before it renders |
| Form action | A SvelteKit server function that handles a posted HTML form |
| Adapter | A plugin that turns a SvelteKit or Astro build into output for a specific host |
| Island | An interactive component on an otherwise static Astro page |
| Client directive | An Astro attribute such as `client:visible` that decides when an island hydrates |
| Server island | An Astro component rendered on the server after the main page, marked `server:defer` |
| Content collection | A typed, validated set of Markdown or data files in Astro |
| Backend for frontend (BFF) | A thin server layer that serves one frontend, holds secrets and shapes data |

## Exercises

1. Create a Vue project with `npm create vue@latest`. Build a counter with `ref` and a "double" value with `computed`. Then rewrite it with `reactive` and explain in two sentences which you prefer and why.
2. Write a `useLocalStorage(key, initial)` composable in Vue that returns a ref and saves every change with `watch`. Use it to remember the search text on the product list page.
3. Build the Vue mini store from section 60.2 against a fake API (for example a JSON file served by `npx json-server`). Add a "remove from cart" button and a test for the store's `remove` action.
4. Move the same app to Nuxt 4. Replace `useProducts` with `useFetch`, add a `server/api/products.get.ts` route, and view the page source to confirm the products are in the server-rendered HTML.
5. In Nuxt, add route rules so that `/` is prerendered, `/products/**` uses `swr: 60` and `/checkout` is client-only. Run `npm run build` and look in `.output/public` for the prerendered home page.
6. Create an Angular app with `ng new`. Write a `CartService` with signals and a `CartBadge` component. Write a TestBed test that adds two items through the service and checks the badge text.
7. In Angular, build the product list with `httpResource` and a search signal. Open the browser's Network tab and confirm that typing quickly cancels earlier requests.
8. Build the Angular checkout form with Signal Forms. Add a rule that the address must contain a city from a fixed list, and show the error only after the field is touched.
9. Create a SvelteKit 3 project with `npx sv create`. Build the product list with a `+page.server.ts` load function and a GET search form. Turn off JavaScript in the browser and confirm search still works.
10. Add the checkout form action in SvelteKit with `fail` and `use:enhance`. Submit an invalid phone number and confirm the other fields keep their values.
11. Build an Astro site with a Vue `AddToCart` island and a Svelte `CartCount` island that share a nanostore. Compare the JavaScript downloaded with `client:load` versus `client:visible` in the Network tab.
12. Add a content collection of three Markdown buying guides to the Astro site with a Zod schema. Remove the `title` from one file and read the build error.
13. Write the same "todo list with a remaining count" in React, Vue, Angular and Svelte. Count the lines in each and list two things that each framework made easier or harder.
14. Containerise the Nuxt shop with the Dockerfile from section 60.9, run it with `docker run -p 3000:3000`, and pass `NUXT_API_BASE` as an environment variable. Explain why the API key is not visible in the browser's page source.

## Interview questions

> **Interview:** How does Vue's reactivity differ from React's rendering model?

React keeps state in hooks, and when state changes it re-runs the whole component function, builds a new virtual DOM tree and diffs it against the old one to find the DOM changes. Children re-render too unless they are memoised, which is why React has `useMemo`, `useCallback` and `React.memo`. Vue 3 wraps state in refs and Proxy-based reactive objects. When a computed value, watcher or template renders, Vue records which reactive properties it read. When one changes, Vue re-runs only the effects that depend on it. Vue still uses a virtual DOM inside each component, but updates are limited to the components that actually depend on the changed data, so memoisation is rarely needed. Vue 3.6's Vapor Mode goes further and removes the virtual DOM for components that opt in. The practical result is that Vue components set up once and have no dependency arrays, but you must keep values reactive, for example by using `toRefs` or `storeToRefs` instead of plain destructuring.

> **Interview:** In Nuxt, why should you use `useFetch` for page data instead of calling `$fetch` directly in `script setup`?

When a page is server-rendered, `script setup` runs on the server and then again in the browser during hydration. A direct `$fetch` call would therefore make the request twice: once on the server and once in the browser, and the browser might briefly show different data. `useFetch` runs the request during server rendering, stores the result in the page payload under a key, and the browser reuses that result during hydration without a second request. It also gives reactive `data`, `status`, `error` and `refresh`, and refetches when reactive query options change. `$fetch` is still right inside event handlers such as submitting a form, where there is no server render to share.

> **Interview:** What are Angular signals, and why did Angular move away from Zone.js?

A signal is a reactive value that you read by calling it, such as `count()`, and change with `set` or `update`. `computed` derives cached values and `effect` runs side effects. When a template reads a signal, Angular records the dependency, so when the signal changes it knows exactly which components need checking. Zone.js worked differently: it patched browser APIs such as timers, promises and events so Angular could guess when something might have changed, then it checked the component tree. That approach added bundle size, made stack traces harder to read, triggered unnecessary checks and failed for changes made outside its patched APIs. With signals Angular has precise change notifications, so since Angular 21 new apps are zoneless by default, and Angular 22 made `OnPush` the default for components.

> **Interview:** Explain dependency injection in Angular and how you would provide a different implementation in a test.

Dependency injection means a class declares what it needs and the framework supplies it, instead of the class creating its own dependencies. In Angular, a service is marked with `@Injectable`, and `providedIn: 'root'` registers one shared instance for the app. Components and other services ask for it with `inject(CartService)`. Injectors form a tree, so a component or route can provide its own instance that overrides the root one for its subtree. In a test I would call `TestBed.configureTestingModule({ providers: [{ provide: PaymentsService, useValue: fakePayments }] })`, so every component that injects `PaymentsService` gets the fake. This lets me test a component without real HTTP calls, the same pattern as overriding providers in NestJS testing.

> **Interview:** What are Svelte 5 runes, and what problem did they solve compared with Svelte 4?

Runes are compiler keywords that start with `$`: `$state` for reactive state, `$derived` for computed values, `$effect` for side effects and `$props` for props. In Svelte 4, any top-level `let` in a component was implicitly reactive and `$:` marked reactive statements. That was concise, but reactivity only worked at the top level of `.svelte` files, not in plain modules or nested functions, and the rules for when `$:` ran were easy to get wrong. Runes make reactivity explicit and work in `.svelte.ts` files too, so shared state can be a normal class with `$state` fields. `$state` objects and arrays are deeply reactive proxies, so mutations such as `items.push(x)` are tracked. Svelte 5 still compiles to direct DOM updates without a virtual DOM.

> **Interview:** What is the islands architecture, and when would you choose Astro over Next.js?

Islands architecture renders the whole page as HTML on the server or at build time and hydrates only small, independent interactive components, called islands, instead of hydrating the entire page as one app. In Astro, any component without a `client:` directive becomes static HTML with no JavaScript, and directives such as `client:visible` decide when each island loads. I would choose Astro for content-heavy sites such as marketing pages, blogs, documentation and catalogues, where most of the page is reading and fast loading and search ranking matter most. I would choose Next.js for apps where most screens are interactive, such as dashboards, checkouts and logged-in areas, or when the team wants one React codebase for everything. They also combine well: an Astro marketing site in front of a Next.js or Nuxt app.

> **Interview:** What is a hydration mismatch, and how do you prevent one?

In a server-rendered app the server sends HTML, and the browser then runs the same components to attach event handlers. If the browser's first render produces different HTML from the server's, that is a hydration mismatch. The framework warns, may re-render the whole section, and can briefly show wrong content. Common causes are reading browser-only values during render (`localStorage`, `window` size), using the current time or random numbers, and invalid HTML nesting. To prevent it, render the same thing on both sides first, then read browser-only values after mount (`onMounted` in Vue, `afterNextRender` in Angular, `$effect` in Svelte, `useEffect` in React), or wrap the part in a client-only component such as Nuxt's `ClientOnly` or Astro's `client:only`.

> **Interview:** How would you protect against one user's data leaking to another in a server-rendered frontend?

The risk is state that lives at module level. On the server, a module is loaded once and shared by every request, so a variable like a global cart store or a cached "current user" can carry one person's data into another person's page. I keep per-user state request-scoped: Nuxt's `useState` and Pinia stores created per request, SvelteKit context set in the root layout or data returned from `load`, Angular services provided per application instance in SSR. I never cache responses that depend on cookies unless the cache key includes the user, and I mark personal pages as uncached in route rules or headers. Server routes and `load` functions also check the session themselves instead of trusting route middleware, and secrets stay in server-only config.
