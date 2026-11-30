# Chapter 13: Tailwind CSS

Chapter 12 (CSS) taught you the language browsers use for style: selectors, the cascade, the box model, Flexbox, Grid and custom properties. Knowing CSS well is not optional. But on real projects, *organising* CSS is often harder than writing it. You invent class names such as `.donor-card__header--urgent`, you are afraid to delete old rules because something somewhere might still use them, and the stylesheet grows a little every week and never shrinks.

Tailwind CSS is the most popular answer to that problem today. Instead of writing your own classes in a separate file, you compose small, single-purpose classes such as `flex`, `p-4` and `text-red-600` directly in your markup. A build step reads your files, sees which classes you used, and produces a small stylesheet containing only those. Your portfolio site uses Tailwind v4, and so do most Next.js projects created with `create-next-app`.

This chapter starts with why Tailwind exists and what a single utility class really is. It then covers installation in Next.js with Tailwind v4, every major family of utilities, responsive design, states, dark mode, design tokens with `@theme`, custom utilities, the tools professionals use to manage class names in React (`clsx`, `tailwind-merge`, `cva`), component libraries such as shadcn/ui, and finally a complete, responsive Pillpoint search page.

**What you will learn in this chapter**

- The problem utility-first CSS solved, and how it differs from "semantic" CSS
- How Tailwind turns class names in your files into a CSS file
- Installing Tailwind v4 in Next.js, and how the files connect (`postcss.config.mjs`, `globals.css`, `layout.tsx`)
- How to read any utility class: variant, utility, value, modifier
- Spacing, sizing, colour, typography, borders, shadows, effects and transitions
- Flexbox and Grid layouts with utilities
- Responsive design with breakpoint prefixes and container queries
- States: `hover`, `focus-visible`, `group`, `peer`, `has-*`, `data-*`, `aria-*` and more
- Dark mode, both automatic and with a toggle
- Arbitrary values, arbitrary properties and arbitrary variants
- Design tokens with `@theme`, and how your portfolio's `globals.css` uses `@theme inline`
- Custom utilities (`@utility`), custom variants (`@custom-variant`), `@layer`, `@apply` and when not to use it
- What changed from Tailwind v3 (`tailwind.config.js`) to v4 (CSS-first configuration)
- Managing classes in React with `clsx`, `tailwind-merge`, a `cn()` helper and `cva`
- Component libraries: Radix, Headless UI and shadcn/ui
- Building a responsive card, a navbar and a dashboard layout
- Performance, browser support, and Tailwind compared with plain CSS, CSS Modules and Bootstrap

> **Analogy:** Throughout this chapter, think of styling a page like **furnishing a house with LEGO**. Traditional CSS is ordering custom furniture: every piece is designed for one room, has its own name, and is hard to reuse elsewhere. Tailwind is a big box of standard LEGO bricks: small, simple, identical everywhere, and you build anything by combining them. The design tokens in `@theme` decide which brick sizes and colours exist in your box. The build step is a helper who looks at what you built and packs only the bricks you actually used.

## 13.1 The problem Tailwind solved

### Semantic CSS and its pain

For many years the recommended way to write CSS was **semantic class names**: name the class after *what the thing is*, not how it looks. A donor card gets `class="donor-card"`, and a separate stylesheet decides what `.donor-card` looks like.

```html
<div class="donor-card">
  <h3 class="donor-card__name">Ayesha Khan</h3>
  <span class="donor-card__badge donor-card__badge--urgent">O-</span>
</div>
```

```css
.donor-card { display: flex; gap: 1rem; padding: 1.5rem; border-radius: 0.75rem; }
.donor-card__name { font-size: 1.125rem; font-weight: 600; }
.donor-card__badge { padding: 0.25rem 0.5rem; border-radius: 9999px; }
.donor-card__badge--urgent { background: #dc2626; color: white; }
```

This works well for small sites. On large apps, the same problems appear again and again:

| Problem | What happens in practice |
|---|---|
| **Naming is hard** | You spend time inventing names like `.card-inner-wrapper-2`. Different developers invent different names for the same idea. |
| **CSS only grows** | Nobody knows if `.old-promo-banner` is still used, so nobody deletes it. Stylesheets of hundreds of kilobytes are common. |
| **Context switching** | To change one margin you jump between the component file and the CSS file. |
| **Global side effects** | Changing `.card` for one page breaks a card on another page you forgot about. |
| **Inconsistent values** | One developer uses `padding: 14px`, another `15px`, another `0.9rem`. The design slowly drifts. |

> **The problem it solved:** In 2017, **Adam Wathan** released **Tailwind CSS**, built on the "utility-first" ideas that earlier libraries such as Tachyons had explored. Instead of semantic classes, you use many tiny classes that each do one job (`p-6` means "padding 1.5rem"), taken from a fixed design scale. Styles live next to the markup, nothing is global by accident, and a build tool generates only the CSS you use. Many developers disliked it at first because the HTML looks crowded, but it spread quickly because large teams found their CSS stopped growing and their designs stayed consistent. Version 3 (2021) made on-demand generation the default, and version 4 (early 2025) rewrote the engine for speed and moved configuration from JavaScript into CSS.

### The same card with utilities

```html
<div class="flex gap-4 rounded-xl p-6">
  <h3 class="text-lg font-semibold">Ayesha Khan</h3>
  <span class="rounded-full bg-red-600 px-2 py-1 text-white">O-</span>
</div>
```

There is no separate CSS file to write. Each class is one CSS declaration (or a small group of them) that Tailwind already knows how to generate:

| Class | CSS it produces |
|---|---|
| `flex` | `display: flex` |
| `gap-4` | `gap: calc(var(--spacing) * 4)` → 1rem |
| `rounded-xl` | `border-radius: var(--radius-xl)` → 0.75rem |
| `p-6` | `padding: calc(var(--spacing) * 6)` → 1.5rem |
| `text-lg` | `font-size: var(--text-lg)` plus a matching line height |
| `font-semibold` | `font-weight: 600` |
| `bg-red-600` | `background-color: var(--color-red-600)` |
| `text-white` | `color: var(--color-white)` |

> **Difference:** **utility-first vs inline styles.** Both put styling in the markup, but they are not the same. An inline `style="padding: 13px"` accepts any value, cannot respond to `:hover`, cannot change at a breakpoint, cannot be dark-mode aware, and has the highest specificity, so it is hard to override. A utility class like `p-3` comes from a shared design scale, works with `hover:`, `md:` and `dark:` prefixes, and is ordinary class-based CSS that the cascade handles normally.

> **Difference:** **utility classes vs semantic classes.** A semantic class (`.donor-card`) describes *what* something is and hides *how* it looks in another file. A utility class (`rounded-xl`) describes exactly *how* it looks. With utilities, the "semantic" name moves to your **component**: in React the reusable unit is `<DonorCard />`, not `.donor-card`. That is why Tailwind fits component frameworks so well.

> **Key idea:** In a component framework, the component is the unit of reuse. You do not need a reusable CSS class for a card if you have a reusable `<Card>` component. Tailwind makes the component file the single place where structure, behaviour and style live together.

> **In one line:** Tailwind replaces hand-named CSS classes with small, standard utility classes composed in your markup, and generates only the CSS you actually use.

> **From the past:** In 2013 **Thierry Koblentz**, a front-end engineer at Yahoo, wrote an article for Smashing Magazine called "Challenging CSS Best Practices". He argued that Yahoo's huge sites would be easier to maintain with tiny single-purpose classes than with semantic class names, and he called the approach **Atomic CSS**. Many readers reacted angrily, because it broke the rule that class names should describe content. Yahoo kept using the idea and later released a tool called Atomizer to generate such classes. A few years later the same idea, with a friendlier design scale, became Tailwind. The lesson for you: judge a technique by the problems it solves at scale, not by whether it breaks a rule you were taught.

## 13.2 How Tailwind works under the hood

Tailwind is not a runtime library. Nothing from Tailwind runs in the user's browser. It is a **build-time tool** that produces an ordinary `.css` file.

```text
 Your source files                         Your CSS entry file
 (page.tsx, Card.tsx, ...)                 (app/globals.css)
 className="flex p-6 md:p-8"               @import "tailwindcss";
          │                                @theme { ... }
          │                                          │
          └───────────────┬──────────────────────────┘
                          ▼
            Tailwind engine (inside @tailwindcss/postcss)
            1. Scan files as plain text for class-like tokens
            2. Keep only tokens that match a known utility
            3. Generate CSS for each, using theme variables
            4. Add Preflight (base reset) and theme variables
                          │
                          ▼
            One CSS file served to the browser
            .flex { display: flex }
            .p-6 { padding: calc(var(--spacing) * 6) }
            @media (width >= 48rem) { .md\:p-8 { ... } }
```

Four details explain most of Tailwind's behaviour:

1. **Scanning is plain text.** Tailwind does not run or parse your TypeScript. It looks for strings that *look like* class names. This is why `"bg-" + color + "-500"` does not work: the full string `bg-red-500` never appears in your file (section 13.16).
2. **Only used classes are generated.** If you never write `bg-pink-300`, it is not in your CSS. This is why Tailwind CSS files are usually small, often 10 to 30 KB compressed for a whole site.
3. **Theme variables drive utilities.** Colours, spacing, fonts and breakpoints are CSS custom properties defined in `@theme`. A utility such as `bg-red-600` exists because `--color-red-600` exists.
4. **Everything sits in cascade layers.** Tailwind v4 uses native CSS `@layer` with the order `theme, base, components, utilities`. Utilities come last, so a utility class always beats a rule in `base` or `components`, no matter the selector specificity.

```css
/* What `@import "tailwindcss";` actually brings in (simplified) */
@layer theme, base, components, utilities;
@import "./theme.css" layer(theme);         /* default colours, fonts, spacing... */
@import "./preflight.css" layer(base);      /* a modern CSS reset */
@import "./utilities.css" layer(utilities); /* the utility generator */
```

### Preflight: the reset you get for free

**Preflight** is Tailwind's base stylesheet. It removes browser default styles so that every element starts from the same plain state. Headings are not bold or large, lists have no bullets, margins are zero, images are `display: block`, and `box-sizing: border-box` is applied everywhere.

> **Common mistake:** You write `<h1>Donors</h1>` and `<ul><li>...</li></ul>` in a fresh Tailwind project and they look like plain text with no size and no bullets. Nothing is broken. Preflight removed the browser defaults on purpose, so you style them explicitly: `<h1 className="text-3xl font-bold">` and `<ul className="list-disc pl-6">`. For long-form content such as blog posts, use the typography plugin's `prose` class (section 13.6).

> **Difference:** **Preflight vs normalize.css vs a CSS reset.** *normalize.css* makes browsers consistent but keeps useful defaults (headings stay big). A *reset* removes nearly all defaults. Preflight is built on modern-normalize but goes further, closer to a reset, because in a utility-first project you add every style explicitly.

> **In one line:** Tailwind scans your files as text, generates CSS only for the utility classes it finds, and places them in cascade layers so utilities win.

> **From the past:** Preflight has a long family history. Around 2007 **Eric Meyer** published his "Reset CSS", a short stylesheet that set margins, padding and font sizes to the same values in every browser, because Internet Explorer and Firefox disagreed on almost every default. Around 2011 **Nicolas Gallagher** and **Jonathan Neal** released **normalize.css**, which took the gentler path of fixing only the inconsistencies and keeping useful defaults. Both were copied into millions of projects, and modern-normalize, the base of Preflight, descends from the second. The lesson for you: when a page looks different in two browsers, the cause is often a default style you never wrote, so check the base layer in DevTools before blaming your own CSS.

## 13.3 Installing Tailwind v4 in Next.js

### The fast way: create-next-app

`create-next-app` offers Tailwind during setup and configures everything for you.

```bash
npx create-next-app@latest pillpoint-web
# The prompts change between versions. Answer Yes to TypeScript, Tailwind CSS,
# the App Router and the src/ directory (or accept the recommended defaults,
# which include Tailwind).
cd pillpoint-web
npm run dev          # http://localhost:3000
```

### The manual way: adding Tailwind to an existing project

Knowing the manual steps tells you exactly which files matter when something breaks.

```bash
npm install tailwindcss @tailwindcss/postcss postcss
```

| Package | What it is |
|---|---|
| `tailwindcss` | The engine: the theme, Preflight and the utility generator |
| `@tailwindcss/postcss` | The PostCSS plugin that runs the engine during the Next.js build |
| `postcss` | **PostCSS**, a tool that transforms CSS with plugins. Next.js already runs it for every CSS file. |

**Step 1: tell PostCSS to use Tailwind.** Create `postcss.config.mjs` in the project root:

```javascript
// postcss.config.mjs: read by Next.js when it processes CSS files
const config = {
  plugins: {
    "@tailwindcss/postcss": {},   // run Tailwind on every CSS file Next.js imports
  },
};

export default config;
```

**Step 2: import Tailwind in your global CSS file.**

```css
/* src/app/globals.css */
@import "tailwindcss";
```

**Step 3: import that CSS file once, in the root layout.**

```tsx
// src/app/layout.tsx
import type { Metadata } from "next";
import "./globals.css";                 // the whole app's CSS enters here

export const metadata: Metadata = { title: "Pillpoint" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="bg-white text-slate-900 antialiased">{children}</body>
    </html>
  );
}
```

**Step 4: use a utility class.**

```tsx
// src/app/page.tsx
export default function Home() {
  return <h1 className="p-8 text-3xl font-bold text-teal-700">Find your medicine</h1>;
}
```

That is the whole setup. There is no `tailwind.config.js` and no list of content paths. Tailwind v4 detects your source files automatically, skipping anything in `.gitignore`, `node_modules`, binary files and CSS files.

### How the files connect

```text
pillpoint-web/
├── package.json            tailwindcss, @tailwindcss/postcss, postcss
├── postcss.config.mjs      registers the @tailwindcss/postcss plugin
├── .gitignore              files listed here are NOT scanned for classes
└── src/
    ├── app/
    │   ├── globals.css     @import "tailwindcss"; @theme { ... }
    │   ├── layout.tsx      import "./globals.css"  (once, at the root)
    │   └── page.tsx        className="..."  ← scanned for classes
    ├── components/         *.tsx  ← scanned for classes
    └── lib/
        └── utils.ts        cn() helper (section 13.16)
```

```text
npm run dev
   │
   ▼
Next.js compiles layout.tsx → sees import "./globals.css"
   │
   ▼
PostCSS runs @tailwindcss/postcss on globals.css
   │
   ├── reads @import "tailwindcss" and your @theme
   ├── scans src/**/*.tsx (and other text files) for class names
   └── writes the final CSS
   │
   ▼
Browser receives <link rel="stylesheet"> with only the used utilities
```

### Other ways to run Tailwind

| Setup | Install | Config |
|---|---|---|
| **Next.js** (PostCSS) | `npm i tailwindcss @tailwindcss/postcss postcss` | `postcss.config.mjs` |
| **Vite** (React, Vue, Svelte) | `npm i tailwindcss @tailwindcss/vite` | add `tailwindcss()` to `plugins` in `vite.config.ts` |
| **Standalone CLI** | `npm i tailwindcss @tailwindcss/cli` | `npx @tailwindcss/cli -i input.css -o output.css --watch` |

```typescript
// vite.config.ts: for a Vite + React project
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

export default defineConfig({
  plugins: [react(), tailwindcss()],
});
```

> **Try it:** You can experiment without any framework. In an empty folder run `npm init -y && npm i tailwindcss @tailwindcss/cli`, create `input.css` containing `@import "tailwindcss";` and an `index.html` that uses `class="p-8 text-3xl text-teal-700"`, then run `npx @tailwindcss/cli -i input.css -o output.css`. Open `output.css`: you will find `.p-8` and `.text-3xl` and none of the thousands of classes you did not use.

### Editor setup

Two tools make Tailwind far more pleasant:

- **Tailwind CSS IntelliSense** (VS Code extension): autocompletes class names, shows the generated CSS on hover, previews colours, and warns about conflicting classes.
- **prettier-plugin-tailwindcss**: sorts classes into a consistent order every time you save, so `p-4 flex text-sm` always becomes `flex p-4 text-sm`.

```bash
npm install -D prettier prettier-plugin-tailwindcss
```

```json
{
  "plugins": ["prettier-plugin-tailwindcss"]
}
```

Save that as `.prettierrc`. If your CSS entry file is not in a standard place, the plugin can be pointed at it with the `tailwindStylesheet` option.

> **Common mistake:** Classes do nothing at all, and the browser shows plain unstyled HTML. Check the chain in order: is `globals.css` imported in `layout.tsx`? Does it start with `@import "tailwindcss";` (not the v3 `@tailwind base;` lines)? Does `postcss.config.mjs` list `"@tailwindcss/postcss"` (not the v3 `tailwindcss: {}`)? Is the component in a folder that `.gitignore` excludes? Restart `npm run dev` after changing PostCSS config.

> **In one line:** In Next.js, Tailwind v4 needs three things: the `@tailwindcss/postcss` plugin, `@import "tailwindcss"` in `globals.css`, and that CSS imported once in the root layout.

## 13.4 Reading a utility class

Every Tailwind class follows one grammar. Once you can read it, you can read any class, even ones you have never seen.

```text
   md:hover:bg-red-600/80!
   └┬┘└─┬─┘ └┬┘└──┬──┘└┬┘│
    │   │    │    │    │ └── important flag (rarely needed)
    │   │    │    │    └──── modifier (here: 80% opacity)
    │   │    │    └───────── value (from the theme: red, shade 600)
    │   │    └────────────── utility name (background colour)
    │   └─────────────────── variant: only on hover
    └─────────────────────── variant: only at the md breakpoint and up
```

| Part | Meaning | Examples |
|---|---|---|
| **Variant** | A condition: a state, a breakpoint, dark mode. Separated by `:` and can be stacked. | `hover:`, `md:`, `dark:`, `focus-visible:`, `group-hover:` |
| **Utility** | Which CSS property (or group of properties) | `bg`, `p`, `text`, `rounded`, `grid-cols` |
| **Value** | A theme value, a number, a fraction, a keyword, or an arbitrary value in `[...]` | `4`, `red-600`, `1/2`, `full`, `[13px]` |
| **Modifier** | An extra setting after `/` | `/80` opacity, `text-sm/6` line height |
| **Important** | `!` at the end adds `!important` | `flex!` |

Variants stack from left to right like CSS nesting: `md:hover:underline` means "at `md` and up, on hover, underline".

### The spacing scale

Spacing in Tailwind v4 is built from one variable, `--spacing`, which is `0.25rem` (4 px at the default browser font size). Any number you write is multiplied by it.

```css
.p-4  { padding: calc(var(--spacing) * 4); }   /* 1rem = 16px */
.p-13 { padding: calc(var(--spacing) * 13); }  /* 3.25rem = 52px, any number works */
.mt-0.5 { margin-top: calc(var(--spacing) * 0.5); } /* 2px; halves are allowed */
```

| Class | Value | Pixels (16 px root) |
|---|---|---|
| `p-0` | 0 | 0 |
| `p-px` | 1px | 1 |
| `p-1` | 0.25rem | 4 |
| `p-2` | 0.5rem | 8 |
| `p-4` | 1rem | 16 |
| `p-6` | 1.5rem | 24 |
| `p-8` | 2rem | 32 |
| `p-12` | 3rem | 48 |
| `p-16` | 4rem | 64 |

> **Tip:** Multiply by 4 to get pixels: `p-6` is 24 px, `gap-3` is 12 px, `w-64` is 256 px. Most designs only need a handful of steps (2, 3, 4, 6, 8, 12, 16). Sticking to them is what keeps a design consistent.

### Padding and margin

| Prefix | Sides | Example |
|---|---|---|
| `p-` / `m-` | All four | `p-4` |
| `px-` / `mx-` | Left and right | `px-6` |
| `py-` / `my-` | Top and bottom | `py-2` |
| `pt-` `pr-` `pb-` `pl-` | One side | `pt-8` |
| `ps-` / `pe-` | Logical start / end (flips for right-to-left text) | `ps-4` |
| `-m-` | Negative margin | `-mt-2` |
| `m-auto` / `mx-auto` | Auto margins, used to centre a block | `mx-auto max-w-3xl` |
| `space-x-` / `space-y-` | Margin between children | `space-y-4` |

> **Real-world example:** ScamShield AI shows its verdict in both English and Urdu. Urdu is written right to left. If you use `pl-4 ml-2` the spacing is on the wrong side when the page has `dir="rtl"`. Use the **logical** utilities `ps-4 ms-2` (start) and `pe-4 me-2` (end), and the layout mirrors itself automatically. Tailwind also has `rtl:` and `ltr:` variants for the rare cases logical properties do not cover.

> **Difference:** **`space-y-4` vs `gap-4`.** `space-y-4` adds margin to children and works on any block layout, but it can behave oddly with wrapped or hidden children. `gap-4` is a real property of flex and grid containers and spaces items evenly in both directions without touching the children. Prefer `flex flex-col gap-4` or `grid gap-4` in new code.

### Sizing

| Class | CSS | Notes |
|---|---|---|
| `w-64` | `width: calc(var(--spacing) * 64)` | 16rem |
| `w-1/2`, `w-2/3` | `width: calc(1/2 * 100%)` | Fractions of the parent |
| `w-full` | `width: 100%` | |
| `w-screen` | `width: 100vw` | |
| `w-fit`, `w-min`, `w-max` | `fit-content`, `min-content`, `max-content` | |
| `size-10` | `width` and `height` both 2.5rem | Perfect for avatars and icons |
| `h-dvh`, `min-h-dvh` | `100dvh` | Dynamic viewport height; correct on mobile browsers (Chapter 12) |
| `max-w-md`, `max-w-3xl`, `max-w-7xl` | `var(--container-md)` and so on | Readable content widths |
| `max-w-prose` | `65ch` | An ideal line length for paragraphs |
| `aspect-video`, `aspect-square`, `aspect-4/3` | `aspect-ratio` | Reserves space for images and maps |

> **Common mistake:** Using `h-screen` (100vh) for a full-height mobile layout. On phones, `100vh` includes the area behind the browser's address bar, so the bottom of your page is hidden. Use `min-h-dvh`, which follows the visible viewport.

> **In one line:** A Tailwind class is optional variants, a utility name, a value and an optional modifier, and spacing values are simply multiples of 0.25rem.

## 13.5 Colour

### The default palette

Tailwind ships with more than twenty colour families (such as `slate`, `gray`, `stone`, `red`, `orange`, `amber`, `green`, `teal`, `sky`, `blue`, `indigo`, `violet`, `pink`, `rose`), each with 11 shades from `50` (almost white) to `950` (almost black), plus `black`, `white`, `transparent` and `current`. In v4 the palette is defined in the **OKLCH** colour space (Chapter 12), which gives more vivid colours on modern screens and more even steps between shades.

```css
/* From Tailwind's default theme */
--color-red-500: oklch(63.7% 0.237 25.331);
```

### Where colour utilities apply

The same colour names work with every colour property:

| Utility | Property | Example |
|---|---|---|
| `text-*` | `color` | `text-slate-700` |
| `bg-*` | `background-color` | `bg-teal-600` |
| `border-*` | `border-color` | `border-slate-200` |
| `ring-*` | box-shadow ring colour | `ring-teal-500` |
| `outline-*` | `outline-color` | `outline-teal-500` |
| `divide-*` | border between children | `divide-slate-200` |
| `fill-*` / `stroke-*` | SVG fill / stroke | `fill-current`, `stroke-red-500` |
| `placeholder:text-*` | input placeholder | `placeholder:text-slate-400` |
| `accent-*` | checkbox / radio / range colour | `accent-teal-600` |
| `caret-*` | text cursor colour | `caret-teal-600` |
| `decoration-*` | underline colour | `decoration-red-500` |

### The opacity modifier

Add `/` and a number to any colour to set its transparency. This replaces the old v3 `bg-opacity-*` classes.

```html
<div class="bg-black/50">Overlay at 50% opacity</div>
<div class="bg-teal-600/10 text-teal-800">A soft tinted badge</div>
<div class="border border-white/15">A faint border on a dark card</div>
```

Under the hood, Tailwind uses the CSS `color-mix()` function to mix the colour with `transparent`.

> **Difference:** **`bg-black/50` vs `opacity-50`.** `bg-black/50` makes only the **background colour** half transparent; text and children stay fully visible. `opacity-50` makes the **whole element**, including its text, images and children, half transparent. For a dark overlay behind a modal, use `bg-black/50`. For a disabled button, `opacity-50` is fine.

### Gradients

```html
<!-- Linear gradient from left to right -->
<div class="bg-linear-to-r from-teal-500 to-sky-500 h-24"></div>

<!-- Three stops, angled at 45 degrees -->
<div class="bg-linear-45 from-amber-400 via-orange-500 to-rose-600 h-24"></div>

<!-- Radial gradient -->
<div class="bg-radial from-white/20 to-transparent"></div>

<!-- Gradient text -->
<h1 class="bg-linear-to-r from-teal-600 to-sky-600 bg-clip-text text-transparent">
  Pillpoint
</h1>
```

> **Note:** In Tailwind v3 the class was `bg-gradient-to-r`. In v4 it is `bg-linear-to-r`, and v4 adds `bg-linear-<angle>`, `bg-radial` and `bg-conic`.

### Default border colour

> **Common mistake:** You add `border` to a card and get a dark, heavy outline. In Tailwind v4 the default border colour is `currentColor` (the text colour), not a light grey as in v3. Always pair `border` with a colour: `border border-slate-200`, or `border border-white/10` on a dark background.

> **Warning:** Colour contrast is an accessibility requirement, not decoration. Light grey text such as `text-slate-400` on white fails the WCAG AA contrast ratio of 4.5:1 for normal text. Use `text-slate-600` or darker for body text on white, and check contrast in Chrome DevTools (inspect an element, click the colour swatch). Your portfolio's README promises "AA contrast on every accent"; that promise is checked, not assumed.

> **In one line:** Every colour property takes the same palette names, and `/50` style modifiers set the colour's opacity without fading the element's content.

> **From the past:** The 4.5:1 contrast rule in the warning above comes from **WCAG 2.0**, which the W3C published as a standard in December 2008. Before that, "readable" was a matter of taste, and designers often chose pale grey text because it looked elegant on their own bright monitors. WCAG 2.0 turned readability into a number that tools can measure, and many countries later wrote it into accessibility laws for public and commercial websites. Even so, the WebAIM organisation's yearly scans of popular home pages keep finding low-contrast text as the most common accessibility error. The lesson for you: contrast is the easiest accessibility check to automate, so run it on every colour pair in your theme before a client or a law asks you to.

> **Looking ahead:** Tailwind v4 already defines its palette in **OKLCH**, and modern phones and laptops can show the wider P3 colour range. CSS has also gained `color-mix()` and relative colour syntax, which can lighten, darken or fade a brand colour in the browser without a design tool. Expect more design systems to store a few base colours and calculate hover, border and dark-mode shades from them in CSS. Expect contrast tools to keep improving as well, since the way WCAG measures contrast is still under discussion for future versions. What to learn now: read and write OKLCH values (lightness, chroma, hue), and understand how `color-mix()` works, because generated shades will replace many hand-picked hex codes.

## 13.6 Typography

```tsx
<article className="mx-auto max-w-prose">
  <h1 className="text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
    How blood donation works
  </h1>
  <p className="mt-4 text-base/7 text-slate-600">
    One donation can help up to three patients...
  </p>
</article>
```

| Utility | What it sets | Common values |
|---|---|---|
| `text-{size}` | `font-size` and a matching `line-height` | `xs` (0.75rem), `sm`, `base` (1rem), `lg`, `xl`, `2xl` … `9xl` |
| `text-{size}/{lh}` | size plus a line height from the spacing scale | `text-sm/6`, `text-base/7` |
| `font-{weight}` | `font-weight` | `font-normal` (400), `font-medium` (500), `font-semibold` (600), `font-bold` (700) |
| `font-{family}` | `font-family` | `font-sans`, `font-serif`, `font-mono`, or your own |
| `leading-*` | `line-height` | `leading-tight`, `leading-relaxed`, `leading-6` |
| `tracking-*` | `letter-spacing` | `tracking-tight`, `tracking-wide`, `tracking-widest` |
| `text-left/center/right/justify` | `text-align` | `text-start` / `text-end` for RTL |
| `uppercase`, `lowercase`, `capitalize` | `text-transform` | |
| `italic`, `underline`, `line-through` | style / decoration | `underline-offset-4` |
| `truncate` | one line, cut with `…` | Names in a narrow card |
| `line-clamp-{n}` | show `n` lines, then `…` | `line-clamp-2` for descriptions |
| `text-balance` / `text-pretty` | `text-wrap` | Balanced headings, no single-word last lines |
| `whitespace-nowrap`, `break-words` | wrapping | Long URLs, phone numbers |
| `tabular-nums` | `font-variant-numeric` | Numbers that line up in tables and live counters |

> **Real-world example:** The NOX dashboard shows live speeds and battery levels that update every second. With normal proportional digits, "11" is narrower than "88", so the number visibly jiggles as it changes. Adding `tabular-nums` gives every digit the same width, and the numbers stay still.

### Custom fonts with next/font

`next/font` downloads a font at build time and serves it from your own domain (Chapter 17, Next.js). It can expose the font as a CSS variable, which you then connect to a Tailwind font utility.

```tsx
// src/app/layout.tsx
import { Inter, Noto_Nastaliq_Urdu } from "next/font/google";
import "./globals.css";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter" });
const urdu = Noto_Nastaliq_Urdu({ subsets: ["arabic"], variable: "--font-urdu" });

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${inter.variable} ${urdu.variable}`}>
      <body className="font-sans">{children}</body>
    </html>
  );
}
```

```css
/* src/app/globals.css */
@import "tailwindcss";

@theme inline {
  --font-sans: var(--font-inter), system-ui, sans-serif;  /* replaces the default sans */
  --font-urdu: var(--font-urdu), serif;                   /* creates a new font-urdu class */
}
```

```tsx
<p dir="rtl" lang="ur" className="font-urdu text-lg/9">یہ پیغام دھوکہ ہو سکتا ہے</p>
```

The `inline` keyword matters here; section 13.13 explains why.

### Long-form content: the typography plugin

For Markdown or CMS content where you cannot add classes to each element, use the official typography plugin. It provides a `prose` class that styles headings, paragraphs, lists, tables and code inside it.

```bash
npm install -D @tailwindcss/typography
```

```css
@import "tailwindcss";
@plugin "@tailwindcss/typography";
```

```tsx
<article className="prose prose-slate lg:prose-lg dark:prose-invert">
  {/* HTML rendered from Markdown */}
</article>
```

> **In one line:** Typography utilities control size, weight, spacing and wrapping, and `next/font` variables connect to Tailwind through `@theme inline`.

## 13.7 Borders, radius, shadows and effects

### Borders and rings

```html
<input class="rounded-lg border border-slate-300 px-3 py-2
              focus:border-teal-500 focus:outline-none focus:ring-3 focus:ring-teal-500/30" />
```

| Utility | What it does |
|---|---|
| `border`, `border-2`, `border-t`, `border-x-0` | Border width (1px by default) |
| `border-dashed`, `border-dotted` | Border style |
| `rounded-sm` … `rounded-3xl`, `rounded-full` | Border radius |
| `rounded-t-xl`, `rounded-s-lg` | One side (top, logical start) |
| `ring`, `ring-2`, `ring-3` | An outline drawn with `box-shadow`; does not affect layout |
| `ring-inset` | Draw the ring inside the element |
| `outline-2 outline-offset-2` | A real CSS outline, used for focus indicators |
| `divide-y divide-slate-200` | Borders between children (great for lists) |

> **Difference:** **border vs ring vs outline.** A **border** is part of the box model and takes space, so adding it can shift the layout by a pixel. A **ring** is a `box-shadow`, so it does not take space and follows the border radius. An **outline** is also outside the layout, and it is the property the browser uses for focus; in forced-colours mode (Windows high contrast) outlines stay visible while box-shadows disappear. Use outlines (or `focus-visible:outline-*`) for keyboard focus indicators.

### Shadows

| Class (v4) | Use |
|---|---|
| `shadow-2xs`, `shadow-xs` | Subtle shadows for inputs and small buttons |
| `shadow-sm`, `shadow-md` | Cards |
| `shadow-lg`, `shadow-xl`, `shadow-2xl` | Dropdowns, modals |
| `inset-shadow-sm` | Inner shadow, for pressed or inset surfaces |
| `shadow-teal-500/30` | Coloured shadow |
| `drop-shadow-md` | A `filter` shadow that follows the shape of transparent images |
| `text-shadow-sm` | Text shadow (added in v4.1) |

> **Note:** The shadow, radius and blur scales were renamed in v4. What v3 called `shadow-sm` is now `shadow-xs`, and v3's plain `shadow` is now `shadow-sm`. The same shift happened for `rounded` and `blur`. Section 13.15 lists these changes.

### Opacity, filters and blend modes

```html
<button class="disabled:opacity-50" disabled>Send alert</button>
<img class="grayscale hover:grayscale-0 transition" src="/pharmacy.jpg" alt="" />
<header class="sticky top-0 bg-white/70 backdrop-blur-md">...</header>  <!-- frosted glass -->
```

### Transitions, transforms and animation

```html
<a class="inline-block rounded-lg bg-teal-600 px-4 py-2 text-white
          transition duration-200 ease-out
          hover:-translate-y-0.5 hover:bg-teal-700 hover:shadow-lg
          active:translate-y-0">
  Search
</a>
```

| Utility | What it does |
|---|---|
| `transition` | Transitions colours, opacity, shadow and transforms with sensible defaults |
| `transition-colors`, `transition-opacity`, `transition-transform` | Only one group of properties |
| `duration-150`, `duration-300` | Duration in ms |
| `ease-in`, `ease-out`, `ease-in-out` | Timing function |
| `delay-100` | Delay |
| `scale-95`, `rotate-45`, `translate-x-2`, `-translate-y-1` | Transforms (v4 uses the individual `scale`, `rotate`, `translate` CSS properties) |
| `animate-spin`, `animate-ping`, `animate-pulse`, `animate-bounce` | Built-in animations |

```tsx
// A loading spinner and a skeleton placeholder
<svg className="size-5 animate-spin text-teal-600" viewBox="0 0 24 24" aria-hidden="true">
  <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"
          fill="none" className="opacity-25" />
  <path d="M4 12a8 8 0 018-8" stroke="currentColor" strokeWidth="4" fill="none" />
</svg>

<div className="h-4 w-48 animate-pulse rounded bg-slate-200" />
```

### Entry animations with `starting:`

CSS's `@starting-style` rule lets an element animate *from* a style when it first appears, without JavaScript. Tailwind exposes it as the `starting:` variant.

```html
<div class="opacity-100 transition-opacity duration-300 starting:opacity-0">
  This fades in when it is added to the page
</div>
```

> **Warning:** Animation can make some users physically unwell (vestibular disorders). Respect the operating system setting with `motion-safe:` and `motion-reduce:`: write `motion-safe:animate-bounce` so the animation only runs if the user has not asked for reduced motion, or add `motion-reduce:transition-none` to transitions. Your portfolio does the same in plain CSS with `@media (prefers-reduced-motion: reduce)`.

> **In one line:** Borders, rings, shadows, filters and transitions are all single utilities, and motion should always be wrapped in `motion-safe:` or switched off with `motion-reduce:`.

## 13.8 Layout: display, position, Flexbox and Grid

### Display and position

| Utility | CSS |
|---|---|
| `block`, `inline-block`, `inline`, `hidden` | `display` (`hidden` is `display: none`) |
| `flex`, `inline-flex`, `grid`, `inline-grid` | Flex and grid containers |
| `contents` | The element's box disappears; its children join the parent's layout |
| `sr-only` | Visually hidden but read by screen readers |
| `static`, `relative`, `absolute`, `fixed`, `sticky` | `position` |
| `inset-0`, `top-0`, `right-4`, `inset-x-0` | Offsets |
| `z-10`, `z-50`, `-z-10` | `z-index` |
| `overflow-hidden`, `overflow-auto`, `overflow-x-auto` | Overflow |
| `isolate` | Creates a new stacking context (Chapter 12) |

```tsx
// A badge pinned to the corner of an avatar
<div className="relative size-12">
  <img src="/ayesha.jpg" alt="Ayesha" className="size-12 rounded-full object-cover" />
  <span className="absolute -right-1 -top-1 size-4 rounded-full bg-green-500 ring-2 ring-white">
    <span className="sr-only">Online</span>
  </span>
</div>
```

### Flexbox with utilities

Every Flexbox concept from Chapter 12 has a direct utility.

| Concept | Utilities |
|---|---|
| Direction | `flex-row` (default), `flex-col`, `flex-row-reverse` |
| Wrapping | `flex-wrap`, `flex-nowrap` |
| Main-axis alignment (`justify-content`) | `justify-start`, `justify-center`, `justify-between`, `justify-end` |
| Cross-axis alignment (`align-items`) | `items-start`, `items-center`, `items-end`, `items-stretch`, `items-baseline` |
| Gap | `gap-4`, `gap-x-6`, `gap-y-2` |
| Growing and shrinking | `flex-1` (grow and shrink, basis 0), `grow`, `shrink-0`, `flex-none` |
| Basis | `basis-1/3`, `basis-64` |
| One item's alignment | `self-start`, `self-center` |
| Order | `order-first`, `order-last`, `order-2` |

```tsx
// A list row: avatar | name and city (takes remaining space) | blood group
<li className="flex items-center gap-3 py-3">
  <img src="/u.jpg" alt="" className="size-10 shrink-0 rounded-full" />
  <div className="min-w-0 flex-1">
    <p className="truncate font-medium">Muhammad Usman Tariq Chaudhry</p>
    <p className="text-sm text-slate-500">Gujrat · 3.2 km</p>
  </div>
  <span className="rounded-full bg-red-50 px-2.5 py-1 text-sm font-semibold text-red-700">
    B+
  </span>
</li>
```

> **Common mistake:** `truncate` does nothing on a long name inside a flex row. A flex item's minimum width defaults to its content width (`min-width: auto`), so it refuses to shrink and the text overflows instead. Add `min-w-0` to the flex item that contains the text, exactly as in the example above. The same fix applies to grid items. Your portfolio's CSS has the rule `.wrap > *, .grid > * { min-width: 0; }` for this exact reason.

### Grid with utilities

| Concept | Utilities |
|---|---|
| Columns | `grid-cols-1` … `grid-cols-12`, `grid-cols-[200px_1fr]` |
| Rows | `grid-rows-3`, `grid-rows-[auto_1fr_auto]` |
| Spanning | `col-span-2`, `col-span-full`, `row-span-2` |
| Placing | `col-start-2`, `col-end-4` |
| Auto flow | `grid-flow-row`, `grid-flow-col`, `grid-flow-dense` |
| Auto-sized tracks | `auto-rows-fr`, `auto-cols-max` |
| Alignment | `place-items-center`, `justify-items-start`, `content-start` |

```tsx
// Page shell: header, sidebar + main, footer
<div className="grid min-h-dvh grid-rows-[auto_1fr_auto]">
  <header className="border-b p-4">Header</header>
  <div className="grid grid-cols-1 md:grid-cols-[16rem_1fr]">
    <aside className="hidden border-r p-4 md:block">Sidebar</aside>
    <main className="p-6">Content</main>
  </div>
  <footer className="border-t p-4">Footer</footer>
</div>
```

### The auto-fit card grid

The best responsive grid needs no breakpoints at all. It fits as many columns as possible, each at least a minimum width (Chapter 12, Grid).

```tsx
<ul className="grid grid-cols-[repeat(auto-fill,minmax(16rem,1fr))] gap-4">
  {pharmacies.map((p) => <li key={p.id}>...</li>)}
</ul>
```

Inside square brackets, there are no spaces: Tailwind class names cannot contain spaces. Use `_` where CSS needs a space, as in `grid-cols-[200px_1fr]`. Commas are kept as commas.

### Centring, the classic question

```html
<!-- Centre one child in both directions -->
<div class="grid min-h-dvh place-items-center">...</div>

<!-- Or with Flexbox -->
<div class="flex min-h-dvh items-center justify-center">...</div>

<!-- Centre a block horizontally with a max width -->
<div class="mx-auto max-w-5xl px-4">...</div>
```

> **Difference:** **Flexbox vs Grid in Tailwind.** Use `flex` for **one-dimensional** layouts where content decides the size: a navbar, a row of buttons, a list item with an avatar and text. Use `grid` for **two-dimensional** layouts where the container decides the tracks: a card grid, a dashboard, a page shell. You will often nest them: a `grid` of cards where each card uses `flex` inside.

> **In one line:** Every Flexbox and Grid property from plain CSS has a matching utility, and `min-w-0` is the fix whenever text refuses to truncate inside a flex or grid item.

## 13.9 Responsive design

### Mobile first

Tailwind's breakpoints are **mobile first**. A class without a prefix applies to every screen size. A prefixed class such as `md:flex` applies **from that width and up**.

| Prefix | Minimum width | CSS |
|---|---|---|
| (none) | 0 | applies everywhere |
| `sm:` | 40rem (640 px) | `@media (width >= 40rem)` |
| `md:` | 48rem (768 px) | `@media (width >= 48rem)` |
| `lg:` | 64rem (1024 px) | `@media (width >= 64rem)` |
| `xl:` | 80rem (1280 px) | `@media (width >= 80rem)` |
| `2xl:` | 96rem (1536 px) | `@media (width >= 96rem)` |

```tsx
// 1 column on phones, 2 on tablets, 3 on laptops
<div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">...</div>

// Stack on phones, side by side from md
<div className="flex flex-col gap-6 md:flex-row md:items-center">...</div>

// Smaller heading on phones
<h1 className="text-3xl md:text-5xl">Find blood donors near you</h1>
```

> **Common mistake:** Thinking `sm:` means "on small screens". It means "on screens **at least** `sm` wide". To style phones, write the class with **no prefix**, then override at larger sizes: `text-center md:text-left`, not `sm:text-center`. A class like `sm:hidden` hides the element on everything *except* very small phones.

> **Analogy:** Mobile first is like packing for a trip. You pack the essentials that every trip needs (no prefix). Then you add extra items only for longer trips (`md:`, `lg:`). You never pack for the longest trip and then try to remove things for the short one.

### Targeting ranges with `max-*`

Every breakpoint also has a `max-` version that applies **below** that width. You can stack a min and a max to target a range.

```html
<div class="max-md:hidden">Hidden below 768px</div>
<div class="md:max-lg:flex">Flex only between 768px and 1024px</div>
```

### Custom breakpoints

Breakpoints are theme variables in the `--breakpoint-*` namespace.

```css
@theme {
  --breakpoint-xs: 30rem;     /* adds an xs: variant at 480px */
  --breakpoint-3xl: 120rem;   /* adds a 3xl: variant at 1920px */
}
```

For a one-off, use an arbitrary breakpoint: `min-[900px]:grid-cols-4` or `max-[600px]:text-sm`.

### Container queries

Media queries look at the **viewport**. **Container queries** look at the size of a **parent element** (Chapter 12). This is what you want for components that appear in different places: a donor card may be full width on a phone page, but also sit in a narrow sidebar on a desktop dashboard. Container queries are built into Tailwind v4.

```tsx
// Mark the parent as a container with @container,
// then use @sm:, @md:, @lg: ... on children
<div className="@container">
  <article className="flex flex-col gap-3 @md:flex-row @md:items-center">
    <img src="/map.png" alt="" className="aspect-video w-full rounded-lg @md:w-48" />
    <div>...</div>
  </article>
</div>
```

| Variant | Container width |
|---|---|
| `@xs:` | 20rem (320 px) |
| `@sm:` | 24rem (384 px) |
| `@md:` | 28rem (448 px) |
| `@lg:` | 32rem (512 px) |
| `@xl:` | 36rem (576 px) |
| `@2xl:` … `@7xl:` | 42rem … 80rem |

You can name containers when they are nested: `@container/main` on the parent and `@lg/main:grid-cols-3` on a child.

> **Difference:** **`md:` vs `@md:`.** `md:` is a media query: it asks "is the **browser window** at least 768 px wide?". `@md:` is a container query: it asks "is my nearest `@container` **parent** at least 448 px wide?". Use breakpoints for page layout (show the sidebar, change the number of columns). Use container queries for reusable components that must adapt to whatever space they are given.

> **Real-world example:** In Pillpoint, the same `PharmacyCard` appears in two places: the full-width results list and the narrow panel next to the Google Map. With `md:flex-row` the card would switch to a horizontal layout on a laptop even inside the narrow map panel, where it does not fit. With `@container` on each list and `@md:flex-row` on the card, the card goes horizontal only where it actually has room.

> **In one line:** Unprefixed classes apply to phones and up, `md:` style prefixes add styles from a viewport width upward, and `@md:` style prefixes respond to the parent container instead of the window.

> **From the past:** In May 2010 the web designer **Ethan Marcotte** published an article in A List Apart called "Responsive Web Design". At the time, many companies built a separate mobile site, often on an `m.` subdomain, with fewer features and different code. Marcotte showed that one site with fluid grids, flexible images and media queries could adapt to any screen. A year later Luke Wroblewski's book "Mobile First" argued that design should start from the smallest screen, which is exactly how Tailwind's unprefixed classes work. Within a few years separate mobile sites became rare. The lesson for you: one codebase that adapts is cheaper to build and maintain than two that drift apart.

> **Looking ahead:** Container queries have been supported in all major browsers since 2023, and component libraries are starting to use them. Expect more reusable components to size themselves with `@container` and `@md:` style variants, while viewport breakpoints are kept mainly for the page shell (sidebar, header, number of columns). This matters most in dashboards and design systems, where the same card appears in a wide list, a narrow panel and a modal. What to learn now: practise building one component that looks right in three container widths, and get used to asking "how much room does this component have?" instead of "how wide is the screen?".

## 13.10 States: hover, focus, group, peer and more

In plain CSS you write a separate rule for `:hover` or `:focus`. In Tailwind you prefix the utility with the state. Under the hood each prefix becomes the matching pseudo-class or selector.

### Interaction states

| Variant | CSS | Typical use |
|---|---|---|
| `hover:` | `:hover` (only on devices that can hover) | Button and link colour |
| `focus:` | `:focus` | Inputs |
| `focus-visible:` | `:focus-visible` | Keyboard focus rings on buttons and links |
| `focus-within:` | `:focus-within` | Highlight a whole search box when its input is focused |
| `active:` | `:active` | Pressed state |
| `visited:` | `:visited` | Visited links |
| `disabled:` | `:disabled` | Dimmed disabled buttons |
| `invalid:` / `user-invalid:` | `:invalid` / `:user-invalid` | Form errors (`user-invalid` waits until the user has interacted) |
| `required:`, `checked:`, `indeterminate:` | form states | |
| `placeholder:` | `::placeholder` | Placeholder colour |
| `open:` | `[open]` | `<details>` and `<dialog>` |

```tsx
<button
  className="rounded-lg bg-teal-600 px-4 py-2 font-medium text-white
             hover:bg-teal-700 active:bg-teal-800
             focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-600
             disabled:cursor-not-allowed disabled:opacity-50"
>
  Reserve medicine
</button>
```

> **Difference:** **`focus:` vs `focus-visible:`.** `focus:` applies whenever the element has focus, including after a mouse click, so mouse users see a ring they did not ask for. `focus-visible:` applies only when the browser decides a visible indicator is helpful, mainly for keyboard navigation. Use `focus-visible:` for buttons and links, and `focus:` for text inputs, where showing focus is always helpful.

> **Common mistake:** Removing the focus outline with `outline-none` "because it looks ugly" and adding nothing back. Keyboard users and screen-magnifier users can no longer see where they are on the page, which fails accessibility guidelines. If you remove the default outline, always add a visible `focus-visible:` style instead.

> **Note:** In Tailwind v4, `hover:` only applies when the device's primary input can hover (`@media (hover: hover)`). On phones, a tap no longer leaves a "stuck" hover colour. Treat hover as an enhancement and never hide essential actions behind it.

### Structural states

| Variant | CSS | Example |
|---|---|---|
| `first:` / `last:` | `:first-child` / `:last-child` | `last:border-0` |
| `odd:` / `even:` | `:nth-child(odd/even)` | Striped table rows: `even:bg-slate-50` |
| `nth-3:` | `:nth-child(3)` | Any number works |
| `only:` | `:only-child` | |
| `empty:` | `:empty` | `empty:hidden` |
| `not-*:` | `:not(...)` | `not-last:border-b` |
| `*:` | every direct child | `*:p-2` |
| `**:` | every descendant | `**:text-sm` |

```tsx
<ul className="divide-y divide-slate-200 rounded-xl border border-slate-200">
  {donors.map((d) => (
    <li key={d.id} className="px-4 py-3 odd:bg-white even:bg-slate-50">{d.name}</li>
  ))}
</ul>
```

### Styling based on a parent: `group`

Often a child must change when its **parent** is hovered: a whole card is a link, and when you hover the card, the arrow inside moves and the title changes colour. Mark the parent with `group` and use `group-hover:` on the children.

```tsx
<a href={`/pharmacies/${p.id}`}
   className="group block rounded-xl border border-slate-200 p-4 hover:border-teal-500">
  <h3 className="font-semibold group-hover:text-teal-700">{p.name}</h3>
  <span className="inline-block transition group-hover:translate-x-1" aria-hidden="true">
    →
  </span>
</a>
```

When groups are nested, name them so the child reacts to the right parent:

```tsx
<li className="group/item ...">
  <div className="group/actions ...">
    <button className="invisible group-hover/item:visible">Edit</button>
  </div>
</li>
```

### Styling based on a sibling: `peer`

`peer` is the same idea for a **previous sibling**. The classic use is form validation messages that appear when the input before them is invalid.

```tsx
<label className="block">
  <span className="text-sm font-medium">Phone</span>
  <input
    type="tel"
    required
    pattern="03[0-9]{9}"
    className="peer mt-1 w-full rounded-lg border border-slate-300 px-3 py-2
               user-invalid:border-red-500"
  />
  <p className="mt-1 hidden text-sm text-red-600 peer-user-invalid:block">
    Enter an 11-digit number starting with 03.
  </p>
</label>
```

> **Common mistake:** Putting the `peer` element **after** the element that uses `peer-*:`. CSS sibling selectors (`~`) only look forward, so the `peer` must come **before** the element that reacts to it in the HTML. If the layout needs the message visually above the input, reorder with Flexbox `order-*` instead of reordering the HTML.

> **Difference:** **`group` vs `peer`.** `group` lets a child react to the state of an **ancestor** (the card is hovered, so the arrow moves). `peer` lets an element react to the state of an **earlier sibling** (the input is invalid, so the message after it appears).

### `has-*`, `data-*` and `aria-*`

Modern CSS lets a parent react to what it contains with `:has()` (Chapter 12). Tailwind exposes it as `has-*:`.

```tsx
// The whole option card highlights when its radio is checked
<label className="flex items-center gap-3 rounded-lg border border-slate-200 p-3
                  has-checked:border-teal-600 has-checked:bg-teal-50">
  <input type="radio" name="blood" value="O-" className="accent-teal-600" />
  O negative
</label>
```

Component libraries such as Radix communicate state through `data-*` and `aria-*` attributes. Tailwind can style them directly:

```tsx
// Radix sets data-state="open" or "closed" on its trigger and content
<button className="data-[state=open]:bg-slate-100">Menu</button>

// aria-expanded="true" when the menu is open; rotate the chevron
<button aria-expanded={open} className="group">
  <svg className="transition group-aria-expanded:rotate-180" aria-hidden="true">...</svg>
</button>

// Boolean data attributes: data-active is present or not
<a data-active={isActive || undefined} className="text-slate-600 data-active:text-teal-700">
  Dashboard
</a>
```

> **Tip:** Prefer `aria-*` variants over separate "active" classes whenever there is a real ARIA attribute. `aria-[current=page]:font-semibold` on navigation links styles the current page and tells screen readers which page is current, with one attribute doing both jobs.

### Pseudo-elements and other variants

| Variant | Use |
|---|---|
| `before:` / `after:` | `::before` / `::after`; Tailwind adds `content: ''` automatically |
| `file:` | The "Choose file" button of `<input type="file">` |
| `marker:` | List bullets |
| `selection:` | Highlighted text colour |
| `first-letter:` / `first-line:` | Drop caps |
| `print:` | Styles only when printing (your portfolio's CV page) |
| `motion-safe:` / `motion-reduce:` | Reduced-motion preference |
| `contrast-more:` | Users who asked for higher contrast |
| `portrait:` / `landscape:` | Device orientation |
| `supports-[display:grid]:` | `@supports` feature queries |
| `rtl:` / `ltr:` | Text direction |
| `inert:` | Elements made non-interactive with the `inert` attribute |

```tsx
<input
  type="file"
  className="text-sm file:mr-4 file:rounded-full file:border-0 file:bg-teal-50
             file:px-4 file:py-2 file:font-semibold file:text-teal-700 hover:file:bg-teal-100"
/>
```

> **In one line:** Any utility can be made conditional by prefixing a state, and `group`, `peer`, `has-*`, `data-*` and `aria-*` let elements react to parents, siblings, children and attributes.

> **Looking ahead:** CSS keeps taking over jobs that used to need JavaScript. The `:has()` selector now works in all major browsers, the Popover API opens and closes menus without scripts, and **anchor positioning** lets a tooltip or dropdown attach itself to a button in pure CSS, with Chromium browsers shipping it first. Expect Tailwind to keep adding variants and utilities for these features as browser support grows, and expect fewer small React state hooks that only exist to toggle a class. What to learn now: before writing `useState` for a visual change, check whether a state variant such as `has-*`, `peer-*`, `open:` or `aria-*` can express it, because CSS-only state is faster and harder to break.

## 13.11 Dark mode

### Automatic dark mode (the default)

Out of the box, `dark:` uses the operating system setting through the `prefers-color-scheme: dark` media query. No JavaScript is needed.

```tsx
<div className="bg-white text-slate-900 dark:bg-slate-900 dark:text-slate-100">
  <p className="text-slate-600 dark:text-slate-400">Nearest pharmacy: 1.2 km</p>
</div>
```

### Dark mode with a toggle

If users should choose a theme inside your app, change the meaning of `dark:` so it follows a class (or a data attribute) on the `<html>` element. This is done with `@custom-variant`.

```css
/* src/app/globals.css */
@import "tailwindcss";

/* dark: now applies inside any element with class="dark" (usually <html>) */
@custom-variant dark (&:where(.dark, .dark *));
```

Then add or remove the class with a small script. It must run **before** the page paints, otherwise users who chose dark mode see a white flash on every load. This is commonly called a FOUC ("flash of unstyled content"), here really a flash of the wrong theme.

```tsx
// src/app/layout.tsx
import "./globals.css";

// Runs in <head> before the body is painted. Kept tiny and dependency-free.
const themeScript = `
  try {
    const stored = localStorage.getItem("theme");
    const prefersDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
    const dark = stored === "dark" || (!stored && prefersDark);
    document.documentElement.classList.toggle("dark", dark);
  } catch (_) {}
`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    // suppressHydrationWarning: the script changes the class before React hydrates
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body className="bg-white text-slate-900 dark:bg-slate-950 dark:text-slate-100">
        {children}
      </body>
    </html>
  );
}
```

```tsx
// src/components/ThemeToggle.tsx
"use client";

export function ThemeToggle() {
  function toggle() {
    const root = document.documentElement;
    const nowDark = !root.classList.contains("dark");
    root.classList.toggle("dark", nowDark);
    localStorage.setItem("theme", nowDark ? "dark" : "light");
  }

  return (
    <button
      onClick={toggle}
      className="rounded-full p-2 hover:bg-slate-100 dark:hover:bg-slate-800"
    >
      <span className="sr-only">Toggle dark mode</span>
      <span aria-hidden="true">◐</span>
    </button>
  );
}
```

> **Tip:** The `next-themes` package wraps this exact pattern (the head script, `localStorage`, system preference and a React hook) and is what shadcn/ui recommends. Writing it yourself once, as above, helps you understand what that library does.

### The professional approach: semantic colour tokens

Writing `bg-white dark:bg-slate-950` on every element gets repetitive, and it is easy to forget the `dark:` half somewhere. Larger apps define **semantic tokens**: colours named by *role* (background, foreground, muted, primary), whose values change in dark mode. Components then use only the role names.

```css
@import "tailwindcss";
@custom-variant dark (&:where(.dark, .dark *));

/* 1. Raw values per theme, as plain CSS variables */
:root {
  --background: oklch(1 0 0);
  --foreground: oklch(0.21 0.03 265);
  --muted: oklch(0.55 0.02 265);
  --primary: oklch(0.6 0.12 185);
  --border: oklch(0.92 0.01 265);
}
.dark {
  --background: oklch(0.15 0.02 265);
  --foreground: oklch(0.96 0.01 265);
  --muted: oklch(0.7 0.02 265);
  --primary: oklch(0.72 0.12 185);
  --border: oklch(1 0 0 / 12%);
}

/* 2. Expose them as Tailwind colours: bg-background, text-foreground, ... */
@theme inline {
  --color-background: var(--background);
  --color-foreground: var(--foreground);
  --color-muted: var(--muted);
  --color-primary: var(--primary);
  --color-border: var(--border);
}
```

```tsx
// No dark: prefixes needed. The variables switch underneath.
<div className="rounded-xl border border-border bg-background p-6 text-foreground">
  <p className="text-muted">Stock updated 5 minutes ago</p>
  <button className="bg-primary text-background">Reserve</button>
</div>
```

> **Difference:** **`dark:` variants vs semantic tokens.** With `dark:` variants, every component lists both colours (`bg-white dark:bg-slate-900`), which is simple and explicit for small sites. With semantic tokens, components use role names (`bg-background`) and the theme file decides the values, so adding a third theme or rebranding means editing one file. shadcn/ui and most design systems use semantic tokens.

> **Real-world example:** Your portfolio uses exactly this token approach, with a single dark theme. Its `globals.css` defines raw values such as `--bg`, `--panel`, `--ink` and `--a1` in `:root`, and then maps them into Tailwind with `@theme inline` (`--color-bg: var(--bg)`, `--color-ink: var(--ink)`). That is why classes like `bg-bg`, `bg-panel`, `text-ink` and `text-a1` work in its components, and why changing one hex value in `:root` recolours the whole site.

> **Common mistake:** Adding `@custom-variant dark (...)` and then wondering why `dark:` classes stopped following the operating system. Once you override the variant, `dark:` only follows the class. If you still want the system preference as the default, your head script must read `prefers-color-scheme` and set the class, as in the example above.

> **In one line:** `dark:` follows the system setting by default, `@custom-variant` makes it follow a class you control, and semantic colour tokens remove the need to write `dark:` on every element.

## 13.12 Arbitrary values, properties and variants

The theme covers most needs. When a design needs something exact, Tailwind lets you break out of the scale without leaving your markup.

### Arbitrary values: `[...]`

```html
<div class="top-[117px] w-[37rem] bg-[#c08552]"></div>
<div class="grid grid-cols-[1fr_2fr] text-[clamp(2rem,5vw,4rem)]"></div>
```

| Rule | Example |
|---|---|
| Any CSS value goes inside `[...]` | `w-[37rem]`, `bg-[#c08552]` |
| Use `_` for spaces | `grid-cols-[1fr_2fr]`, `shadow-[0_8px_24px_rgb(0_0_0/0.2)]` |
| Commas stay commas | `grid-cols-[repeat(auto-fill,minmax(16rem,1fr))]` |
| `calc()` works | `h-[calc(100dvh-4rem)]` |
| Hint the type when it is ambiguous | `text-(length:--size)` vs `text-(color:--brand)` |

### CSS variables: `(...)`

To use a CSS custom property as the value, wrap its name in **parentheses**. Tailwind adds the `var()` for you.

```tsx
// The value comes from a variable set inline. Perfect for dynamic values from data.
<div
  style={{ "--progress": `${percent}%` } as React.CSSProperties}
  className="h-2 w-(--progress) rounded-full bg-teal-600"
/>
```

> **Note:** In v3 this was written `w-[--progress]`. In v4 the square-bracket form expects a full CSS value, so variables use parentheses: `w-(--progress)`, or the long form `w-[var(--progress)]`.

### Arbitrary properties

For a CSS property Tailwind has no utility for, write the whole declaration in brackets:

```html
<div class="[mask-type:luminance] hover:[mask-type:alpha]"></div>
<div class="[--gutter:1rem] md:[--gutter:2rem] px-(--gutter)"></div>
```

The second line sets a CSS variable that changes at a breakpoint and then uses it, a neat way to change several related values at once.

### Arbitrary variants

For a selector Tailwind has no variant for, write it in brackets, with `&` standing for the element:

```html
<!-- Style every <a> inside this element -->
<div class="[&_a]:text-teal-700 [&_a]:underline"> ... </div>

<!-- Style direct <li> children, except the first -->
<ul class="[&>li:not(:first-child)]:mt-2"> ... </ul>

<!-- Arbitrary media query -->
<div class="[@media(any-hover:hover)]:hover:bg-slate-100"></div>
```

> **Warning:** Arbitrary values are an escape hatch, not a style. If you find `text-[#3b82f6]` in twenty places, that colour belongs in your theme as `--color-brand-500`. Repeated arbitrary values are the Tailwind version of the "inconsistent values" problem that utility-first was meant to solve.

> **In one line:** Square brackets give you any exact value, property or selector, parentheses insert a CSS variable, and anything you repeat should move into the theme.

## 13.13 Design tokens with `@theme`

A **design token** is a named design decision: "our primary colour", "our card radius", "our heading font". In Tailwind v4, tokens are **theme variables** defined in CSS with the `@theme` directive. Each theme variable does two things: it becomes a normal CSS custom property, and it creates utility classes.

```css
@import "tailwindcss";

@theme {
  --color-blood-500: oklch(0.55 0.2 25);   /* creates bg-blood-500, text-blood-500, ... */
  --color-blood-700: oklch(0.42 0.17 25);
  --font-display: "Archivo", system-ui, sans-serif;  /* creates font-display */
  --radius-card: 1.25rem;                  /* creates rounded-card */
  --shadow-card: 0 8px 30px rgb(0 0 0 / 0.08);  /* creates shadow-card */
  --breakpoint-3xl: 120rem;                /* creates the 3xl: variant */
}
```

```tsx
<article className="rounded-card bg-white p-6 shadow-card">
  <h2 className="font-display text-2xl text-blood-700">Urgent: O- needed</h2>
</article>
```

And because theme variables are real CSS variables, plain CSS and inline styles can use them too: `color: var(--color-blood-500)`.

### Namespaces

The prefix of a theme variable (its **namespace**) decides which utilities it creates.

| Namespace | Creates | Example token → class |
|---|---|---|
| `--color-*` | `bg-`, `text-`, `border-`, `fill-`, ... | `--color-mint-500` → `bg-mint-500` |
| `--font-*` | `font-` (family) | `--font-urdu` → `font-urdu` |
| `--text-*` | `text-` (size) | `--text-hero` → `text-hero` |
| `--font-weight-*` | `font-` (weight) | `--font-weight-black` |
| `--tracking-*` / `--leading-*` | letter spacing / line height | `--tracking-snug` |
| `--breakpoint-*` | responsive variants | `--breakpoint-3xl` → `3xl:` |
| `--container-*` | container query variants and `max-w-*` | `--container-8xl` |
| `--spacing` / `--spacing-*` | padding, margin, width, gap, ... | `--spacing-gutter` → `px-gutter` |
| `--radius-*` | `rounded-` | `--radius-card` → `rounded-card` |
| `--shadow-*`, `--inset-shadow-*`, `--drop-shadow-*` | shadows | `--shadow-card` |
| `--ease-*` | `ease-` | `--ease-snappy` |
| `--animate-*` | `animate-` | `--animate-fade-in` |
| `--aspect-*` | `aspect-` | `--aspect-poster` |

### Extending, overriding and replacing

```css
@theme {
  /* Extend: add new values next to the defaults */
  --color-brand: #0f766e;

  /* Override: give a default token a new value */
  --breakpoint-sm: 36rem;

  /* Replace a whole namespace: remove all default colours, keep only yours */
  --color-*: initial;
  --color-white: #fff;
  --color-ink: #1a120e;
  --color-brand: #0f766e;
}
```

> **Tip:** Removing the default palette with `--color-*: initial` is a strong way to enforce a brand. Nobody on the team can accidentally use `bg-purple-500`, because that class no longer exists.

### Custom animations in the theme

```css
@theme {
  --animate-fade-up: fade-up 0.5s ease-out both;

  @keyframes fade-up {
    from { opacity: 0; transform: translateY(12px); }
    to   { opacity: 1; transform: none; }
  }
}
```

```tsx
<li className="motion-safe:animate-fade-up">...</li>
```

### `@theme` vs `:root`, and `@theme inline`

> **Difference:** **`@theme` vs `:root`.** Variables in `:root` are ordinary CSS variables; they create no utilities. Variables in `@theme` are CSS variables **and** they create utility classes. Use `@theme` for tokens you want as classes (`bg-brand`). Use `:root` for values you only use inside your own CSS, or for raw per-theme values that `@theme inline` maps into utilities. `@theme` must be at the top level of the file, never inside a selector or media query.

When a theme variable **refers to another variable**, add `inline`:

```css
:root { --brand: #0f766e; }
.dark { --brand: #5eead4; }

@theme inline {
  --color-brand: var(--brand);
}
```

With `inline`, the generated utility uses the value directly:

```css
.bg-brand { background-color: var(--brand); }
```

Without `inline`, the utility would be `background-color: var(--color-brand)`, and `--color-brand` would be resolved once, at `:root`, where it captured `var(--brand)`. CSS resolves a `var()` inside a custom property **where that property is defined**, not where it is used. In nested themes (a `.dark` block lower in the tree) or with `next/font` variables set on `<html>`, the value can then fall back to the wrong thing. `inline` avoids this by putting the reference straight into each utility.

> **Remember:** Use `@theme` for literal values (`--color-brand: #0f766e`). Use `@theme inline` whenever the value is `var(--something)`, such as `next/font` font variables or light/dark semantic tokens.

> **Note:** By default Tailwind only outputs the CSS variables your project actually uses. If you need every theme variable present (for example, JavaScript reads them with `getComputedStyle`), use `@theme static { ... }`.

### Reading your portfolio's theme

Here is the top of your portfolio's real `src/app/globals.css`:

```css
@import "tailwindcss";

/* ─────────────── Design tokens ─────────────── */
:root {
  --bg: #1A120E;
  --bg2: #3A2418;
  --panel: #2D1F18;
  --ink: #D5C4AE;
  --dim: #A89968;
  --a1: #A88462;
  --a2: #6B4A2E;
  --radius: 26px;
  --nav-h: 68px;
  color-scheme: dark;
}

@theme inline {
  --color-bg: var(--bg);
  --color-panel: var(--panel);
  --color-ink: var(--ink);
  --color-dim: var(--dim);
  --color-a1: var(--a1);
  --font-display: var(--font-archivo), system-ui, sans-serif;
  --font-serif: var(--font-instrument), Georgia, serif;
  --font-sans: var(--font-geist), system-ui, sans-serif;
  --font-mono: var(--font-geist-mono), ui-monospace, monospace;
}
```

Read it line by line:

1. `@import "tailwindcss"` brings in the default theme, Preflight and the utility engine.
2. `:root` holds **raw values**. `--radius` and `--nav-h` are used only by hand-written CSS, so they stay out of `@theme` and create no classes.
3. `@theme inline` maps raw values into the `--color-*` namespace, creating `bg-bg`, `bg-panel`, `text-ink`, `text-dim` and `text-a1`.
4. The `--font-*` lines connect `next/font` variables (`--font-archivo` and others, set on `<html>` by `layout.tsx`) to `font-display`, `font-serif`, `font-sans` and `font-mono`. Overriding `--font-sans` also changes the default body font, because Preflight uses `--font-sans`.
5. `inline` is required on every line here, because every value is a `var(...)`.

The rest of the file defines component classes such as `.btn`, `.card` and `.chip` in plain CSS. This is a valid, deliberate mix: Tailwind for tokens and layout, hand-written CSS for a few complex effects (masked gradient borders, the cursor spotlight) that would be unreadable as utilities.

> **In one line:** `@theme` turns CSS variables into design tokens that generate utilities, and `@theme inline` is the right choice whenever a token's value is another variable.

## 13.14 Custom styles: `@layer`, `@utility`, `@custom-variant` and `@apply`

Tailwind v4 configuration is **CSS-first**: all customisation lives in your CSS file, using a few special at-rules called **directives**.

| Directive | Purpose |
|---|---|
| `@import "tailwindcss"` | Load Tailwind |
| `@theme` | Define design tokens (section 13.13) |
| `@source` | Add or exclude files for class scanning |
| `@utility` | Create your own utility that works with all variants |
| `@custom-variant` | Create your own variant |
| `@variant` | Use a Tailwind variant inside your own CSS |
| `@layer base` / `@layer components` | Put plain CSS into Tailwind's layers |
| `@apply` | Copy utilities into a CSS rule |
| `@reference` | Make theme and utilities available in a separate CSS file without duplicating output |
| `@plugin` | Load a plugin such as `@tailwindcss/typography` |
| `@config` | Load a legacy v3 JavaScript config file |

### Base styles

Defaults for plain HTML elements belong in the `base` layer, so any utility can still override them.

```css
@layer base {
  html { scroll-behavior: smooth; }
  h1, h2, h3 { text-wrap: balance; }
  a { text-underline-offset: 3px; }
  button:not(:disabled), [role="button"]:not(:disabled) { cursor: pointer; }
}
```

> **Note:** The last rule is useful in v4: Preflight now gives buttons the browser default `cursor: default`, where v3 used `cursor: pointer`.

### Component classes

For a class you want to reuse **and** still override with utilities, use the `components` layer:

```css
@layer components {
  .card {
    border-radius: var(--radius-xl);
    background-color: var(--color-white);
    padding: --spacing(6);              /* Tailwind function: 6 × --spacing */
    box-shadow: var(--shadow-sm);
  }
}
```

```html
<div class="card p-10">Utilities win: this card has padding 2.5rem</div>
```

`--spacing(6)` is a Tailwind CSS function that compiles to `calc(var(--spacing) * 6)`. Another useful one is `--alpha(var(--color-teal-600) / 20%)`, which produces a semi-transparent colour.

### Custom utilities with `@utility`

`@utility` registers a real utility: it goes into the `utilities` layer and works with every variant (`hover:`, `md:`, `dark:`).

```css
/* A simple utility */
@utility content-auto {
  content-visibility: auto;      /* skip rendering off-screen content */
}

/* A utility with nested selectors */
@utility scrollbar-hidden {
  scrollbar-width: none;
  &::-webkit-scrollbar { display: none; }
}

/* A functional utility that takes a value: tab-2, tab-4, tab-8 ... */
@utility tab-* {
  tab-size: --value(integer);
}
```

```html
<section class="content-auto">...</section>
<div class="flex overflow-x-auto scrollbar-hidden md:scrollbar-auto">...</div>
<pre class="tab-4">...</pre>
```

Recent v4 releases also include a built-in `scrollbar-none` utility (`scrollbar-width: none`). The custom version above still shows the pattern you need for anything that requires a nested selector or pseudo-element.

`--value()` tells Tailwind how to read the part after the dash: `--value(integer)` for bare numbers, `--value(--tab-size-*)` to look up theme keys, and `--value([length])` to accept arbitrary values in brackets.

### Custom variants with `@custom-variant`

```css
/* A theme variant driven by a data attribute */
@custom-variant theme-midnight (&:where([data-theme="midnight"] *));

/* Hover only where a fine pointer exists */
@custom-variant pointer-hover {
  @media (any-hover: hover) {
    &:hover { @slot; }          /* @slot is where the utility's CSS goes */
  }
}
```

```html
<html data-theme="midnight">
  <button class="bg-white theme-midnight:bg-black pointer-hover:underline">...</button>
</html>
```

### Using variants inside your own CSS with `@variant`

```css
.map-panel {
  background: white;
  @variant dark {
    background: var(--color-slate-900);
  }
  @variant md {
    width: 24rem;
  }
}
```

### `@apply`, and when not to use it

`@apply` copies the CSS of utilities into your own rule:

```css
@layer components {
  .btn-primary {
    @apply rounded-lg bg-teal-600 px-4 py-2 font-medium text-white hover:bg-teal-700;
  }
}
```

It looks convenient, and that is the danger. If you `@apply` everything into classes like `.btn-primary`, `.card-header` and `.page-title`, you are back to semantic CSS: naming everything, a growing stylesheet, and styles far from the markup. You have kept Tailwind's build step and lost most of its benefits.

| Use `@apply` | Avoid `@apply` |
|---|---|
| Styling HTML you do not control (Markdown output, a third-party widget, `prose` overrides) | Creating a class for every component |
| A tiny set of truly global classes used outside React components | When a React component would do the same job |
| Inside CSS Modules or separate stylesheets (with `@reference`) | To "clean up" long class lists (use components, `cn` and `cva` instead) |

> **Key idea:** In a React or Next.js project, the reusable unit is the **component**. Instead of `.btn-primary` with `@apply`, write a `<Button variant="primary">` component that holds the classes once (section 13.16). You get one source of truth, type-checked props, and no extra CSS.

### `@reference` for CSS Modules and separate files

A CSS Module (`Card.module.css`) is processed separately from `globals.css`, so it does not know your theme or custom utilities. `@reference` imports those definitions **for reference only**, without outputting a second copy of Tailwind.

```css
/* src/components/Card.module.css */
@reference "../app/globals.css";

.title {
  @apply text-xl font-semibold text-brand;
}
```

> **Common mistake:** Writing `@import "tailwindcss";` at the top of a CSS Module to make `@apply` work. That pulls in the whole of Tailwind (theme variables and Preflight) again, for every module. Use `@reference` with the path to your main stylesheet instead. Better still, use theme variables directly: `color: var(--color-brand);` needs no Tailwind processing at all.

### Controlling scanning with `@source`

```css
@import "tailwindcss";

/* Also scan a UI package in node_modules that ships Tailwind classes */
@source "../node_modules/@pillpoint/ui";

/* Do not scan an old folder you know has no Tailwind classes */
@source not "./legacy";

/* Always generate these, even though they appear only in CMS data */
@source inline("bg-red-600 bg-amber-500 bg-green-600");
```

The last form is called **safelisting**. It is needed when class names come from outside your source files, such as a database or CMS.

> **In one line:** All v4 customisation lives in CSS: `@layer` for plain CSS, `@utility` and `@custom-variant` to extend Tailwind, `@source` for scanning, and `@apply` only for HTML you cannot put classes on.

> **Looking ahead:** Plain CSS is absorbing features that once needed Sass or a build tool. Native nesting and cascade layers already work in all major browsers, `@scope` is arriving, and the CSS Working Group is discussing custom functions and mixins written directly in CSS. Tailwind v4 followed this direction by moving its configuration into CSS at-rules. Expect the gap between "Tailwind CSS" and "standard CSS" to keep shrinking, with more of today's Tailwind directives mapping onto native features. What to learn now: learn the standard features underneath each directive (custom properties, `@layer`, nesting, `@property`), because that knowledge stays useful whatever Tailwind's syntax becomes.

## 13.15 Tailwind v3 vs v4

You will meet both versions: tutorials, Stack Overflow answers and older client projects still use v3. Knowing the differences lets you read old code and upgrade it.

> **The problem it solved:** Tailwind v3 was configured in JavaScript (`tailwind.config.js`), needed a `content` array listing every file to scan, and required the `postcss-import` and `autoprefixer` plugins. Builds were fast but not instant on big projects, and theme values lived in JavaScript, so using them in plain CSS meant the `theme()` function. Version 4 (released in early 2025) replaced the engine with a new, much faster one (parts written in Rust), detects source files automatically, handles imports and vendor prefixes itself, and moves all configuration into CSS so that every design token is a native CSS variable.

### The same setup in both versions

```javascript
// v3: tailwind.config.js
/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ["./src/**/*.{ts,tsx}"],          // files to scan, listed by hand
  darkMode: "class",                          // dark: follows .dark
  theme: {
    extend: {
      colors: { brand: { 500: "#0f766e", 700: "#115e59" } },
      fontFamily: { display: ["var(--font-archivo)", "sans-serif"] },
      screens: { "3xl": "1920px" },
    },
  },
  plugins: [require("@tailwindcss/typography")],
};
```

```css
/* v3: globals.css */
@tailwind base;
@tailwind components;
@tailwind utilities;
```

```javascript
// v3: postcss.config.js
module.exports = { plugins: { tailwindcss: {}, autoprefixer: {} } };
```

The same project in v4 needs only CSS and a one-line PostCSS config:

```css
/* v4: globals.css (no tailwind.config.js at all) */
@import "tailwindcss";
@plugin "@tailwindcss/typography";
@custom-variant dark (&:where(.dark, .dark *));

@theme inline {
  --font-display: var(--font-archivo), sans-serif;
}

@theme {
  --color-brand-500: #0f766e;
  --color-brand-700: #115e59;
  --breakpoint-3xl: 120rem;
}
```

```javascript
// v4: postcss.config.mjs
export default { plugins: { "@tailwindcss/postcss": {} } };
```

### What changed

| Topic | v3 | v4 |
|---|---|---|
| Configuration | `tailwind.config.js` (JavaScript) | `@theme` and directives in CSS |
| Loading Tailwind | `@tailwind base; @tailwind components; @tailwind utilities;` | `@import "tailwindcss";` |
| PostCSS plugin | `tailwindcss` + `autoprefixer` | `@tailwindcss/postcss` (prefixing built in) |
| Content scanning | `content: [...]` required | Automatic; adjust with `@source` |
| Dark mode by class | `darkMode: "class"` | `@custom-variant dark (...)` |
| Custom utilities | `@layer utilities { .x {} }` | `@utility x {}` |
| Theme values in CSS | `theme('colors.red.500')` | `var(--color-red-500)` |
| Opacity | `bg-black bg-opacity-50` | `bg-black/50` |
| CSS variable values | `bg-[--brand]` | `bg-(--brand)` |
| Important | `!flex` | `flex!` |
| Gradients | `bg-gradient-to-r` | `bg-linear-to-r` |
| Shadow / radius / blur names | `shadow-sm`, `shadow`, `rounded`, `blur` | `shadow-xs`, `shadow-sm`, `rounded-sm`, `blur-sm` |
| Ring | `ring` = 3px blue | `ring` = 1px `currentColor`; use `ring-3` for the old size |
| Outline removal | `outline-none` | `outline-hidden` (and `outline-none` now really sets `none`) |
| Default border colour | `gray-200` | `currentColor` |
| Container queries | plugin | built in (`@container`, `@md:`) |
| Variant stacking | right to left | left to right |
| `hover:` on touch | applies on tap | only on devices that can hover |
| Spacing values | fixed list (`p-13` missing) | any number (`p-13` works) |
| Browser support | older browsers | Safari 16.4+, Chrome 111+, Firefox 128+ |

### Upgrading a project

```bash
git switch -c upgrade-tailwind-v4      # always upgrade on a new branch
npx @tailwindcss/upgrade               # needs Node.js 20 or newer
git diff                               # review every change
npm run dev                            # check pages visually, especially borders and shadows
```

The upgrade tool updates dependencies, converts `tailwind.config.js` into CSS, and renames classes in your templates. Review its diff: the renamed `shadow`, `rounded` and `ring` utilities and the new default border colour are the changes most likely to alter how pages look.

> **Warning:** Tailwind v4 relies on modern CSS features such as `@property`, cascade layers and `color-mix()`. On browsers older than Safari 16.4, Chrome 111 or Firefox 128, many styles break. If a client's users are on old devices (some older Android phones, older corporate machines), check your analytics before upgrading, or stay on v3.4.

> **Difference:** **`tailwind.config.js` vs `@theme`.** The JavaScript config is a separate file that Tailwind reads at build time; its values are not CSS variables unless a plugin exposes them. `@theme` lives in your CSS, and every token is a real CSS variable that plain CSS, inline styles, JavaScript (`getComputedStyle`) and animation libraries can all use. A legacy config can still be loaded in v4 with `@config "../tailwind.config.js";` while you migrate.

> **In one line:** Tailwind v4 moved configuration from `tailwind.config.js` into CSS, detects files automatically, and renamed a few utilities, so read old v3 code with the change table in mind.

## 13.16 Managing class names in React

> **The problem it solved:** As teams built design systems with Tailwind in React, two problems kept returning. Components needed conditional classes, which led to unreadable template strings full of ternaries. And when a parent passed `className="p-0"` to a component that already had `p-6`, the result depended on Tailwind's internal CSS order, not on the order in the string, so overrides worked sometimes and failed at other times. Small community libraries appeared to fix each problem: `clsx` for conditional joining, `tailwind-merge` for resolving conflicts, and `class-variance-authority` (`cva`) for describing variants. The `cn()` helper that combines the first two was popularised by shadcn/ui and is now found in most Tailwind React projects.

Long class strings are fine in markup. The hard part is **conditional** and **variant** classes: a button that is primary or secondary, small or large, loading or not; a badge whose colour depends on stock level. This section shows the tools professionals use, in the order you will need them.

### Rule one: never build class names from pieces

Recall section 13.2: Tailwind scans files as plain text. It cannot run your code.

```tsx
// ❌ Broken: "bg-red-600" and "bg-green-600" never appear in the file,
//    so Tailwind never generates them
function Badge({ color }: { color: "red" | "green" }) {
  return <span className={`bg-${color}-600 text-white`}>...</span>;
}

// ✅ Works: map each prop value to a COMPLETE class name
const badgeColors = {
  red: "bg-red-600 text-white",
  green: "bg-green-600 text-white",
} as const;

function Badge({ color }: { color: keyof typeof badgeColors }) {
  return <span className={badgeColors[color]}>...</span>;
}
```

> **Common mistake:** The broken version sometimes *seems* to work during development, because `bg-red-600` happens to be used somewhere else in the project and is already in the CSS. Then someone deletes that other usage and the badge silently loses its colour in production. Always write complete class names, and keep lookup objects like `badgeColors` as the single place a mapping lives.

### `clsx`: conditional classes

`clsx` is a tiny function (under 1 KB) that joins class names and skips falsy values. It accepts strings, objects (`{ class: condition }`) and arrays.

```bash
npm install clsx tailwind-merge
```

```tsx
import clsx from "clsx";

clsx("px-4", isActive && "bg-teal-600", { "opacity-50": disabled }, ["rounded", null]);
// isActive = true, disabled = false  →  "px-4 bg-teal-600 rounded"
```

### `tailwind-merge`: resolving conflicts

Suppose a `Button` component has `px-4 py-2 bg-teal-600`, and a parent passes `className="bg-red-600"` for a delete button. The result is `px-4 py-2 bg-teal-600 bg-red-600`. Which background wins?

It is **not** the one that comes later in the string. In CSS, the order of classes in the `class` attribute does not matter at all. What matters is the order of the rules in the stylesheet, which Tailwind decides. So the result is unpredictable from the component's point of view.

`tailwind-merge` understands Tailwind classes and removes the earlier conflicting ones:

```typescript
import { twMerge } from "tailwind-merge";

twMerge("px-2 py-1 bg-red-500", "p-3 bg-blue-500");
// → "p-3 bg-blue-500"   (p-3 replaces both px-2 and py-1; the later bg wins)
```

> **Difference:** **`clsx` vs `tailwind-merge`.** `clsx` only **joins** strings and drops falsy values; it knows nothing about Tailwind, so `"p-2 p-4"` stays `"p-2 p-4"`. `tailwind-merge` **resolves conflicts** between Tailwind classes so the last one wins, as a component user expects. They solve different problems, so projects combine them.

### The `cn()` helper

Almost every Tailwind + React project has this exact helper. shadcn/ui generates it for you.

```typescript
// src/lib/utils.ts
import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

// Join conditional classes with clsx, then let twMerge resolve conflicts.
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}
```

```tsx
// src/components/ui/Card.tsx
import { cn } from "@/lib/utils";

type CardProps = React.ComponentProps<"div">;   // all normal <div> props, including className

export function Card({ className, ...props }: CardProps) {
  return (
    <div
      className={cn("rounded-xl border border-slate-200 bg-white p-6 shadow-sm", className)}
      {...props}
    />
  );
}

// Usage: the caller's p-0 overrides the default p-6 reliably
<Card className="p-0 overflow-hidden">...</Card>
```

> **Key idea:** Every reusable component should accept a `className` prop and merge it **last** with `cn()`. This lets callers adjust spacing or width for their context without forking the component.

### `cva`: variants as data

When a component has several independent variants, nested ternaries become unreadable. **class-variance-authority** (`cva`) describes variants as a typed object.

```bash
npm install class-variance-authority
```

```tsx
// src/components/ui/Button.tsx
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const buttonVariants = cva(
  // Base classes: always applied
  "inline-flex items-center justify-center gap-2 rounded-lg font-medium transition-colors " +
    "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-600 " +
    "disabled:pointer-events-none disabled:opacity-50",
  {
    variants: {
      variant: {
        primary: "bg-teal-600 text-white hover:bg-teal-700",
        secondary: "border border-slate-300 bg-white text-slate-900 hover:bg-slate-50",
        danger: "bg-red-600 text-white hover:bg-red-700",
        ghost: "text-slate-700 hover:bg-slate-100",
      },
      size: {
        sm: "h-8 px-3 text-sm",
        md: "h-10 px-4",
        lg: "h-12 px-6 text-lg",
      },
    },
    defaultVariants: { variant: "primary", size: "md" },
  },
);

// Props = every <button> prop + the variant props, typed from the cva config
type ButtonProps = React.ComponentProps<"button"> & VariantProps<typeof buttonVariants>;

export function Button({ className, variant, size, ...props }: ButtonProps) {
  return <button className={cn(buttonVariants({ variant, size }), className)} {...props} />;
}
```

```tsx
<Button>Search</Button>                                  {/* primary, md */}
<Button variant="secondary" size="sm">Filters</Button>
<Button variant="danger" onClick={revokeDevice}>Remote lock</Button>
<Button variant="ghost" className="w-full">Cancel</Button>
```

TypeScript now rejects `<Button variant="pink">`, and every variant's classes are written in full, so Tailwind finds them all.

> **Tip:** `cva` also supports `compoundVariants` (extra classes when two variants combine, for example `variant: "ghost"` and `size: "sm"`). Reach for it only when a real design rule needs it; most buttons never do.

> **In one line:** Map props to complete class names, use `clsx` for conditions, `tailwind-merge` for conflicts, `cn()` to combine them, and `cva` to describe variants as typed data.

## 13.17 Component libraries: Radix, Headless UI and shadcn/ui

> **The problem it solved:** Traditional component libraries such as Bootstrap and Material UI came with a fixed visual style. Teams with their own design spent their time overriding that style, while teams that built components themselves usually got keyboard and screen reader behaviour wrong. **Headless** libraries such as Radix UI and Headless UI separated the two jobs: they provide only accessible behaviour and leave every pixel to you. In 2023, **shadcn/ui** went one step further by distributing ready-styled Tailwind components as source code you copy into your project, so you start with a finished design that you fully own.

Buttons and cards are easy. Dropdown menus, dialogs, comboboxes, tabs and tooltips are not. They need keyboard support (arrow keys, Escape, Tab trapping), focus management, screen reader announcements and correct positioning. Writing these correctly takes weeks. Component libraries solve this.

| Library | What it gives you | Styling |
|---|---|---|
| **Radix UI Primitives** | Unstyled, accessible components (Dialog, DropdownMenu, Popover, Tabs, Select, Tooltip...) for React | You style them, often with Tailwind and `data-[state=open]:` variants |
| **Headless UI** | Unstyled accessible components from the Tailwind team, for React and Vue | You style them with Tailwind |
| **shadcn/ui** | Ready-made, styled components **copied into your project** as source code, built on accessible primitives and styled with Tailwind | You own and edit the code |
| **DaisyUI, Flowbite** | Tailwind plugins with pre-designed component classes (`btn`, `card`) | Theme-based, Bootstrap-like |

> **Difference:** **headless vs styled component libraries.** A **headless** library (Radix, Headless UI) provides behaviour and accessibility with no visual design; you decide every pixel. A **styled** library (DaisyUI, Material UI, Bootstrap) provides behaviour **and** a look; you get speed, but changing the look means fighting its defaults. shadcn/ui sits between them: styled components, but delivered as code you own.

### shadcn/ui: copy, do not install

shadcn/ui is not an npm dependency you import from. A CLI copies each component's source file into your project, and you edit it like your own code.

```bash
npx shadcn@latest init            # creates components.json, lib/utils.ts (cn), CSS variables
npx shadcn@latest add button card dialog dropdown-menu input
```

```text
src/
├── app/
│   └── globals.css          ← semantic tokens added (--background, ...)
├── components/
│   └── ui/                  ← copied component source files you now own
│       ├── button.tsx       (cva variants, like section 13.16)
│       ├── card.tsx
│       ├── dialog.tsx       (an accessible primitive + Tailwind styles)
│       └── dropdown-menu.tsx
└── lib/
    └── utils.ts             ← the cn() helper
components.json              ← shadcn settings: paths, style, aliases
```

```tsx
import { Button } from "@/components/ui/button";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger,
} from "@/components/ui/dialog";

export function LockDeviceDialog() {
  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button variant="destructive">Lock device</Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Lock this device remotely?</DialogTitle>
        </DialogHeader>
        {/* Focus is trapped inside, Escape closes, the title is announced */}
      </DialogContent>
    </Dialog>
  );
}
```

> **Difference:** **shadcn/ui vs a normal npm UI library.** With a normal library, components live in `node_modules`; you get updates with `npm update`, but you can only customise what its props allow. With shadcn/ui, components live in your `src/`; you can change anything, but updates are manual (re-run `add` or copy changes). For a product with its own design, owning the code is usually the better trade.

> **Real-world example:** The NOX admin dashboard needs a confirm dialog before "Remote lock", a dropdown of devices, a date-range picker for location history, and data tables. Building each from scratch with correct keyboard and screen reader behaviour would take longer than the dashboard itself. shadcn/ui provides them in an afternoon, and because the code is in the repo, the team restyles them to the NOX brand through the semantic tokens in `globals.css`.

> **In one line:** Use headless primitives or shadcn/ui for complex interactive components, because accessible behaviour is far harder to build than the styling.

> **Looking ahead:** AI coding tools such as Vercel's v0, GitHub Copilot and chat assistants already produce React components styled with Tailwind and shadcn/ui by default. One reason is that the styling sits in the same file as the markup, so a model can generate a complete component in one block. Expect more first drafts of interfaces to be written this way, with developers spending more of their time reviewing, simplifying and fixing accessibility than typing classes. What to learn now: be able to read a long class list quickly and spot problems in it, such as missing focus styles, poor contrast, hard-coded colours instead of tokens and dynamic class names that Tailwind cannot detect.

## 13.18 Building real interfaces

### A responsive donor card (BloodBridge)

```tsx
// src/components/DonorCard.tsx
import { cn } from "@/lib/utils";

type Donor = {
  id: string;
  name: string;
  bloodGroup: string;
  city: string;
  distanceKm: number;
  lastDonation: string;   // ISO date
  available: boolean;
};

export function DonorCard({ donor, className }: { donor: Donor; className?: string }) {
  return (
    <article
      className={cn(
        "@container rounded-2xl border border-slate-200 bg-white p-4 shadow-xs",
        "transition hover:shadow-md dark:border-white/10 dark:bg-slate-900",
        className,
      )}
    >
      <div className="flex flex-col gap-4 @sm:flex-row @sm:items-center">
        {/* Blood group "avatar" */}
        <div
          className="grid size-14 shrink-0 place-items-center rounded-full bg-red-50
                     text-lg font-bold text-red-700 dark:bg-red-950 dark:text-red-300"
        >
          {donor.bloodGroup}
        </div>

        {/* Name and details: min-w-0 lets truncate work inside flex */}
        <div className="min-w-0 flex-1">
          <h3 className="truncate text-base font-semibold text-slate-900 dark:text-white">
            {donor.name}
          </h3>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            {donor.city} · <span className="tabular-nums">{donor.distanceKm.toFixed(1)}</span> km
          </p>
        </div>

        {/* Status + action */}
        <div className="flex items-center gap-3 @sm:flex-col @sm:items-end">
          <span
            className={cn(
              "rounded-full px-2.5 py-0.5 text-xs font-medium",
              donor.available
                ? "bg-green-50 text-green-700 dark:bg-green-950 dark:text-green-300"
                : "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400",
            )}
          >
            {donor.available ? "Available" : "In 90-day cooldown"}
          </span>
          <button
            disabled={!donor.available}
            className="rounded-lg bg-red-600 px-3 py-1.5 text-sm font-medium text-white
                       hover:bg-red-700 focus-visible:outline-2 focus-visible:outline-offset-2
                       focus-visible:outline-red-600 disabled:opacity-50"
          >
            Request
          </button>
        </div>
      </div>
    </article>
  );
}
```

Things to notice: `@container` makes the card adapt to its own width; `min-w-0` lets the name truncate; both the available and unavailable states are written as complete class strings; dark mode is covered on every coloured element; and the button has a visible keyboard focus style.

### A responsive navbar with a mobile menu

```tsx
// src/components/Navbar.tsx
"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { cn } from "@/lib/utils";

const links = [
  { href: "/", label: "Home" },
  { href: "/search", label: "Search medicine" },
  { href: "/pharmacies", label: "Pharmacies" },
];

export function Navbar() {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/80 backdrop-blur-md">
      <nav className="mx-auto flex h-16 max-w-6xl items-center gap-6 px-4" aria-label="Main">
        <Link href="/" className="text-lg font-bold text-teal-700">Pillpoint</Link>

        {/* Desktop links: hidden on phones, flex from md */}
        <ul className="ms-auto hidden items-center gap-6 md:flex">
          {links.map((l) => (
            <li key={l.href}>
              <Link
                href={l.href}
                aria-current={pathname === l.href ? "page" : undefined}
                className="text-sm text-slate-600 hover:text-slate-900
                           aria-[current=page]:font-semibold aria-[current=page]:text-teal-700"
              >
                {l.label}
              </Link>
            </li>
          ))}
        </ul>

        {/* Menu button: only on phones */}
        <button
          type="button"
          onClick={() => setOpen((o) => !o)}
          aria-expanded={open}
          aria-controls="mobile-menu"
          className="ms-auto rounded-lg p-2 hover:bg-slate-100 md:hidden"
        >
          <span className="sr-only">{open ? "Close menu" : "Open menu"}</span>
          <span aria-hidden="true" className="text-xl">{open ? "✕" : "☰"}</span>
        </button>
      </nav>

      {/* Mobile panel */}
      <div
        id="mobile-menu"
        className={cn("border-t border-slate-200 md:hidden", !open && "hidden")}
      >
        <ul className="flex flex-col p-2">
          {links.map((l) => (
            <li key={l.href}>
              <Link
                href={l.href}
                onClick={() => setOpen(false)}
                className="block rounded-lg px-3 py-2 text-slate-700 hover:bg-slate-100"
              >
                {l.label}
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </header>
  );
}
```

The pattern to remember: `hidden md:flex` shows something only from `md`, and `md:hidden` shows something only below `md`. `aria-expanded` and `aria-controls` tell screen readers what the button does, and `aria-current="page"` both styles and announces the current link.

### A dashboard layout (NOX)

```tsx
// src/app/(dashboard)/layout.tsx
export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-dvh bg-slate-50 lg:grid lg:grid-cols-[16rem_1fr]">
      {/* Sidebar: hidden on small screens, sticky full-height column from lg */}
      <aside className="hidden border-e border-slate-200 bg-white lg:sticky lg:top-0
                        lg:flex lg:h-dvh lg:flex-col">
        <div className="flex h-16 items-center px-6 text-lg font-bold">NOX</div>
        <nav className="flex-1 space-y-1 overflow-y-auto px-3" aria-label="Dashboard">
          <a href="/devices" className="block rounded-lg px-3 py-2 text-sm hover:bg-slate-100">
            Devices
          </a>
          <a href="/alerts" className="block rounded-lg px-3 py-2 text-sm hover:bg-slate-100">
            Alerts
          </a>
        </nav>
      </aside>

      <div className="flex min-w-0 flex-col">
        <header className="sticky top-0 z-30 flex h-16 items-center border-b border-slate-200
                           bg-white/80 px-4 backdrop-blur-md sm:px-6">
          <h1 className="text-lg font-semibold">Live overview</h1>
        </header>
        <main className="flex-1 p-4 sm:p-6">{children}</main>
      </div>
    </div>
  );
}
```

```tsx
// src/app/(dashboard)/page.tsx
const stats = [
  { label: "Devices online", value: "1,284" },
  { label: "Active alerts", value: "7" },
  { label: "Locked remotely", value: "23" },
  { label: "Avg. GPS delay", value: "1.8 s" },
];

export default function OverviewPage() {
  return (
    <div className="space-y-6">
      {/* 1 → 2 → 4 columns */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map((s) => (
          <div key={s.label} className="rounded-xl border border-slate-200 bg-white p-5">
            <p className="text-sm text-slate-500">{s.label}</p>
            <p className="mt-2 text-3xl font-semibold tabular-nums">{s.value}</p>
          </div>
        ))}
      </section>

      {/* Map takes 2/3, alerts 1/3 on large screens; stacked on small */}
      <section className="grid gap-4 lg:grid-cols-3">
        <div className="aspect-video rounded-xl border border-slate-200 bg-white lg:col-span-2">
          {/* live map component */}
        </div>
        <ul className="divide-y divide-slate-100 rounded-xl border border-slate-200 bg-white">
          <li className="p-4 text-sm">Device #A12 left geofence</li>
          <li className="p-4 text-sm">Battery low on #B07</li>
        </ul>
      </section>

      {/* Wide tables scroll inside their own box instead of breaking the page */}
      <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
        <table className="min-w-[40rem] w-full text-left text-sm">...</table>
      </div>
    </div>
  );
}
```

> **Common mistake:** A wide table or long code line makes the **whole page** scroll sideways on phones. Wrap the wide element in `overflow-x-auto` so only that box scrolls, and add `min-w-0` to the grid or flex column that contains it (as on the `flex min-w-0 flex-col` wrapper above), otherwise the column grows to fit the table and the overflow wrapper never activates.

> **In one line:** Real layouts combine a small set of patterns: `hidden md:flex` for responsive visibility, grid columns that change at breakpoints, sticky headers, `min-w-0` on flexible columns, and `overflow-x-auto` around wide content.

## 13.19 Performance and production

### Why Tailwind CSS stays small

The old way to keep utility CSS small was **purging**: generate every possible class, then delete unused ones with a tool such as PurgeCSS (Tailwind v2 had a `purge` option). Since v3, Tailwind generates only what it finds in the first place, and v4 finds sources automatically. The result: CSS size grows with the **number of different classes you use**, not with the number of pages. A site with 10 pages and a site with 500 pages that reuse the same components produce almost the same CSS file.

```bash
npm run build          # Next.js production build: CSS is generated and minified
ls -lh .next/static/css/   # see the real CSS file size
```

### Performance habits

| Habit | Why |
|---|---|
| Write complete class names (no string building) | Missing classes are bugs; safelisting is a last resort |
| Keep `@source inline()` safelists small | Each safelisted class ships to every user |
| Animate `transform` and `opacity` (`translate-*`, `scale-*`, `opacity-*`) | They can run on the GPU compositor without re-layout (Chapter 12) |
| Use `will-change-transform` only on elements that are about to animate | Each one uses extra GPU memory |
| Reserve space with `aspect-*` or fixed sizes on images and maps | Prevents layout shift (CLS, a Core Web Vital) |
| Prefer `next/font` + `@theme inline` for fonts | Self-hosted, no layout shift from font swapping |
| Use `content-auto` (`content-visibility: auto`) on long off-screen sections | The browser skips rendering them until needed |

> **Note:** Tailwind has no JavaScript runtime. Its classes cost nothing at runtime beyond normal CSS. By contrast, runtime CSS-in-JS libraries (such as classic styled-components) generate styles in JavaScript while the page runs, which costs time and does not work in React Server Components.

### Long class lists and readability

```tsx
// Hard to scan: one long line
<button className="inline-flex h-10 items-center justify-center gap-2 rounded-lg bg-teal-600 ...">

// Better: a component (Button with cva), or group by concern across lines
<button
  className={cn(
    "inline-flex h-10 items-center justify-center gap-2 px-4",   // layout
    "rounded-lg bg-teal-600 font-medium text-white",              // look
    "transition-colors hover:bg-teal-700",                        // interaction
    "focus-visible:outline-2 disabled:opacity-50",                // states
  )}
>
```

> **In one line:** Tailwind's CSS grows with the variety of classes, not the size of the site, so the main performance rules are complete class names, small safelists, and animating only transform and opacity.

> **From the past:** In 2020 Facebook rebuilt facebook.com with React and described the work in an engineering blog post. One problem was CSS: years of hand-written stylesheets had grown so large that the home page loaded far more CSS than it used. The team switched to **atomic CSS** generated at build time, where each property and value pair becomes one small reusable class, and reported that the CSS on the home page shrank to a small fraction of its old size. They later open-sourced the library as **StyleX** in 2023. The lesson for you: two very different teams, Tailwind's community and Facebook's engineers, reached the same answer, because atomic classes stop CSS from growing with the number of pages.

## 13.20 Tailwind compared with other approaches

| Approach | How you write styles | Strengths | Weaknesses | Good fit |
|---|---|---|---|---|
| **Plain CSS** | Global `.css` files with your own class names | No tools, full CSS power, learned once | Naming, global side effects, grows forever | Small sites, learning CSS |
| **CSS Modules** | `Card.module.css`, imported as `styles.title` | Class names scoped per file automatically, real CSS | Still two files per component; no shared design scale by default | Teams who prefer real CSS in React |
| **Sass/SCSS** | CSS with variables, nesting, mixins, compiled | Mature, powerful | Much of it now exists in native CSS; Tailwind v4 is not designed to be combined with it | Existing Sass codebases |
| **Bootstrap** | Pre-built components (`btn btn-primary`, `card`) plus a grid | Very fast to start, consistent look | Sites look "Bootstrap"; customising means overriding | Admin panels, quick prototypes |
| **CSS-in-JS** (styled-components, Emotion) | Styles written in JavaScript next to components | Dynamic styles from props | Runtime cost; poor fit for Server Components | Older React apps |
| **Tailwind CSS** | Utility classes in markup, tokens in `@theme` | Fast iteration, consistent scale, small CSS, no naming, no runtime | Busy markup; must learn the vocabulary; needs components to avoid repetition | React/Next.js apps, design systems |

> **Difference:** **Tailwind vs Bootstrap.** Bootstrap gives you **finished components** with a look (`btn-primary` is already a blue button). Tailwind gives you **building blocks** with no look of their own; every design is your own. Bootstrap is faster for the first day; Tailwind is faster when the product has its own design.

> **Difference:** **Tailwind vs CSS Modules.** Both avoid global naming collisions. CSS Modules do it by renaming your classes per file and keep you writing ordinary CSS in a second file. Tailwind does it by having no custom classes at all, and keeps everything in one file with a shared scale. They can be mixed: use Tailwind for most UI and a CSS Module (with `@reference`) for a rare complex effect.

> **Tip:** Tailwind does not replace knowing CSS; it assumes it. Every utility is a CSS property you learned in Chapter 12. When a layout breaks, you still debug it in DevTools by reading the computed CSS, so the developers who are best at Tailwind are the ones who are best at CSS.

> **In one line:** Choose Tailwind for component-based apps with a custom design, Bootstrap for speed with a ready look, CSS Modules for scoped hand-written CSS, and plain CSS when no build step is wanted.

## 13.21 Putting it all together: the Pillpoint search page

We now build the medicine search results page for **Pillpoint**: a Next.js page that receives a search term, calls the NestJS API for pharmacies that have the medicine in stock, and shows responsive cards next to a map panel, with light and dark themes.

### File structure

```text
pillpoint-web/
├── postcss.config.mjs            @tailwindcss/postcss
├── .prettierrc                   prettier-plugin-tailwindcss
├── .env.local                    API_URL=http://localhost:4000
└── src/
    ├── app/
    │   ├── globals.css           tokens, dark variant, base layer
    │   ├── layout.tsx            fonts, theme script, Navbar
    │   └── search/
    │       └── page.tsx          server component: fetch + layout
    ├── components/
    │   ├── Navbar.tsx            section 13.18
    │   ├── PharmacyCard.tsx      container-query card
    │   ├── StockBadge.tsx        status → complete class names
    │   └── ui/
    │       └── Button.tsx        cva variants (section 13.16)
    └── lib/
        ├── utils.ts              cn()
        └── stock.ts              pure stock-level logic (unit tested)
```

### Step 1: tokens and theme

```css
/* src/app/globals.css */
@import "tailwindcss";

@custom-variant dark (&:where(.dark, .dark *));

:root {
  --background: oklch(0.985 0.002 250);
  --surface: oklch(1 0 0);
  --foreground: oklch(0.22 0.02 260);
  --muted: oklch(0.52 0.02 260);
  --border: oklch(0.91 0.01 260);
  --primary: oklch(0.55 0.1 185);           /* teal */
  --primary-foreground: oklch(0.99 0 0);
}

.dark {
  --background: oklch(0.16 0.02 260);
  --surface: oklch(0.21 0.02 260);
  --foreground: oklch(0.95 0.01 260);
  --muted: oklch(0.7 0.02 260);
  --border: oklch(1 0 0 / 12%);
  --primary: oklch(0.75 0.11 185);
  --primary-foreground: oklch(0.18 0.02 260);
}

@theme inline {
  --color-background: var(--background);
  --color-surface: var(--surface);
  --color-foreground: var(--foreground);
  --color-muted: var(--muted);
  --color-border: var(--border);
  --color-primary: var(--primary);
  --color-primary-foreground: var(--primary-foreground);
  --font-sans: var(--font-inter), system-ui, sans-serif;
}

@layer base {
  body { background-color: var(--color-background); color: var(--color-foreground); }
  button:not(:disabled) { cursor: pointer; }
}
```

### Step 2: pure logic, kept out of the markup

The rule that decides a stock level is business logic. Keeping it in a plain TypeScript file makes it easy to test, and the component only maps the result to classes.

```typescript
// src/lib/stock.ts
export type StockLevel = "out" | "low" | "in";

export function stockLevel(quantity: number): StockLevel {
  if (quantity <= 0) return "out";
  if (quantity < 10) return "low";
  return "in";
}
```

```typescript
// src/lib/stock.test.ts (run with: npx vitest run)
import { describe, expect, it } from "vitest";
import { stockLevel } from "./stock";

describe("stockLevel", () => {
  it("classifies quantities", () => {
    expect(stockLevel(0)).toBe("out");
    expect(stockLevel(3)).toBe("low");
    expect(stockLevel(10)).toBe("in");
  });
});
```

### Step 3: a badge with complete class names

```tsx
// src/components/StockBadge.tsx
import { cn } from "@/lib/utils";
import { stockLevel, type StockLevel } from "@/lib/stock";

// Every class is written in full, so Tailwind's scanner finds all of them
const styles: Record<StockLevel, string> = {
  in: "bg-green-50 text-green-700 ring-green-600/20 dark:bg-green-950 dark:text-green-300",
  low: "bg-amber-50 text-amber-800 ring-amber-600/20 dark:bg-amber-950 dark:text-amber-300",
  out: "bg-red-50 text-red-700 ring-red-600/20 dark:bg-red-950 dark:text-red-300",
};

const labels: Record<StockLevel, string> = {
  in: "In stock",
  low: "Low stock",
  out: "Out of stock",
};

export function StockBadge({ quantity }: { quantity: number }) {
  const level = stockLevel(quantity);
  return (
    <span
      className={cn(
        "rounded-full px-2 py-0.5 text-xs font-medium ring-1 ring-inset",
        styles[level],
      )}
    >
      {labels[level]}
    </span>
  );
}
```

### Step 4: the card

```tsx
// src/components/PharmacyCard.tsx
import { Button } from "@/components/ui/Button";
import { StockBadge } from "@/components/StockBadge";

export type Pharmacy = {
  id: string;
  name: string;
  address: string;
  distanceKm: number;
  quantity: number;
  priceRs: number;
  openNow: boolean;
};

export function PharmacyCard({ p }: { p: Pharmacy }) {
  return (
    <li className="@container">
      <article className="flex flex-col gap-3 rounded-xl border border-border bg-surface p-4
                          @md:flex-row @md:items-center">
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <h3 className="truncate font-semibold">{p.name}</h3>
            <StockBadge quantity={p.quantity} />
          </div>
          <p className="mt-1 truncate text-sm text-muted">{p.address}</p>
          <p className="mt-1 text-sm text-muted">
            <span className="tabular-nums">{p.distanceKm.toFixed(1)} km</span>
            {" · "}
            <span className={p.openNow ? "text-green-700 dark:text-green-400" : ""}>
              {p.openNow ? "Open now" : "Closed"}
            </span>
          </p>
        </div>
        <div className="flex items-center justify-between gap-4 @md:flex-col @md:items-end">
          <p className="text-lg font-semibold tabular-nums">
            Rs {p.priceRs.toLocaleString("en-PK")}
          </p>
          <Button size="sm" disabled={p.quantity <= 0}>Reserve</Button>
        </div>
      </article>
    </li>
  );
}
```

### Step 5: the page, fetching from the NestJS API

```tsx
// src/app/search/page.tsx: a Server Component (no "use client")
import { PharmacyCard, type Pharmacy } from "@/components/PharmacyCard";

type Props = { searchParams: Promise<{ q?: string }> };   // Next.js 15: searchParams is async

export default async function SearchPage({ searchParams }: Props) {
  const { q = "" } = await searchParams;

  // Server-side call to the NestJS API; API_URL is not exposed to the browser
  const res = await fetch(
    `${process.env.API_URL}/pharmacies?medicine=${encodeURIComponent(q)}`,
    { cache: "no-store" },               // stock changes constantly: always fresh
  );
  const pharmacies: Pharmacy[] = res.ok ? await res.json() : [];

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6">
      <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
        Results for <span className="text-primary">“{q}”</span>
      </h1>
      <p className="mt-1 text-sm text-muted">{pharmacies.length} pharmacies nearby</p>

      {/* Stacked on phones; list + sticky map from lg */}
      <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,1fr)_24rem]">
        {pharmacies.length === 0 ? (
          <p className="rounded-xl border border-dashed border-border p-10 text-center text-muted">
            No pharmacy has this medicine in stock right now.
          </p>
        ) : (
          <ul className="flex flex-col gap-3">
            {pharmacies.map((p) => <PharmacyCard key={p.id} p={p} />)}
          </ul>
        )}

        <aside
          aria-label="Map"
          className="order-first aspect-video rounded-xl border border-border bg-surface
                     lg:sticky lg:top-20 lg:order-none lg:aspect-auto lg:h-[calc(100dvh-7rem)]"
        >
          {/* Google Maps client component goes here (Chapter 17) */}
        </aside>
      </div>
    </div>
  );
}
```

### How the layers connect

```text
Browser: /search?q=panadol
   │
   ▼
Next.js server: search/page.tsx (Server Component)
   │   fetch(API_URL + "/pharmacies?medicine=panadol")
   ▼
NestJS API (Chapter 23) ──► PostgreSQL (Part V)
   │   JSON: [{ id, name, quantity, priceRs, ... }]
   ▼
Next.js renders HTML with Tailwind classes
   │
   ▼
Browser receives HTML + one CSS file containing only the classes used
(generated at build time by @tailwindcss/postcss from globals.css)
```

### Step 6: run, check and build

```bash
npm install clsx tailwind-merge class-variance-authority
npm install -D vitest prettier prettier-plugin-tailwindcss
npm run dev                         # visit /search?q=panadol
npx vitest run                      # unit tests for lib/stock.ts
npx prettier --write "src/**/*.tsx" # sorts classes consistently
npm run build && npm run start      # production build with minified CSS
```

Check the page at three widths in DevTools' device toolbar (375 px, 768 px and 1280 px), toggle dark mode, and Tab through it with the keyboard to confirm every button shows a focus outline.

> **Real-world example:** This is the structure your portfolio already follows: tokens in `globals.css` mapped with `@theme inline`, content separated from components (its `site.ts`), and logic in small tested files under `lib/`. Pillpoint simply applies the same discipline to a data-driven page.

## Tailwind CSS cheat sheet

| Goal | Classes |
|---|---|
| Centre content in a page | `mx-auto max-w-6xl px-4` |
| Centre one thing both ways | `grid place-items-center` |
| Row with space between | `flex items-center justify-between gap-4` |
| Stack with gaps | `flex flex-col gap-4` |
| Responsive grid | `grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3` |
| Grid with no breakpoints | `grid grid-cols-[repeat(auto-fill,minmax(16rem,1fr))] gap-4` |
| Truncate text in a flex row | `min-w-0 flex-1` on the item, `truncate` on the text |
| Full-height mobile layout | `min-h-dvh` |
| Hide on phones / show only on phones | `hidden md:block` / `md:hidden` |
| Card | `rounded-xl border border-slate-200 bg-white p-6 shadow-sm` |
| Primary button | `rounded-lg bg-teal-600 px-4 py-2 text-white hover:bg-teal-700` |
| Keyboard focus | `focus-visible:outline-2 focus-visible:outline-offset-2` |
| Disabled | `disabled:opacity-50 disabled:pointer-events-none` |
| Semi-transparent overlay | `fixed inset-0 bg-black/50` |
| Frosted header | `sticky top-0 bg-white/80 backdrop-blur-md` |
| Parent hover affects child | `group` on parent, `group-hover:` on child |
| Show error after invalid input | `peer` on input, `peer-user-invalid:block` on message |
| Dark mode | `dark:bg-slate-900 dark:text-white` |
| Reduced motion | `motion-safe:animate-…` or `motion-reduce:transition-none` |
| Use a CSS variable | `w-(--progress)` |
| Exact value | `top-[117px]` (move it to `@theme` if repeated) |
| Add a token | `@theme { --color-brand: #0f766e; }` → `bg-brand` |
| Token from a variable | `@theme inline { --color-bg: var(--bg); }` |
| Class-based dark mode | `@custom-variant dark (&:where(.dark, .dark *));` |
| Custom utility | `@utility content-auto { content-visibility: auto; }` |

## Chapter summary

- **Utility-first CSS** replaces hand-named classes with small, single-purpose classes from a shared design scale, composed in markup. In React the reusable unit becomes the **component**, not a CSS class.
- Tailwind is a **build-time** tool: it scans files as **plain text**, generates CSS only for classes it finds, and places it in cascade layers (`theme, base, components, utilities`) so utilities win. **Preflight** resets browser defaults.
- In Next.js, Tailwind v4 needs the **`@tailwindcss/postcss`** plugin in `postcss.config.mjs`, **`@import "tailwindcss"`** in `globals.css`, and that file imported once in `layout.tsx`. There is no `tailwind.config.js`.
- A class reads as **variants : utility - value / modifier**. Spacing is multiples of `--spacing` (0.25rem), and any number works.
- Colours share one palette across `text-`, `bg-`, `border-`, `ring-` and more; `/50` sets colour opacity. In v4, `border` defaults to `currentColor`.
- Flexbox and Grid map directly to utilities. **`min-w-0`** fixes truncation and overflow inside flex and grid items.
- Responsive design is **mobile first**: no prefix means all sizes, `md:` means "768 px and up", `max-md:` means "below 768 px". **Container queries** (`@container`, `@md:`) respond to the parent's size.
- States are variants: `hover:`, `focus-visible:`, `disabled:`, `group-hover:`, `peer-invalid:`, `has-checked:`, `data-[state=open]:`, `aria-expanded:`.
- `dark:` follows the system by default; `@custom-variant dark (...)` makes it follow a class; **semantic tokens** mapped with `@theme inline` avoid writing `dark:` everywhere.
- **Arbitrary values** use `[...]` with `_` for spaces; CSS variables use `(--name)`. Repeated arbitrary values belong in the theme.
- **`@theme`** variables are design tokens that create utilities; namespaces such as `--color-*` and `--breakpoint-*` decide which. Use **`@theme inline`** when a value is another `var()`.
- Customise in CSS with `@layer base/components`, **`@utility`**, **`@custom-variant`**, `@variant`, `@source` and `@plugin`. Use **`@apply`** only for HTML you cannot add classes to; prefer components.
- **v3 → v4**: JavaScript config became CSS, `@tailwind` became `@import`, content detection is automatic, and some utilities were renamed (`shadow`, `rounded`, `ring`, `outline-none`, `bg-gradient-*`). Use `npx @tailwindcss/upgrade` on a branch.
- Never build class names from pieces. Use **`clsx`** for conditions, **`tailwind-merge`** for conflicts, a **`cn()`** helper to combine them, and **`cva`** for typed variants.
- Use **headless primitives** (Radix, Headless UI) or **shadcn/ui** for accessible interactive components.
- Tailwind's CSS grows with the **variety** of classes, not the number of pages. There is no runtime cost.

## Key terms

| Term | Simple meaning |
|---|---|
| Utility class | A small class that does one styling job, such as `p-4` or `flex` |
| Utility-first | Building designs mainly by composing utility classes in markup |
| Semantic class | A class named after what an element is (`.donor-card`), styled elsewhere |
| Preflight | Tailwind's base reset that removes browser default styles |
| PostCSS | A tool that transforms CSS with plugins; runs Tailwind in Next.js |
| `@tailwindcss/postcss` | The PostCSS plugin package for Tailwind v4 |
| Cascade layer | A native CSS `@layer` that controls which group of rules wins |
| Variant | A prefix that makes a utility conditional (`hover:`, `md:`, `dark:`) |
| Modifier | The part after `/`, such as opacity in `bg-black/50` |
| Breakpoint | A viewport width where responsive variants start applying |
| Mobile first | Unprefixed styles for small screens, prefixed overrides for larger ones |
| Container query | A style rule based on a parent element's size (`@container`, `@md:`) |
| `group` / `peer` | Marker classes that let elements react to a parent's / earlier sibling's state |
| Arbitrary value | An exact value in square brackets, such as `w-[37rem]` |
| Design token | A named design decision (colour, radius, font) used everywhere |
| Theme variable | A CSS variable in `@theme` that also creates utilities |
| Namespace | The prefix of a theme variable (`--color-*`) that decides which utilities it creates |
| `@theme inline` | Theme mode that inlines a variable reference into utilities |
| Semantic token | A colour named by role (background, primary) whose value can change per theme |
| `@utility` | Directive that creates a custom utility working with all variants |
| `@custom-variant` | Directive that creates or overrides a variant, such as class-based `dark` |
| `@apply` | Directive that copies utility CSS into a custom rule |
| `@source` | Directive that adds, excludes or safelists sources for class scanning |
| Safelisting | Forcing classes to be generated even if they do not appear in files |
| `clsx` | A tiny function that joins class names conditionally |
| `tailwind-merge` | A function that removes conflicting Tailwind classes, keeping the last |
| `cn()` | A helper combining `clsx` and `tailwind-merge` |
| `cva` | class-variance-authority: describes component variants as typed data |
| Headless component | A component with behaviour and accessibility but no built-in styles |
| shadcn/ui | A collection of components copied into your project as editable source |

## Exercises

1. Create a new Next.js app with Tailwind using `create-next-app`. Open `postcss.config.mjs`, `globals.css` and `layout.tsx` and write one sentence explaining what each contributes to Tailwind working.
2. Using the standalone CLI in an empty folder, generate CSS for an HTML file that uses `p-4`, `md:p-8` and `hover:bg-teal-600`. Open the output and find the media query and the `@media (hover: hover)` rule.
3. Without looking it up, write the pixel values for `p-3`, `gap-6`, `w-72` and `mt-0.5`, then check them in DevTools.
4. Rebuild this semantic CSS as utilities on the HTML: `.alert { display: flex; gap: 12px; padding: 16px; border-radius: 12px; background: #fef2f2; color: #991b1b; }`.
5. Build a pricing section with three cards that are stacked on phones, two columns from `sm`, and three from `lg`. The middle card must have a highlighted border.
6. Make a search input that highlights its whole wrapper with a teal ring when focused (`focus-within:`), and shows a red message below only after the user has typed an invalid email (`peer` and `user-invalid`).
7. Create a card component that switches from vertical to horizontal layout using **container queries**. Place it in both a full-width list and a `w-80` sidebar and confirm each behaves correctly.
8. Add class-based dark mode to a project with `@custom-variant`, write the no-flash head script, and build a toggle button that remembers the choice in `localStorage`.
9. Convert the colours in exercise 8 to **semantic tokens** (`--background`, `--foreground`, `--primary`) mapped with `@theme inline`, then remove every `dark:` class from your components.
10. Add a brand colour scale (`--color-brand-50` to `--color-brand-900`), a `font-display` font from `next/font`, and a custom `animate-fade-up` animation to `@theme`. Use all three on a page.
11. Write a `Badge` component with `cva` that has `tone` (`neutral`, `success`, `warning`, `danger`) and `size` (`sm`, `md`) variants, accepts `className`, and merges it with `cn()`. Show that `<Badge className="px-6">` overrides the default padding.
12. Find the bug: `` const cls = `text-${level === "high" ? "red" : "green"}-600`; ``. Explain why the colour may disappear in production and rewrite it correctly.
13. Take a small Tailwind v3 project (or the v3 config in section 13.15), upgrade it on a new branch with `npx @tailwindcss/upgrade`, and list every class the tool renamed.
14. Build the NOX dashboard layout from section 13.18 with a working mobile sidebar: a menu button below `lg` that opens the sidebar as an overlay (`fixed inset-0`, `bg-black/50` backdrop), closes on Escape, and uses `aria-expanded`.

## Interview questions

> **Interview:** What is utility-first CSS, and why would a team choose it over semantic class names?

Utility-first CSS styles elements by composing small, single-purpose classes such as `flex`, `p-4` and `text-slate-700`, taken from a shared design scale, instead of writing custom semantic classes in a separate stylesheet. Teams choose it because it removes the cost of naming things, keeps styles next to the markup they affect, prevents global side effects, enforces consistent spacing and colour values, and keeps the CSS file small because it grows with the variety of classes rather than the number of pages. In component frameworks the component itself provides the reusable, meaningful name, so semantic CSS classes add little.

> **Interview:** How does Tailwind know which CSS to generate, and what problem does that create with dynamic class names?

Tailwind scans the project's source files as plain text, looking for tokens that match known utilities, and generates CSS only for those. It never executes the code, so a class built at runtime such as `` `bg-${color}-600` `` is never seen as `bg-red-600`, and that CSS is not generated. The fix is to always write complete class names, typically by mapping props to full strings in an object, or, for values that come from a database, safelisting them with `@source inline()`.

> **Interview:** What changed between Tailwind v3 and v4?

Version 4 moved configuration from `tailwind.config.js` into CSS: you load Tailwind with `@import "tailwindcss"`, define design tokens as CSS variables in `@theme`, and customise with directives such as `@utility`, `@custom-variant`, `@source` and `@plugin`. Content detection became automatic, the PostCSS plugin moved to `@tailwindcss/postcss` and handles imports and vendor prefixes itself, and container queries became built in. Several utilities were renamed (for example `shadow-sm` became `shadow-xs`, `outline-none` became `outline-hidden`, `bg-gradient-to-r` became `bg-linear-to-r`), the default border colour became `currentColor`, the important modifier moved to the end (`flex!`), and v4 requires modern browsers (Safari 16.4+, Chrome 111+, Firefox 128+).

> **Interview:** What does `@theme inline` do, and when do you need it?

`@theme` defines theme variables that both become CSS variables and generate utilities. When a theme variable's value is a reference to another variable, such as `--color-bg: var(--bg)` or a `next/font` variable, the `inline` option makes Tailwind write that reference directly into each utility (`background-color: var(--bg)`) instead of pointing at the theme variable. This matters because CSS resolves a `var()` inside a custom property where that property is defined, so without `inline` a value defined at `:root` would not pick up overrides set lower in the tree, such as a `.dark` block or font variables on `<html>`.

> **Interview:** Why do projects use both `clsx` and `tailwind-merge`, usually through a `cn()` function?

`clsx` builds a class string from conditions, objects and arrays and drops falsy values, but it does not understand Tailwind, so conflicting classes such as `p-6` and `p-0` both remain. Because the order of classes in an HTML attribute does not decide which CSS rule wins, a component cannot reliably let a caller override its defaults. `tailwind-merge` understands Tailwind's utility groups and removes earlier conflicting classes. `cn(...inputs)` simply runs `twMerge(clsx(inputs))`, giving conditional classes plus predictable overrides through a `className` prop.

> **Interview:** When is `@apply` appropriate, and why is overusing it considered an anti-pattern?

`@apply` is appropriate when you must style HTML you cannot add classes to, such as rendered Markdown or third-party widgets, or for a very small number of global classes. Overusing it to create classes like `.btn-primary` for every component recreates semantic CSS: you are naming things again, the stylesheet grows, styles move away from markup, and you lose the visibility of utilities. In React the better abstraction is a component, often with `cva` for variants, which keeps the classes in one place without extra CSS.

> **Interview:** What is the difference between a breakpoint variant like `md:` and a container query variant like `@md:`?

`md:` compiles to a media query on the viewport width, so it reacts to the size of the browser window. `@md:` compiles to a container query and reacts to the size of the nearest ancestor marked with `@container`. Breakpoints suit page-level layout decisions such as showing a sidebar; container queries suit reusable components that appear in containers of different widths, such as a card used both in a full-width list and a narrow side panel.

> **Interview:** How would you implement a dark mode toggle with Tailwind v4 without a flash of the wrong theme?

Override the dark variant with `@custom-variant dark (&:where(.dark, .dark *));` so `dark:` utilities follow a class on `<html>`. Add a tiny inline script in the document head that reads the saved choice from `localStorage`, falls back to `matchMedia("(prefers-color-scheme: dark)")`, and toggles the `dark` class before the body is painted; in Next.js also set `suppressHydrationWarning` on `<html>` because the class differs from the server HTML. A toggle button flips the class and saves the choice. For larger apps, define semantic colour tokens per theme in CSS and map them with `@theme inline`, so components need no `dark:` classes at all.

> **Interview:** A component's `truncate` class does not work on a long name inside a flex row. Why, and how do you fix it?

Flex items have `min-width: auto` by default, which means they will not shrink below the width of their content. The text's container therefore grows to fit the full name, and there is never any overflow for `truncate` to cut. Adding `min-w-0` to the flex item (often together with `flex-1`) allows it to shrink below its content width, so `overflow: hidden` and `text-overflow: ellipsis` from `truncate` can take effect. The same applies to grid items, and to wide tables inside flexible columns.
