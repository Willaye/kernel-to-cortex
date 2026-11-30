# Chapter 12: CSS

HTML gives a page its structure. CSS decides everything you see: colours, fonts, spacing, the layout of a dashboard, how a card grid becomes one column on a phone, the dark theme, the hover effect on a button and the smooth slide of a menu. Even when you write Tailwind classes (Chapter 13) or Flutter-style layouts in React Native, the browser is still running CSS underneath. When a Tailwind class "does nothing", when a modal hides behind a header despite `z-index: 9999`, or when a flex item refuses to shrink, only a developer who understands CSS itself can fix it quickly.

CSS has a reputation for being unpredictable. It is not. It follows a small number of clear rules: the cascade decides which rule wins, the box model decides how big things are, and a few layout systems decide where things go. Most "CSS is weird" moments come from not knowing one of these rules. Once you know them, CSS becomes one of the most powerful tools you have, because a few lines can do what would take hundreds of lines of JavaScript.

This chapter starts with a single rule that turns a heading red and ends with a complete, responsive, themeable BloodBridge dashboard built with Grid, Flexbox, custom properties, container queries and accessible motion.

**What you will learn in this chapter**

- What CSS is, where it came from and the three ways to add it to a page
- Selectors, and how the cascade, specificity and inheritance decide which rule wins
- Cascade layers, resets and the browser's default styles
- The box model, `box-sizing` and margin collapsing
- Units: `px`, `rem`, `em`, `%`, `vw`, `dvh`, `ch` and when to use each
- Colours: hex, `rgb()`, `hsl()`, `oklch()` and `color-mix()`
- Typography and web fonts, including Urdu text
- `display`, normal flow, positioning, `z-index` and stacking contexts
- Flexbox and Grid in depth, with real layouts
- Responsive design: mobile first, media queries and container queries
- Custom properties, theming and dark mode
- Pseudo-classes and pseudo-elements, including `:has()` and `:focus-visible`
- Transitions, transforms, keyframe animations and `prefers-reduced-motion`
- Modern CSS: nesting, `clamp()`, logical properties and `@supports`
- CSS architecture: BEM, CSS Modules and CSS-in-JS
- Debugging layout in DevTools, and CSS performance

> **Analogy:** In Chapter 11 a web page was **a building** and HTML was its structure. CSS is **the interior design rulebook** handed to the decorators. It contains rules such as "every door is dark brown", "doors in the kitchen are white" and "the front door is red". When two rules disagree about the same door, the rulebook has a fixed priority system to decide which one wins: more specific rules beat general ones, and later rules beat earlier ones. That priority system is the **cascade**, and we will come back to this rulebook throughout the chapter.

## 12.1 What CSS is

**CSS** stands for **Cascading Style Sheets**.

- **Style sheet** means a list of style rules, kept separate from the content.
- **Cascading** means several style sheets (the browser's, the site's, the user's) can apply to the same element, and the rules "cascade" together in a defined order to produce one final result.

> **The problem it solved:** Early HTML had no real way to control appearance. As the web became popular in the mid-1990s, browser makers added presentational tags and attributes such as `font`, `center`, `bgcolor` and tables for layout. Every page mixed content with styling, so changing a site's colour meant editing every page by hand, and pages became huge and unreadable. In 1994 **Håkon Wium Lie**, working with Tim Berners-Lee at CERN, proposed "Cascading HTML Style Sheets". **Bert Bos** joined the work, and the W3C published **CSS Level 1** in 1996 and **CSS Level 2** in 1998. The key idea was separation: HTML describes *what* the content is, and one shared stylesheet describes *how* the whole site looks.

### Levels, not versions

After CSS 2.1, the specification became too large to update as one document. It was split into **modules**: Selectors, Color, Flexbox, Grid, Fonts and dozens more. Each module advances on its own, with its own **level** number (Selectors Level 4, Color Level 4 and so on). This is why you may hear "CSS3", but there is no "CSS4" release. The CSS Working Group publishes yearly snapshots instead, and browsers add features as each module becomes stable.

> **Tip:** Check browser support for any CSS feature on **caniuse.com** or in MDN's compatibility tables. Features marked **Baseline** on MDN work in all current major browsers (Chrome, Edge, Firefox and Safari). "Baseline widely available" means it has been supported everywhere for at least two and a half years.

### The anatomy of a rule

```css
/* This is a CSS comment */
h1 {
  color: #8a5a35;
  font-size: 2rem;
}
```

```text
 selector    declaration block
    │      ┌────────────────────────┐
    h1     {                        
             color:   #8a5a35;      ← a declaration
             │        │       │
          property  value   semicolon ends it
             font-size: 2rem;
           }
```

- The **selector** chooses which elements the rule applies to.
- The **declaration block** in braces contains one or more **declarations**.
- Each declaration is a **property** and a **value**, separated by a colon and ended by a semicolon.

If the browser does not understand a property or a value, it **ignores that one declaration** and continues. This forgiving behaviour lets you write a modern value after an older fallback:

```css
.panel {
  height: 100vh;     /* every browser understands this */
  height: 100dvh;    /* newer browsers use this; older ones ignore it and keep 100vh */
}
```

### Three ways to add CSS

```html
<!-- 1. External stylesheet: one file shared by every page (the normal way) -->
<link rel="stylesheet" href="/styles.css" />

<!-- 2. Internal stylesheet: a style element in the head, for this page only -->
<style>
  .notice { background: #efe3cf; }
</style>

<!-- 3. Inline style: on one element only -->
<p style="color: #c08552; font-weight: 700">Urgent: O- needed</p>
```

| Method | Pros | Cons | When to use |
|---|---|---|---|
| **External file** | Cached by the browser, shared across pages, separate from HTML | One extra request (small with HTTP/2) | Almost always |
| **Internal `style`** | No extra request | Not cached separately, repeated on every page | Critical CSS for the first paint; single-page demos |
| **Inline `style`** | Applies instantly to one element | Cannot use media queries, pseudo-classes or reuse; very high priority in the cascade, so hard to override | Values computed by JavaScript (a progress bar width, a map marker position) |

> **Common mistake:** Using `@import url("other.css");` at the top of a stylesheet to split CSS into files. The browser cannot start downloading the imported file until it has downloaded and read the first one, which creates a slow chain of requests before anything is painted. Use several `link` elements instead, or let your build tool (Next.js, Vite, PostCSS) combine the files at build time, which is what happens when you `import "./globals.css"` in a Next.js layout.

> **In one line:** CSS is a list of rules, each made of a selector and declarations, that the browser combines through the cascade to style every element.

> **From the past:** In 2003 the designer **Dave Shea** launched the **CSS Zen Garden**, a website with one fixed HTML file and an invitation to designers: change only the stylesheet. Hundreds of designers sent in their own CSS files, and the same HTML appeared as completely different sites, from clean magazines to hand-drawn artwork. At the time many people still believed that serious design needed table layouts and images of text. The Zen Garden showed that it did not, and it persuaded a generation of designers to take CSS seriously. The lesson for you: if your HTML describes the content well, you can redesign the whole site without touching it.

## 12.2 Selectors

A selector is a pattern that matches elements in the DOM (Chapter 11). Selectors are also used outside CSS: `document.querySelector()` in JavaScript and Playwright's locators accept the same syntax.

### Basic selectors

| Selector | Matches | Example |
|---|---|---|
| `*` | Every element (the universal selector) | `* { box-sizing: border-box; }` |
| `p` | Every element of that type | `p { line-height: 1.6; }` |
| `.card` | Every element with `class="card"` (among others) | `.card { padding: 1rem; }` |
| `#main` | The element with `id="main"` | `#main { min-height: 100vh; }` |
| `[type="email"]` | Elements with that attribute value | `input[type="email"]` |
| `[disabled]` | Elements that have the attribute at all | `button[disabled]` |
| `[href^="https"]` | Attribute **starts with** the value | External links |
| `[href$=".pdf"]` | Attribute **ends with** the value | Links to PDFs |
| `[class*="icon"]` | Attribute **contains** the value | Any class containing "icon" |
| `[lang\|="ur"]` | Exactly `ur` or starting with `ur-` | Urdu content |
| `a, button` | A **list**: either selector | Shared rules for both |
| `button.primary` | **Compound**: both conditions on the same element | A `button` with class `primary` |

### Combinators: relationships in the tree

Combinators select elements by their position relative to other elements.

```css
nav a        { color: inherit; }        /* descendant: any a inside nav, at any depth */
ul > li      { list-style: none; }      /* child: li that is a DIRECT child of ul */
h2 + p       { margin-top: 0; }         /* next sibling: the p immediately after an h2 */
h2 ~ p       { color: #5c4a3a; }        /* subsequent siblings: every p after an h2 */
```

```html
<section>
  <h2>Requests</h2>
  <p>Matched by h2 + p and by h2 ~ p</p>
  <p>Matched only by h2 ~ p</p>
  <div><p>Not a sibling of h2: matched by neither</p></div>
</section>
```

> **Difference:** **descendant (`A B`) vs child (`A > B`).** The descendant combinator, a space, matches B **anywhere inside** A: children, grandchildren and deeper. The child combinator `>` matches only B elements that are **direct children** of A. `.menu a` styles every link inside a menu, including links in nested sub-menus; `.menu > li` styles only the top-level items.

> **Tip:** Keep selectors short. `.donor-card .title` is clear and cheap to override. `body div.container > section.main ul li a.link` is fragile (it breaks when the HTML changes) and so specific that overriding it later needs an even longer selector.

Pseudo-classes (`:hover`, `:focus-visible`, `:nth-child()`, `:has()`) and pseudo-elements (`::before`, `::placeholder`) are also selectors; section 12.15 covers them in depth.

> **In one line:** Selectors choose elements by type, class, id, attribute and position in the tree, and the simplest selector that does the job is the best one.

## 12.3 The cascade, specificity and inheritance

This section is the most important in the chapter. Almost every "my CSS isn't working" problem is answered here.

### Where styles come from

Every element receives declarations from three **origins**:

| Origin | Who writes it | Example |
|---|---|---|
| **User-agent stylesheet** | The browser | `h1` is bold and large; `a` is blue and underlined; `body` has an 8 px margin |
| **User stylesheet** | The person using the browser | A larger default font size, forced high-contrast colours |
| **Author stylesheet** | You, the developer | Everything in your CSS files |

> **Note:** The browser's default styles explain many surprises: why there is a gap around the page (the `body` margin), why `button` text does not use your font (form controls do not inherit fonts by default), and why lists have bullets and padding. A **reset** or **normalise** stylesheet removes or evens out these defaults. Tailwind's reset is called **Preflight** (Chapter 13).

### The cascade algorithm

When several declarations set the **same property** on the **same element**, the browser picks a winner by checking these steps in order. It stops at the first step that decides.

```text
1. Origin and importance
   (transitions > !important user-agent > !important user >
    !important author > animations > normal author >
    normal user > normal user-agent)
        │  still tied?
        ▼
2. Context (shadow DOM; rarely matters in normal apps)
        │
        ▼
3. Style attribute: inline style="" beats any selector
        │
        ▼
4. Cascade layers (@layer): for normal rules, later layers win
   and unlayered styles beat all layers
        │
        ▼
5. Specificity: the more specific selector wins
        │
        ▼
6. Order of appearance: the rule that comes LAST wins
```

> **Analogy:** Back to the decorators' rulebook. Rule 1 says who wrote the instruction and how firmly ("the building owner insists"). Rule 5 says that "the front door is red" beats "every door is brown", because it describes the door more precisely. Rule 6 says that if two equally precise instructions conflict, the one written later in the book wins.

### Specificity

**Specificity** is a score calculated from the selector, written as three numbers **(A, B, C)**:

| Column | Counts | Examples |
|---|---|---|
| **A** | ID selectors | `#main` |
| **B** | Class selectors, attribute selectors and pseudo-classes | `.card`, `[type="email"]`, `:hover`, `:nth-child(2)` |
| **C** | Type selectors and pseudo-elements | `p`, `li`, `::before` |

The universal selector `*` and combinators (` `, `>`, `+`, `~`) add nothing. Compare scores **column by column from the left**, like comparing version numbers: (1,0,0) beats (0,15,0), because one ID beats any number of classes.

| Selector | Specificity |
|---|---|
| `p` | (0, 0, 1) |
| `ul li` | (0, 0, 2) |
| `.card` | (0, 1, 0) |
| `.card p` | (0, 1, 1) |
| `a:hover` | (0, 1, 1) |
| `.nav .link.active` | (0, 3, 0) |
| `input[type="email"]:focus` | (0, 2, 1) |
| `#main` | (1, 0, 0) |
| `#main .card p` | (1, 1, 1) |

```css
/* Which colour is the paragraph? */
#donors p      { color: brown; }   /* (1, 0, 1) */
.card p        { color: green; }   /* (0, 1, 1) */
p              { color: black; }   /* (0, 0, 1) */
.card p        { color: orange; }  /* (0, 1, 1): same as green, but later */
```

```html
<section id="donors"><div class="card"><p>Ayesha, O+</p></div></section>
```

The answer is **brown**. The ID selector has the highest specificity, so order does not matter. If you removed the first rule, the answer would be **orange**: the two `.card p` rules tie on specificity, so the later one wins.

> **Try it:** Paste that HTML and CSS into a file, open it, and inspect the paragraph in DevTools. The **Styles** pane lists every matching rule from most to least important, with the losing declarations **crossed out**. Hover a selector to see its specificity. This one panel answers "why isn't my style applied?" almost every time.

### `!important`

```css
.hidden { display: none !important; }
```

`!important` moves a declaration into a higher-priority group that beats every normal declaration, whatever its specificity. Between two `!important` declarations, specificity and order decide again.

> **Common mistake:** Fixing every conflict with `!important`. It works once, then someone needs to override **that** rule, and they add another `!important` with a longer selector, and the stylesheet becomes a war that nobody can follow. Fix the cause instead: lower the specificity of the rule that wins wrongly, change the order, or use cascade layers. Reasonable uses of `!important` are small utility classes that must always win (`.sr-only`, `.hidden`) and overriding third-party inline styles you cannot change.

### Controlling specificity: `:is()` and `:where()`

```css
/* :is() takes the specificity of its MOST specific argument */
:is(#hero, .banner) h1 { font-size: 3rem; }      /* (1, 0, 1), because of #hero */

/* :where() always has ZERO specificity, whatever is inside */
:where(.prose) h2 { margin-top: 2em; }           /* (0, 0, 1): easy to override */
```

> **Difference:** **`:is()` vs `:where()`.** Both accept a list of selectors and match if any one matches, which shortens repetitive selectors. `:is()` counts the specificity of its most specific argument. `:where()` contributes **zero** specificity. Library and reset authors use `:where()` so that your own simple class selectors can override their defaults without a fight.

### Cascade layers

**Cascade layers** (`@layer`) let you group your CSS into named layers and decide the priority between groups **before** specificity is even considered.

```css
/* Declare the order once: later layers win */
@layer reset, base, components, utilities;

@layer reset {
  * { margin: 0; }
}

@layer components {
  #signup .button { background: #8a5a35; }   /* high specificity: (1, 1, 0) */
}

@layer utilities {
  .bg-accent { background: #c08552; }        /* low specificity: (0, 1, 0) */
}
```

An element with both `.button` (inside `#signup`) and `.bg-accent` gets `#c08552`, because the `utilities` layer is declared after `components`. Layer order beats specificity. Styles **not in any layer** beat all layered styles (for normal declarations).

> **The problem it solved:** In large projects, CSS from resets, frameworks, component libraries and your own code all competed through specificity, and the only tools to win were longer selectors and `!important`. Cascade layers, supported in all major browsers since 2022, give you a direct way to say "utilities always beat components, whatever their selectors". Tailwind CSS v4 is built on native cascade layers: its CSS is organised into `theme`, `base`, `components` and `utilities` layers (Chapter 13).

> **Real-world example:** Your portfolio uses Tailwind v4. If you write a plain rule such as `h1 { color: red; }` in `globals.css` **outside** any layer, it will beat Tailwind's `text-*` utilities on every `h1`, because unlayered styles win over layered ones. That surprises people who expect the utility class to win. Put your own base styles inside `@layer base { ... }` so the utilities can still override them.

### Inheritance

Some properties pass their value from a parent element to its children automatically. This is **inheritance**.

```css
body {
  font-family: "Archivo", system-ui, sans-serif;  /* inherited by every text element */
  color: #efe3cf;                                 /* inherited */
  border: 1px solid red;                          /* NOT inherited: only on body */
}
```

| Usually inherited | Not inherited |
|---|---|
| `color`, `font-family`, `font-size`, `font-weight`, `line-height`, `letter-spacing`, `text-align`, `visibility`, `cursor`, `direction`, `list-style`, custom properties | `margin`, `padding`, `border`, `background`, `width`, `height`, `display`, `position`, `overflow`, `opacity`, `transform` |

The rule of thumb: **text-related properties inherit; box-related properties do not.** Imagine if `border` inherited: every child inside a bordered box would also get a border.

You can control inheritance with four keywords that work on **any** property:

| Keyword | Meaning |
|---|---|
| `inherit` | Use the parent's value |
| `initial` | Use the property's initial value from the specification (for `display`, that is `inline`) |
| `unset` | `inherit` if the property normally inherits, otherwise `initial` |
| `revert` | Go back to the browser's default for this element (for `display` on a `div`, that is `block`) |

```css
button, input, select, textarea {
  font: inherit;          /* form controls do not inherit fonts by default; make them */
  color: inherit;
}
```

> **Difference:** **cascade vs inheritance.** The **cascade** decides between **competing declarations for the same element**. **Inheritance** only applies when **no declaration at all** sets a property on an element; then the element takes the value from its parent. A declaration with the lowest possible specificity, even `* { color: black; }`, beats an inherited value, because inheritance is only a fallback. This is why `* { color: ... }` can unexpectedly break `color` inheritance everywhere.

### Specified, computed and used values

Each property on each element passes through stages: the **specified** value (what the cascade or inheritance chose, for example `2em`), the **computed** value (relative units resolved where possible, for example `32px`), and the **used** value (the final number after layout, for example a width of `347.5px`). DevTools' **Computed** tab shows the final values and, if you expand a property, which rule set it. When the Styles tab is confusing, the Computed tab tells you the truth.

> **In one line:** When rules conflict, the cascade picks a winner by origin and importance, inline styles, layers, specificity and finally order, while inheritance fills in only the properties that nothing set.

> **Looking ahead:** For most of its history CSS has been global, so teams used naming rules such as BEM or build tools such as CSS Modules to stop styles leaking (section 12.18). The new `@scope` rule lets you say in plain CSS "these rules apply only inside this component, and stop at this inner boundary". Chromium browsers and Safari already support it, and Firefox has been adding it. Expect `@scope` together with cascade layers to replace some of the naming conventions and tooling that large projects use today. What to learn now: the cascade itself, because scope and layers are new steps inside the same algorithm you just read.

## 12.4 The box model

Every element is drawn as a rectangular **box**. Understanding how its size is calculated is the foundation of all layout.

```text
┌───────────────────────────────────────────────┐
│                    margin                     │  space OUTSIDE, transparent
│   ┌───────────────────────────────────────┐   │
│   │                 border                │   │  the visible edge
│   │   ┌───────────────────────────────┐   │   │
│   │   │            padding            │   │   │  space INSIDE, has background
│   │   │   ┌───────────────────────┐   │   │   │
│   │   │   │        content        │   │   │   │  text, images, children
│   │   │   │     width × height    │   │   │   │
│   │   │   └───────────────────────┘   │   │   │
│   │   └───────────────────────────────┘   │   │
│   └───────────────────────────────────────┘   │
└───────────────────────────────────────────────┘
```

| Layer | Purpose | Background shows? |
|---|---|---|
| **Content** | The element's text and children | Yes |
| **Padding** | Breathing room between content and border | Yes |
| **Border** | A line around the padding | Has its own colour |
| **Margin** | Space between this box and its neighbours | No, always transparent |

```css
.card {
  width: 300px;
  padding: 16px;                 /* all four sides */
  padding: 16px 24px;            /* top/bottom, left/right */
  padding: 8px 16px 24px 32px;   /* top, right, bottom, left (clockwise from the top) */
  border: 1px solid #8a5a35;     /* width, style, colour */
  border-radius: 12px;           /* rounded corners */
  margin: 0 auto;                /* no vertical margin; centre horizontally */
}
```

### `box-sizing`: the most useful line of CSS

By default (`box-sizing: content-box`), `width` sets only the **content** width. Padding and border are added **on top**:

```text
content-box (the default)          border-box
width: 300px                       width: 300px
padding: 16px                      padding: 16px
border: 1px                        border: 1px

Real width = 300 + 16+16 + 1+1     Real width = 300
           = 334px                 Content    = 300 - 32 - 2 = 266px
```

With `box-sizing: border-box`, `width` means the **whole box including padding and border**, which is how designers think about sizes. Almost every modern project applies it everywhere:

```css
*,
*::before,
*::after {
  box-sizing: border-box;
}
```

> **Common mistake:** Setting `width: 100%` and `padding: 1rem` on an input, and finding that it sticks out of its container. With `content-box`, the input is 100% **plus** the padding and border. `box-sizing: border-box` fixes it. Tailwind's Preflight and most resets already set `border-box` on everything, which is why you rarely see this bug in Tailwind projects.

### Margin collapsing

Vertical margins between block elements in normal flow **collapse**: instead of adding together, the larger one wins.

```css
h2 { margin-bottom: 24px; }
p  { margin-top: 16px; }
/* The gap between an h2 and the following p is 24px, not 40px */
```

Margins also collapse between a parent and its first or last child when nothing separates them, so a child's `margin-top` can appear **outside** its parent and push the parent down.

```css
.hero      { background: #0b0907; }
.hero h1   { margin-top: 48px; }     /* the gap appears ABOVE .hero, not inside it */

/* Fixes: give the parent padding or a border, or make it a new formatting context */
.hero      { padding-top: 1px; }     /* or: display: flow-root; */
```

Margins do **not** collapse horizontally, inside flex or grid containers, or for floated and absolutely positioned elements.

> **Tip:** Many teams avoid collapsing surprises by using margin in **one direction only** (for example only `margin-bottom`), or by not using margins between siblings at all and using `gap` in Flexbox and Grid instead (sections 12.11 and 12.12).

### Outline vs border, and overflow

```css
button:focus-visible {
  outline: 2px solid #c08552;     /* drawn outside the border; takes NO space */
  outline-offset: 2px;
}

.message-preview {
  max-height: 6lh;                /* about six lines of text (lh = one line-height) */
  overflow: auto;                 /* show scrollbars only when the content is too tall */
}
```

> **Difference:** **`border` vs `outline`.** A **border** is part of the box model: it takes space and changing its width moves surrounding content. An **outline** is drawn outside the border and takes **no** space, so adding it never shifts the layout. That makes outlines ideal for focus rings and for quick debugging (`* { outline: 1px solid red; }`).

| `overflow` value | When content is too big |
|---|---|
| `visible` (default) | It spills out of the box and overlaps other content |
| `hidden` | It is clipped; no scrolling (the user can never reach it) |
| `clip` | Clipped like `hidden`, but does not create a scroll container (so `position: sticky` inside still works) |
| `scroll` | Always shows scrollbars |
| `auto` | Scrollbars only when needed (the usual choice) |

### Logical properties: left-to-right and right-to-left

`margin-left` always means the physical left. For a page that may be in Urdu (right to left, Chapter 11), you usually mean "the **start** of the line", which is the right side in Urdu. **Logical properties** follow the writing direction:

| Physical | Logical | Meaning in English (LTR) | Meaning in Urdu (RTL) |
|---|---|---|---|
| `margin-left` | `margin-inline-start` | left | right |
| `margin-right` | `margin-inline-end` | right | left |
| `margin-top` / `margin-bottom` | `margin-block-start` / `margin-block-end` | top / bottom | top / bottom |
| `padding-left` + `padding-right` | `padding-inline` | both sides | both sides |
| `width` / `height` | `inline-size` / `block-size` | width / height | width / height |
| `left` / `right` | `inset-inline-start` / `inset-inline-end` | left / right | right / left |
| `text-align: left` | `text-align: start` | left | right |

```css
.verdict-icon {
  margin-inline-end: 0.5rem;     /* space after the icon in either language */
}
```

> **Real-world example:** ScamShield AI's web dashboard shows explanations in English or Urdu with `dir="auto"` (Chapter 11). With logical properties, the warning icon sits at the start of each line in both languages, and the coloured bar on the "start" edge of each verdict card moves to the right side for Urdu automatically. With `margin-left` and `border-left`, every rule would need a second `[dir="rtl"]` version.

> **In one line:** Every element is a box of content, padding, border and margin; use `border-box` everywhere, expect vertical margins to collapse, and prefer logical properties for international layouts.

> **From the past:** In the late 1990s **Internet Explorer 5** for Windows calculated box sizes differently from the CSS specification: its `width` included the padding and border. The same stylesheet therefore produced boxes of different sizes in Internet Explorer and in Netscape or Opera, and developers wrote "box model hacks" that exploited parser bugs to send each browser a different width. Microsoft followed the specification in later versions when a page had a proper doctype, and kept the old behaviour in quirks mode. Years later, CSS added `box-sizing` so authors could choose either model, and many developers decided that Internet Explorer's way, `border-box`, was the easier one to think in. The lesson for you: the "wrong" design is sometimes the more useful one, and a standard that lets you choose ends the fight.

## 12.5 Units

CSS lengths come in two families: **absolute** units, which are fixed, and **relative** units, which depend on something else, such as the font size or the screen size.

| Unit | Relative to | Typical use |
|---|---|---|
| `px` | A CSS pixel (not a physical pixel; on a DPR 3 phone, one CSS pixel is 3 × 3 device pixels) | Borders, shadows, small fixed details |
| `rem` | The **root** (`html`) font size, usually 16 px by default | Font sizes, spacing, most layout sizes |
| `em` | The **current element's** font size (for `font-size` itself, the parent's) | Padding that should grow with a button's text, icon sizes next to text |
| `%` | The parent's matching size (width for `width`, and surprisingly, also width for vertical padding and margin) | Fluid widths inside a container |
| `vw` / `vh` | 1% of the viewport's width / height | Full-screen sections, fluid type |
| `dvh` / `svh` / `lvh` | 1% of the **dynamic** / **small** / **large** viewport height on mobile | Full-height mobile layouts |
| `ch` | The width of the "0" character in the current font | Readable line lengths: `max-width: 65ch` |
| `lh` | The current element's line height | Heights measured in lines of text |
| `fr` | A fraction of the free space in a Grid (section 12.12) | Grid columns |
| `cqi` / `cqw` | 1% of a **container's** inline size / width (section 12.13) | Components that scale with their container |

### `rem` vs `em` vs `px`

```css
html { font-size: 100%; }             /* = the user's browser setting, normally 16px */

.button {
  font-size: 1rem;                    /* 16px */
  padding: 0.5em 1em;                 /* 8px 16px, scales with THIS button's font size */
}
.button.large {
  font-size: 1.25rem;                 /* 20px; padding becomes 10px 20px automatically */
}
```

> **Difference:** **`rem` vs `em`.** `rem` always refers to the **root** font size, so `1.5rem` means the same everywhere on the page and is easy to reason about. `em` refers to the font size of the **element itself**, so it **compounds** when nested: a list with `font-size: 0.8em` inside another such list becomes 0.8 × 0.8 = 0.64 of the size. Use `rem` for most sizes and spacing; use `em` deliberately for things that should scale with their own text, such as a button's padding.

> **Key idea:** Use `rem` for font sizes, not `px`. Many users, especially older people and people with low vision, increase their browser's default font size in settings. A `rem`-based design grows with that setting; a design with `font-size: 14px` ignores it. Browser zoom scales both, but the font-size setting only scales relative units.

> **Common mistake:** Setting `html { font-size: 62.5%; }` so that `1rem` equals 10 px "to make the maths easy". It shrinks every piece of text that does not set its own size (including text from third-party widgets) and fights the user's setting. Keep the root at `100%` and think in `rem` directly: 0.875rem = 14 px, 1.125rem = 18 px, 1.5rem = 24 px.

### Viewport units on phones

On mobile browsers, the address bar shows and hides as you scroll, so the visible viewport height changes. `100vh` is the **largest** possible height, which makes a "full-screen" section slightly taller than the visible area when the address bar is showing, and the bottom button is hidden behind the browser's toolbar.

| Unit | Height used |
|---|---|
| `svh` | The **small** viewport: browser toolbars fully shown |
| `lvh` | The **large** viewport: toolbars hidden |
| `dvh` | The **dynamic** viewport: changes as the toolbars move |
| `vh` | Usually the same as `lvh` on mobile |

```css
.hero {
  min-height: 100vh;      /* fallback for older browsers */
  min-height: 100svh;     /* never taller than the visible area */
}
```

> **Tip:** Prefer `svh` for full-screen sections. `dvh` is accurate but changes while the user scrolls, which can make the layout jump. Your portfolio's hero "stage" has a **reserved height** for this kind of reason: a size that does not change while the page loads or scrolls keeps CLS at zero.

### Unitless `line-height`

```css
/* Unitless: each element uses 1.6 × its own font size */
body { font-size: 1rem; line-height: 1.6; }
h1   { font-size: 3rem; }                     /* line-height = 4.8rem: correct */

/* Compare: line-height: 1.6rem (25.6px) would be inherited as a FIXED 25.6px,
   so the 48px heading's lines would overlap */
```

> **Remember:** Write `line-height` **without a unit**. A unitless value is inherited as a ratio and recalculated for every element; a value with a unit is inherited as a fixed length.

> **In one line:** Use `rem` for type and spacing, `em` for things that scale with their own text, `%` and `fr` for fluid layout, `ch` for line length, `svh` for full-height mobile sections, and `px` only for small fixed details.

## 12.6 Colours

### Ways to write a colour

```css
.examples {
  color: brown;                          /* a named colour (there are about 150) */
  color: #c08552;                        /* hex: red c0, green 85, blue 52 (Chapter 1) */
  color: #c0855280;                      /* hex with alpha: 80 = 128/255 ≈ 50% opacity */
  color: #c85;                           /* short hex: #cc8855 */
  color: rgb(192 133 82);                /* red, green, blue 0–255, space-separated */
  color: rgb(192 133 82 / 50%);          /* with alpha after a slash */
  color: hsl(28 47% 54%);                /* hue (degrees), saturation, lightness */
  color: oklch(66.5% 0.099 60.7);        /* lightness, chroma, hue: perceptual */
  color: color-mix(in oklch, #c08552 70%, white);   /* mix two colours */
  color: currentColor;                   /* the element's current text colour */
  color: transparent;
}
```

The modern space-separated syntax `rgb(192 133 82 / 50%)` replaced the older comma syntax `rgba(192, 133, 82, 0.5)`. Both still work.

### HSL and OKLCH

**HSL** describes a colour the way people think about it: a **hue** on a colour wheel (0 = red, 120 = green, 240 = blue), a **saturation** (grey to vivid) and a **lightness** (black to white). It makes it easy to create variations by changing one number.

HSL has a weakness: its "lightness" does not match what eyes see. `hsl(60 100% 50%)` (yellow) and `hsl(240 100% 50%)` (blue) have the same lightness number, but yellow looks far brighter. That makes HSL unreliable for building colour scales with consistent contrast.

**OKLCH** fixes this. It is based on the OKLab colour space (published by Björn Ottosson in 2020), designed so that equal steps in its numbers look like equal steps to the human eye.

| OKLCH part | Range | Meaning |
|---|---|---|
| **L** (lightness) | 0% (black) to 100% (white) | Perceived lightness; the same L looks equally light for every hue |
| **C** (chroma) | 0 (grey) to about 0.37 | How colourful it is |
| **H** (hue) | 0 to 360 degrees | The colour family |

Here is your portfolio's palette in all three notations (converted precisely from the hex values):

| Token | Hex | HSL | OKLCH |
|---|---|---|---|
| `--a1` (warm brown accent) | `#c08552` | `hsl(28 47% 54%)` | `oklch(66.5% 0.099 60.7)` |
| `--a2` (deep brown) | `#8a5a35` | `hsl(26 45% 37%)` | `oklch(51.2% 0.082 57.2)` |
| `--ink` (beige text) | `#efe3cf` | `hsl(37 50% 87%)` | `oklch(92% 0.03 80.7)` |
| `--bg` (near-black) | `#0b0907` | `hsl(30 22% 4%)` | `oklch(14.1% 0.006 70.6)` |

```css
:root {
  /* A brown scale: keep hue and chroma similar, change only lightness */
  --brown-300: oklch(80% 0.07 60);
  --brown-500: oklch(66.5% 0.099 60.7);    /* = #c08552 */
  --brown-700: oklch(51.2% 0.082 57.2);    /* = #8a5a35 */
  --brown-900: oklch(30% 0.05 55);
}
```

> **Difference:** **hex/RGB vs HSL vs OKLCH.** **Hex** and **RGB** describe how much red, green and blue light the screen emits; they are exact and universal but hard to adjust by hand. **HSL** is easier to reason about (hue, saturation, lightness) but its lightness is not perceptually even. **OKLCH** is perceptually even, so you can build palettes and dark themes by changing lightness alone with predictable contrast, and it can describe the more vivid colours of modern wide-gamut (Display P3) screens. Tailwind CSS v4 defines its default palette in OKLCH for these reasons (Chapter 13).

### `color-mix()` and `currentColor`

```css
.badge {
  /* A tinted background from the accent, without defining a new colour */
  background: color-mix(in oklch, var(--a1) 15%, transparent);
  color: var(--a1);
}

.icon-button {
  color: var(--ink);
  border: 1px solid currentColor;   /* the border always matches the text colour */
}
.icon-button:hover { color: var(--a1); }   /* text, border and SVG icon change together */
```

### Contrast

WCAG AA requires a contrast ratio of at least **4.5:1** for normal text and **3:1** for large text and for important non-text elements such as focus rings and input borders (Chapter 11). Calculated with the WCAG formula, the portfolio colours give:

| Foreground on `--bg` `#0b0907` | Ratio | Passes AA for |
|---|---|---|
| `--ink` `#efe3cf` | 15.7 : 1 | All text |
| `--a1` `#c08552` | 6.4 : 1 | All text |
| `--a2` `#8a5a35` | 3.4 : 1 | Large text and UI parts only; **not** body text |

> **Common mistake:** Choosing text colours by eye on a bright, high-quality monitor. The deep brown `--a2` looks readable on a designer's screen, but at 3.4 : 1 it fails AA for normal text, and on a cheap phone outdoors it nearly disappears. Check every text and background pair in DevTools (click the colour swatch in the Styles pane to see the ratio) before you ship.

> **In one line:** Write colours in whatever notation you like, but build palettes in OKLCH for even, predictable lightness, and check every text colour's contrast ratio.

> **Looking ahead:** Most phone and laptop screens sold today can show more colours than the old sRGB range that hex codes describe. CSS can already reach those colours with `oklch()`, `color(display-p3 ...)` and relative colour syntax, and Tailwind CSS v4 defines its default palette in OKLCH. Expect design tools and design systems to move their palettes into OKLCH, and to generate hover, border and dark-mode shades from one base colour with `color-mix()` or relative colours instead of picking each hex code by hand. Contrast rules are also being studied again, and newer methods such as APCA are being discussed as possible successors to the WCAG 2 contrast ratio. What to learn now: how lightness, chroma and hue work in OKLCH, and keep checking contrast with today's WCAG ratio until a new rule is actually adopted.

## 12.7 Typography and web fonts

### The font properties

```css
body {
  font-family: "Archivo", system-ui, -apple-system, "Segoe UI", Roboto, sans-serif;
  font-size: 1rem;
  font-weight: 400;          /* 100 (thin) to 900 (black); 400 normal, 700 bold */
  line-height: 1.6;
  letter-spacing: 0;         /* tracking: space between letters */
  font-style: normal;        /* or italic */
  color: var(--ink);
}

h1 {
  font-family: "Cormorant Garamond", Georgia, serif;
  font-size: 3rem;
  line-height: 1.1;          /* large headings need tighter line height */
  letter-spacing: -0.02em;   /* large text often looks better slightly tighter */
  text-wrap: balance;        /* spread a multi-line heading evenly across its lines */
}

p {
  max-width: 65ch;           /* about 65 characters per line: comfortable to read */
  text-wrap: pretty;         /* avoid a single word alone on the last line (newer) */
}

.eyebrow {
  text-transform: uppercase;
  letter-spacing: 0.12em;
  font-size: 0.75rem;
}
```

`font-family` takes a **font stack**: a list of choices in order. The browser uses the first font that is available and contains the needed characters, and the list always ends with a **generic family** (`sans-serif`, `serif`, `monospace`, `system-ui`, `cursive`) as a guaranteed fallback.

> **Tip:** The `font` shorthand (`font: italic 700 1rem/1.5 "Archivo", sans-serif`) sets many properties at once, including resetting the ones you leave out. It is compact but easy to misuse. Use it mainly for `font: inherit` on form controls.

### Loading web fonts with `@font-face`

```css
@font-face {
  font-family: "Archivo";                         /* the name you will use */
  src: url("/fonts/archivo-variable.woff2") format("woff2");
  font-weight: 100 900;                           /* a variable font: every weight */
  font-style: normal;
  font-display: swap;                             /* show fallback text immediately */
}
```

| `font-display` value | While the font downloads | Best for |
|---|---|---|
| `swap` | Show the fallback font at once, swap when ready | Body text and headings (the usual choice) |
| `block` | Hide the text for up to about 3 s (**FOIT**: flash of invisible text) | Icon fonts, where fallback characters would be nonsense |
| `fallback` | Very short invisible period, then fallback; swap only if the font arrives quickly | Body text where a late swap would be distracting |
| `optional` | Use the font only if it is already available almost instantly | Performance-first sites |

> **Difference:** **FOIT vs FOUT.** **FOIT** (flash of invisible text) is when text is hidden until the font loads: the page looks empty on slow connections. **FOUT** (flash of unstyled text) is when text first appears in a fallback font and then changes: the content is readable immediately, but the swap can shift the layout. `font-display: swap` chooses FOUT. To reduce the layout shift, choose a fallback with similar proportions or adjust it with `size-adjust`, which `next/font` does automatically.

> **Key idea:** Use **WOFF2**, the compressed web font format, and **variable fonts** where possible. A variable font is one file that contains every weight (and sometimes widths and other axes), instead of a separate file for regular, medium, bold and black. Self-host fonts or use `next/font`, which downloads Google Fonts at **build time** and serves them from your own domain: no extra connection to a third-party server, and no privacy issue from sending visitors' IP addresses to Google.

> **Real-world example:** Your portfolio uses `next/font` to self-host six families: Archivo, Cormorant Garamond for the hero name, Pinyon Script for the signature, Instrument Serif, Geist and Geist Mono. Each font can be exposed as a CSS variable (for example `--font-archivo`) on the `html` element, the files are preloaded, and fallback metrics are adjusted so the swap does not move the layout.

### Urdu and other scripts

```css
:lang(ur) {
  font-family: "Noto Nastaliq Urdu", "Jameel Noori Nastaleeq", serif;
  line-height: 2.2;          /* Nastaliq script is tall and slanted; it needs extra room */
  font-size: 1.125em;        /* Urdu often needs to be a little larger to be readable */
}
```

Nastaliq, the usual style of written Urdu, stacks letters diagonally and is much taller than Latin text. A line height that is comfortable for English will make Urdu lines overlap. Many apps use a Naskh-style Urdu font for small UI text, because it is more compact, and Nastaliq for longer reading.

> **In one line:** Build typography from a font stack, `rem` sizes, unitless line heights and a readable line length, and load web fonts as WOFF2 with `font-display: swap`, ideally self-hosted.

> **From the past:** **Google Fonts** launched in 2010 and made it easy to add a web font with one `link` tag pointing at Google's servers. In January 2022 a regional court in **Munich**, Germany, ruled that a website had broken the GDPR by loading Google Fonts this way, because every visitor's browser sent their IP address to Google without consent. The court awarded the visitor damages, and a wave of warning letters to other German and Austrian site owners followed. Many sites in Europe switched to self-hosting their fonts. The lesson for you: every third-party file your page loads also shares something about your users, so self-hosting fonts is a privacy decision as well as a speed decision.

## 12.8 Display and normal flow

**Normal flow** is how the browser lays out elements when you do nothing: **block** boxes stack vertically, each taking the full width, and **inline** boxes flow along lines of text, wrapping like words (Chapter 11). The `display` property changes how a box takes part in layout.

| `display` value | Behaviour |
|---|---|
| `block` | New line, full available width; width, height, margin and padding all work |
| `inline` | Flows within text; width and height are ignored; vertical padding does not push lines apart |
| `inline-block` | Flows within text like a word, but width, height and padding work like a block |
| `none` | Removed from layout entirely, as if it did not exist; hidden from screen readers |
| `flex` | A block-level **flex container** (section 12.11) |
| `inline-flex` | A flex container that flows inline, like a button |
| `grid` | A block-level **grid container** (section 12.12) |
| `flow-root` | A block that creates a new **block formatting context** (contains floats, stops margin collapsing through it) |
| `contents` | The element's own box disappears; its children behave as children of its parent |

> **Note:** Every `display` value has two parts: how the box behaves **outside** (block or inline) and how it lays out its **children** inside (flow, flex or grid). `display: flex` is short for `block flex`, and `inline-flex` for `inline flex`. You may see the two-value syntax in newer code.

### Hiding things: four ways

```css
.a { display: none; }          /* gone: no space, not clickable, not read by screen readers */
.b { visibility: hidden; }     /* invisible but still takes space; not read, not clickable */
.c { opacity: 0; }             /* invisible but takes space, IS clickable and IS read aloud */
.sr-only {                     /* visible only to screen readers (Chapter 11) */
  position: absolute;
  width: 1px;
  height: 1px;
  padding: 0;
  margin: -1px;
  overflow: hidden;
  clip-path: inset(50%);
  white-space: nowrap;
  border: 0;
}
```

> **Difference:** **`display: none` vs `visibility: hidden` vs `opacity: 0`.** `display: none` removes the element from layout and from the accessibility tree; nothing around it knows it exists. `visibility: hidden` keeps its space but hides it from sight and from assistive technology. `opacity: 0` only makes it transparent: it still takes space, can still be clicked and focused, and is still read by screen readers. `opacity` can be animated smoothly, which is why fade effects use it, but remember to also make faded-out elements non-interactive (`visibility: hidden` at the end, or `pointer-events: none` plus `inert`).

> **Common mistake:** Using `display: contents` on a `ul`, `button` or `table` to "remove the wrapper" for a grid layout. In some browsers this has removed the element's role from the accessibility tree, so a list is no longer announced as a list. Use it carefully on semantic elements, and test with a screen reader.

## 12.9 Positioning

The `position` property takes an element out of (or adjusts it within) normal flow. With any value other than `static`, the **inset** properties `top`, `right`, `bottom` and `left` (or the shorthand `inset`) move it.

| `position` | Moves relative to | Takes space in the flow? | Scrolls with the page? |
|---|---|---|---|
| `static` (default) | Not positioned; insets ignored | Yes | Yes |
| `relative` | Its own normal position | Yes, its **original** space is kept | Yes |
| `absolute` | Its **containing block**: the nearest ancestor that is positioned (not `static`) | No, removed from flow | Yes, with that ancestor |
| `fixed` | The viewport | No | No, stays on screen |
| `sticky` | Acts like `relative` until a scroll threshold, then like `fixed` within its parent | Yes | Until its parent scrolls away |

```css
/* A badge in the corner of a card */
.donor-card {
  position: relative;          /* makes the card the containing block for the badge */
}
.donor-card .urgent-badge {
  position: absolute;
  top: 0.75rem;
  right: 0.75rem;              /* or inset-inline-end for RTL support */
}

/* A header that sticks to the top while scrolling */
.site-header {
  position: sticky;
  top: 0;                      /* required: the threshold where it starts sticking */
  z-index: 10;
}

/* A full-screen overlay */
.overlay {
  position: fixed;
  inset: 0;                    /* top: 0; right: 0; bottom: 0; left: 0 */
}
```

```text
.donor-card  (position: relative) ← containing block
┌─────────────────────────────────────┐
│                          ┌────────┐ │ ← .urgent-badge: absolute,
│ Ayesha Khan              │ URGENT │ │   top/right measured from
│ O+, 2.1 km               └────────┘ │   the card's padding edge
│                                     │
└─────────────────────────────────────┘
```

> **Common mistake:** An absolutely positioned badge flies to the corner of the whole page instead of the card. `absolute` positions relative to the nearest **positioned** ancestor; if no ancestor is positioned, it uses the initial containing block (the page). Add `position: relative` to the card.

> **Common mistake:** `position: sticky` "does nothing". The usual causes: you forgot `top` (or another inset); an ancestor has `overflow: hidden` or `overflow: auto`, which makes **that** ancestor the scrolling box the element sticks within; or the parent is only as tall as the sticky element, so there is no room to stick. Check the ancestors in DevTools for `overflow` first. If you only need to clip, `overflow: clip` does not break sticky.

> **Note:** **Floats** (`float: left`) were the main layout tool from the early 2000s until Flexbox and Grid, used with "clearfix" hacks to stop containers collapsing. Today, use floats only for their original purpose: letting text wrap around an image.

> **From the past:** In 2005 the **Web Standards Project**, a group of developers campaigning for browsers to follow the specifications, released the **Acid2** test. It was a single page that used positioning, floats, margins and other tricky CSS, and drew a smiling face only if the browser followed the rules exactly. Most browsers of the time showed a broken face, and Internet Explorer's result was famously far off. Because the test was public and easy to understand, browser makers raced to pass it over the next few years, and it gave developers a simple way to judge standards support. The lesson for you: shared, public tests are what make browsers agree. Today that role is played by the Web Platform Tests and the yearly Interop project, which is why modern CSS behaves the same in every major browser.

## 12.10 z-index and stacking contexts

When positioned elements overlap, the `z-index` property decides which is in front: higher numbers are closer to the viewer. It works on positioned elements (`relative`, `absolute`, `fixed`, `sticky`) and on flex and grid items.

```css
.site-header { position: sticky; top: 0; z-index: 10; }
.dropdown    { position: absolute; z-index: 20; }
.modal       { position: fixed; inset: 0; z-index: 100; }
```

The rule that confuses everyone is the **stacking context**. A stacking context is a group of elements that is layered **as one unit**. A `z-index` only competes with other elements **inside the same stacking context**. The entire group is then placed according to its parent's `z-index`.

```text
html (root stacking context)
├── .site-header   z-index: 10    ← its own stacking context
│   └── .dropdown  z-index: 9999  ← 9999 only counts INSIDE the header
└── main
    └── .map       z-index: 20    ← competes with the header (10), and wins

Result: the map (20) covers the dropdown, because the dropdown is
trapped inside the header's layer (10). 9999 can never escape it.
```

> **Analogy:** Stacking contexts are like folders of transparent sheets. Inside a folder, sheet 9999 is on top of sheet 1. But if the whole folder is placed under another folder, every sheet inside it, even 9999, stays underneath. To bring the dropdown to the front, you must raise the **folder** (the header), or move the dropdown out of it.

Common things that create a new stacking context:

- The root `html` element
- `position: relative` or `absolute` **with** a `z-index` other than `auto`
- `position: fixed` or `sticky` (always)
- A flex or grid **item** with a `z-index` other than `auto`
- `opacity` less than 1
- `transform`, `filter`, `backdrop-filter`, `perspective`, `clip-path` or `mask` with any value other than `none`
- `isolation: isolate`
- `mix-blend-mode` other than `normal`
- `will-change` naming one of the properties above
- `contain: layout` or `contain: paint`

> **Common mistake:** A modal with `z-index: 9999` appears **under** the header. Usually the modal is rendered inside a component that created a stacking context, often by an innocent-looking `transform` or `opacity` for an animation, or a `position: relative; z-index: 1` on a wrapper. Fixes: render modals at the end of `body` (React's `createPortal` exists largely for this reason), use the native `dialog` element with `showModal()`, which renders in the browser's **top layer** above every stacking context (Chapter 11), or remove the property that created the unwanted context.

> **Tip:** Keep z-index values in a small, named scale instead of inventing numbers: for example `--z-header: 10; --z-dropdown: 20; --z-overlay: 100; --z-toast: 200;`. Use `isolation: isolate` on a component to deliberately create a stacking context, so its internal z-indexes cannot leak out and fight the rest of the page.

> **In one line:** `z-index` only competes within a stacking context, so when a high z-index "does not work", find the ancestor that created a stacking context and fix the layering there.

> **Looking ahead:** Tooltips, dropdown menus and popovers have long needed JavaScript libraries to measure the page and place a box next to its button, and they often fought with `overflow` and stacking contexts. **CSS anchor positioning** lets you name an element as an anchor with `anchor-name` and place another element relative to it with `position-anchor` and the `anchor()` function, including flipping to the other side when there is no room. Chromium browsers shipped it first, and other browsers have been adding it. Combined with the `popover` attribute, which puts content in the top layer above every stacking context, expect many positioning libraries to become unnecessary. What to learn now: containing blocks and stacking contexts, because anchor positioning builds on exactly those rules.

## 12.11 Flexbox in depth

> **The problem it solved:** For years, CSS had no real layout system. Developers built page layouts with tables, then floats, then `inline-block`, and each needed hacks. Vertically centring something, making columns equal height, or pushing a footer to the bottom of a short page were famous interview puzzles because they were genuinely hard. The **Flexible Box Layout** module (Flexbox) was drafted from 2009, went through several syntax changes, and became reliable in all major browsers around 2015. It solved **one-dimensional** layout: arranging items in a row or a column, sharing space and aligning them.

### Container and items

Flexbox has two roles. The **flex container** is the element with `display: flex`. Its **direct children** become **flex items**. Grandchildren are not affected.

```html
<nav class="navbar">
  <a class="logo" href="/">BloodBridge</a>
  <ul class="nav-links">
    <li><a href="/requests">Requests</a></li>
    <li><a href="/donors">Donors</a></li>
  </ul>
  <a class="cta" href="/request">Request blood</a>
</nav>
```

```css
.navbar {
  display: flex;               /* children (logo, ul, cta) become flex items */
  align-items: center;         /* centre them vertically */
  gap: 1.5rem;                 /* space between items */
  padding: 1rem 1.5rem;
}
.nav-links {
  display: flex;               /* a second, nested flex container for the links */
  gap: 1rem;
  list-style: none;
  margin: 0;
  padding: 0;
}
.cta {
  margin-inline-start: auto;   /* auto margin eats all free space: pushes cta to the end */
}
```

### The two axes

```text
flex-direction: row (the default)

 main axis ───────────────────────────────────────────►
 ┌──────────────────────────────────────────────────┐  │
 │ ┌──────┐  ┌──────┐  ┌──────┐                     │  │ cross
 │ │item 1│  │item 2│  │item 3│                     │  │ axis
 │ └──────┘  └──────┘  └──────┘                     │  │
 └──────────────────────────────────────────────────┘  ▼
   justify-content: positions items along the MAIN axis
   align-items:     positions items along the CROSS axis

flex-direction: column  →  the axes swap: main is vertical,
                           cross is horizontal
```

> **Key idea:** `justify-content` always works along the **main** axis and `align-items` along the **cross** axis. When you change `flex-direction` to `column`, the axes swap, so `justify-content: center` now centres **vertically**. Ask "which way is the main axis?" before choosing the property.

### Container properties

| Property | Values | Effect |
|---|---|---|
| `flex-direction` | `row` (default), `row-reverse`, `column`, `column-reverse` | Direction of the main axis |
| `flex-wrap` | `nowrap` (default), `wrap`, `wrap-reverse` | Whether items may wrap onto new lines |
| `justify-content` | `flex-start`, `center`, `flex-end`, `space-between`, `space-around`, `space-evenly` | Distribute items along the main axis |
| `align-items` | `stretch` (default), `flex-start`, `center`, `flex-end`, `baseline` | Align items on the cross axis within their line |
| `align-content` | Like `justify-content` | Distribute **lines** on the cross axis (only with wrapping) |
| `gap`, `row-gap`, `column-gap` | Lengths | Space between items (never at the outer edges) |

```text
justify-content values (row direction, three items):

flex-start     [1][2][3]·············
center         ······[1][2][3]·······
flex-end       ·············[1][2][3]
space-between  [1]·······[2]·······[3]
space-around   ··[1]····[2]····[3]··
space-evenly   ···[1]···[2]···[3]···
```

### Item properties: `flex-grow`, `flex-shrink`, `flex-basis`

Each item has three numbers that decide its size:

| Property | Meaning | Default |
|---|---|---|
| `flex-basis` | The starting size before free space is shared (`auto` = use `width` or content size) | `auto` |
| `flex-grow` | How much of the **extra** space the item takes, relative to the others | `0` (do not grow) |
| `flex-shrink` | How much the item gives up when there is **not enough** space | `1` (may shrink) |

The `flex` shorthand sets all three:

| Shorthand | Expands to | Meaning |
|---|---|---|
| `flex: initial` | `0 1 auto` | The default: content size, can shrink, does not grow |
| `flex: 1` | `1 1 0%` | Ignore content size; share all space equally |
| `flex: auto` | `1 1 auto` | Start from content size, then share extra space |
| `flex: none` | `0 0 auto` | Fixed at content size; never grows or shrinks |
| `flex: 2` | `2 1 0%` | Take twice the share of `flex: 1` items |

```css
/* A search bar: the input takes all remaining space, the button keeps its size */
.search {
  display: flex;
  gap: 0.5rem;
}
.search input  { flex: 1; }       /* grow to fill */
.search button { flex: none; }    /* never squash the button */
```

> **Difference:** **`flex: 1` vs `flex: auto`.** Both let items grow. `flex: 1` sets the basis to **0**, so all space is shared by the grow ratios and items become **equal widths** whatever their content. `flex: auto` starts from each item's **content size** and shares only the leftover space, so an item with longer text stays wider. Use `flex: 1` for equal columns and `flex: auto` for items that should respect their content.

### Individual item alignment and order

```css
.card-row { display: flex; align-items: flex-start; }
.card-row .featured { align-self: stretch; }  /* override align-items for one item */
.card-row .ad       { order: 99; }             /* move visually to the end */
```

> **Warning:** `order` and `flex-direction: row-reverse` change only the **visual** order. Keyboard focus and screen readers still follow the HTML order (Chapter 11), so a user tabbing through sees focus jump around. Change the HTML order when the logical order changes; use `order` only for decorative rearrangements.

### Patterns you will use every week

```css
/* 1. Centre anything, horizontally and vertically */
.center {
  display: flex;
  justify-content: center;
  align-items: center;
  min-height: 100svh;
}

/* 2. Sticky footer: footer at the bottom even on short pages */
body {
  display: flex;
  flex-direction: column;
  min-height: 100svh;
}
main { flex: 1; }                       /* main takes all spare height */

/* 3. Equal-height cards in a row, with buttons aligned at the bottom */
.cards { display: flex; gap: 1rem; }
.card  { flex: 1; display: flex; flex-direction: column; }
.card .actions { margin-top: auto; }    /* pushed to the bottom of each card */

/* 4. Wrapping tags (blood groups, filters) */
.tags { display: flex; flex-wrap: wrap; gap: 0.5rem; }
```

### The `min-width: 0` trap

```css
.donor-row { display: flex; gap: 1rem; }
.donor-row .name {
  flex: 1;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;       /* "Muhammad Abdullah Khan Niaz..." */
  min-width: 0;                  /* REQUIRED, or the ellipsis never appears */
}
```

> **Common mistake:** A flex item with long text (a long name, a URL, a code block) **overflows** its container and breaks the layout, even though it has `flex: 1` and `overflow: hidden`. Flex items have a default `min-width: auto`, which means "never smaller than my content". Long unbreakable content therefore refuses to shrink. Add `min-width: 0` to the item (or `min-height: 0` in a column layout). This is one of the most searched CSS problems, and the same rule applies to grid items.

> **In one line:** Flexbox lays out items in one direction, sharing space with `flex` and aligning with `justify-content` (main axis) and `align-items` (cross axis), with `gap` for spacing.

## 12.12 Grid in depth

> **The problem it solved:** Flexbox handles one direction at a time. Real page layouts are **two-dimensional**: a header across the top, a sidebar on the left, content in the middle, cards lined up in both rows and columns. Building these with Flexbox needs extra wrapper elements and still cannot line items up across rows. **CSS Grid Layout**, developed with major early work by Microsoft and championed by people such as Rachel Andrew and Jen Simmons, shipped in all major browsers during 2017. For the first time, CSS had a real layout system designed for whole pages.

### Defining a grid

```css
.dashboard {
  display: grid;
  grid-template-columns: 240px 1fr;     /* a fixed sidebar and a flexible content column */
  grid-template-rows: auto 1fr auto;    /* header, content, footer */
  gap: 1.5rem;                          /* space between rows and columns */
  min-height: 100svh;
}
```

```text
          240px            1fr (all remaining width)
       ┌──────────┬─────────────────────────────────┐
 auto  │  cell    │  cell                           │ ← row 1
       ├──────────┼─────────────────────────────────┤
 1fr   │  cell    │  cell                           │ ← row 2
       ├──────────┼─────────────────────────────────┤
 auto  │  cell    │  cell                           │ ← row 3
       └──────────┴─────────────────────────────────┘
       ↑          ↑                                 ↑
     line 1     line 2                            line 3   (column lines)
```

Vocabulary: **grid lines** are the dividing lines, numbered from 1 (and from −1 at the far end). A **track** is a row or a column. A **cell** is one intersection. An **area** is a rectangle of cells.

### `fr`, `repeat()` and `minmax()`

```css
.a { grid-template-columns: 1fr 1fr 1fr; }          /* three equal columns */
.b { grid-template-columns: repeat(3, 1fr); }       /* the same, shorter */
.c { grid-template-columns: 2fr 1fr; }              /* two thirds and one third */
.d { grid-template-columns: 200px repeat(2, 1fr); } /* fixed first column */
.e { grid-template-columns: minmax(200px, 300px) 1fr; } /* between 200 and 300px */
```

The `fr` unit means "one **fraction** of the free space left after fixed tracks and gaps are taken". `minmax(min, max)` lets a track grow and shrink between two limits.

### The responsive card grid with no media queries

```css
.donor-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(min(16rem, 100%), 1fr));
  gap: 1rem;
}
```

Read it from the inside out: "make each column at least `16rem` wide (or the full width, if the container is narrower than 16rem), and at most `1fr`; fit **as many columns as possible**". On a phone you get one column, on a tablet two or three, on a monitor four or five, and every column stretches to fill the row. The `min(16rem, 100%)` stops a single column from overflowing on very narrow screens.

> **Difference:** **`auto-fill` vs `auto-fit`.** Both create as many columns as fit. The difference appears when there are **fewer items** than columns. `auto-fill` keeps the empty columns, so three cards on a wide screen stay card-sized with empty space beside them. `auto-fit` **collapses** the empty columns to zero, so the three cards stretch to fill the whole row. Use `auto-fill` for consistent card sizes and `auto-fit` when items should always fill the width.

### Placing items

```css
/* By line numbers */
.header  { grid-column: 1 / -1; }        /* from the first line to the last: full width */
.feature { grid-column: span 2; }        /* take two columns, wherever it lands */
.map     { grid-column: 2 / 4; grid-row: 1 / 3; }

/* By named areas: the most readable way to build a page layout */
.layout {
  display: grid;
  grid-template-columns: 240px 1fr;
  grid-template-rows: auto 1fr auto;
  grid-template-areas:
    "header  header"
    "sidebar main"
    "footer  footer";
}
.layout > header { grid-area: header; }
.layout > nav    { grid-area: sidebar; }
.layout > main   { grid-area: main; }
.layout > footer { grid-area: footer; }

/* On phones: one column, sidebar below the content */
@media (width < 48rem) {
  .layout {
    grid-template-columns: 1fr;
    grid-template-areas:
      "header"
      "main"
      "sidebar"
      "footer";
  }
}
```

Each string in `grid-template-areas` is one row, and each word is one cell. Repeating a name makes the area span those cells; a `.` marks an empty cell. Areas must be rectangles.

### The implicit grid

If you place more items than the cells you defined, Grid creates new rows (or columns) automatically: the **implicit grid**. Control their size with `grid-auto-rows` and the direction with `grid-auto-flow`.

```css
.gallery {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  grid-auto-rows: 10rem;           /* every automatic row is 10rem tall */
  grid-auto-flow: dense;           /* fill gaps left by large items with smaller later ones */
}
.gallery .wide { grid-column: span 2; }
```

> **Warning:** `grid-auto-flow: dense` can place items in a **different visual order** from the HTML, which again confuses keyboard and screen-reader users. Use it for galleries of independent images, not for content that is read in sequence.

### Alignment in Grid

| Property | Aligns | Applies to |
|---|---|---|
| `justify-items` | Each item inside its cell, along the row (inline) axis | Container |
| `align-items` | Each item inside its cell, along the column (block) axis | Container |
| `place-items` | Shorthand: `align-items` then `justify-items` | Container |
| `justify-content` / `align-content` | The whole grid inside the container, when tracks are smaller than the container | Container |
| `justify-self` / `align-self` / `place-self` | One item inside its cell | Item |

```css
.icon-tile {
  display: grid;
  place-items: center;    /* the shortest way to centre one child in both directions */
}
```

### Subgrid

A grid item can itself be a grid. With `subgrid`, a nested grid **uses its parent's tracks** instead of defining its own, so content inside separate cards lines up across the row.

```css
.pharmacy-list {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(16rem, 1fr));
  gap: 1rem;
}
.pharmacy-card {
  display: grid;
  grid-row: span 3;                 /* each card occupies three rows of the parent */
  grid-template-rows: subgrid;      /* image, title and price rows align across cards */
}
```

Subgrid has been supported in all major browsers since 2023.

> **Difference:** **Flexbox vs Grid.** **Flexbox** is **one-dimensional** and **content-first**: items decide their own sizes and the container distributes the leftover space along one line, which may wrap. Use it for components: navbars, toolbars, button groups, a row of tags, a card's internal layout. **Grid** is **two-dimensional** and **layout-first**: the container defines rows and columns and items are placed into them, lining up in both directions. Use it for page layouts, dashboards, card grids and forms with aligned labels. Most real pages use both: Grid for the overall structure and Flexbox inside each component.

> **Real-world example:** The NOX monitoring dashboard shows a live map, a device list, an alerts panel and summary tiles. The page skeleton is a Grid with named areas (`"map map alerts" "tiles tiles list"`), which becomes a single column on tablets by changing only `grid-template-areas` in a media query. Inside each alert row, Flexbox lines up the status dot, device name, time and a "Lock device" button, with the name taking the free space (`flex: 1; min-width: 0`) so long device names are cut with an ellipsis.

> **In one line:** Grid defines rows and columns on the container and places items into them; `repeat(auto-fill, minmax(...))` gives responsive card grids without media queries, and named areas make page layouts readable.

## 12.13 Responsive design

**Responsive design** means one page that adapts to every screen: a 360-pixel phone, a tablet, a laptop and a wide monitor.

> **The problem it solved:** When smartphones became popular after 2007, many companies built a separate mobile site (`m.example.com`) with less content and its own bugs. In 2010, **Ethan Marcotte** described **responsive web design**: one site built from three ingredients, **fluid grids**, **flexible images** and **media queries**, that rearranges itself for each screen. It became the standard approach, and today Google indexes the mobile version of a page first.

### Mobile first

**Mobile first** means writing the base styles for small screens and adding complexity for larger ones with `min-width` media queries.

```css
/* Base: phones (no media query) */
.donor-grid { display: grid; gap: 1rem; }

/* Tablets and up */
@media (min-width: 48rem) {               /* 768px at the default font size */
  .donor-grid { grid-template-columns: repeat(2, 1fr); }
}

/* Laptops and up */
@media (min-width: 64rem) {               /* 1024px */
  .donor-grid { grid-template-columns: repeat(3, 1fr); }
}
```

> **Difference:** **mobile first (`min-width`) vs desktop first (`max-width`).** Desktop-first CSS writes the full desktop layout and then **undoes** parts of it for small screens, which tends to produce more overrides. Mobile-first CSS starts with the simplest layout, usually a single column, and **adds** columns and extras as space grows. Mobile first usually means less CSS and lighter pages on the slowest devices. Tailwind's responsive prefixes (`md:`, `lg:`) are mobile first: `md:grid-cols-2` means "from the `md` width upwards" (Chapter 13).

### Media queries

```css
/* Range syntax (newer and easier to read) */
@media (width >= 48rem) { /* ... */ }
@media (40rem <= width < 64rem) { /* only between these widths */ }

/* User preferences */
@media (prefers-color-scheme: dark)    { /* the OS is in dark mode */ }
@media (prefers-reduced-motion: reduce) { /* the user asked for less animation */ }
@media (prefers-contrast: more)        { /* the user asked for more contrast */ }

/* Input type: does the main pointer hover, and is it precise? */
@media (hover: hover) and (pointer: fine) {
  .card:hover { transform: translateY(-2px); }   /* hover effects only for mouse users */
}

/* Printing */
@media print {
  nav, .no-print { display: none; }
}
```

> **Tip:** Use `em` or `rem` units in media queries, not `px`. If a user increases their default font size, `em`-based breakpoints switch to the narrower layout earlier, which keeps large text from being squeezed into narrow columns. Choose breakpoints where **your content** starts to look wrong, not at the widths of particular devices.

> **Real-world example:** Your portfolio has a printable `/cv` page. A good `@media print` block for it hides the navigation, the particle canvas and the contact buttons, switches to black text on white, removes background colours and shadows, and adds `break-inside: avoid` to each experience entry so a job is never split across two printed pages.

### Fluid typography with `clamp()`

```css
h1 {
  /* clamp(minimum, preferred, maximum) */
  font-size: clamp(2rem, 1rem + 4vw, 4.5rem);
}
```

The heading is never smaller than `2rem` or larger than `4.5rem`, and in between it grows smoothly with the viewport. Including a `rem` part in the preferred value (`1rem + 4vw`, not just `4vw`) keeps the text responding to the user's font-size setting and zoom.

> **Common mistake:** Using pure viewport units for text, such as `font-size: 5vw`. On a phone, the text becomes tiny; on a wide monitor, enormous; and because it ignores the root font size, browser zoom and the user's font setting may barely change it, which fails WCAG's "resize text" requirement. Always combine with `rem` inside `clamp()`.

### Container queries

Media queries ask about the **viewport**. But a component often needs to know how much space **it** has: the same donor card might sit in a wide main column or a narrow sidebar on the same screen. **Container queries**, supported in all major browsers since early 2023, answer exactly that.

```css
/* 1. Mark an element as a container that can be queried by its inline size (width) */
.card-slot {
  container-type: inline-size;
  container-name: card;          /* optional: lets you target a specific container */
}

/* 2. Base layout of the card: stacked */
.donor-card { display: grid; gap: 0.75rem; }

/* 3. When the CONTAINER is at least 28rem wide, put the photo beside the text */
@container card (min-width: 28rem) {
  .donor-card {
    grid-template-columns: 6rem 1fr;
    align-items: center;
  }
}

/* Container query units: 1cqi = 1% of the container's inline size */
.donor-card h3 { font-size: clamp(1rem, 4cqi, 1.5rem); }
```

> **Difference:** **media queries vs container queries.** A **media query** responds to the **viewport** (or device features and user preferences), so it suits page-level layout: how many columns the page has. A **container query** responds to the size of a **parent container**, so it suits reusable components that must adapt wherever they are placed. A component with container queries works correctly in a sidebar, a modal and a full-width section without the page needing to know about it.

> **In one line:** Build mobile first with `min-width` media queries for page layout, container queries for components, `clamp()` with `rem` for fluid type, and preference queries for dark mode and reduced motion.

## 12.14 Custom properties and theming

**Custom properties**, often called **CSS variables**, are properties whose names start with two dashes. You set them like any property and read them with `var()`.

```css
:root {                          /* :root = the html element, so these are global */
  --bg: #0b0907;
  --ink: #efe3cf;
  --a1: #c08552;
  --a2: #8a5a35;
  --radius: 0.75rem;
  --space: 1rem;
}

.card {
  background: color-mix(in oklch, var(--bg) 85%, var(--ink));
  color: var(--ink);
  border-radius: var(--radius);
  padding: calc(var(--space) * 1.5);       /* do maths with variables */
  border: 1px solid var(--card-border, var(--a2));  /* fallback if --card-border is unset */
}
```

> **The problem it solved:** Before custom properties (supported in all major browsers by 2017), a brand colour was copied into dozens of rules. Changing it meant search-and-replace, and creating a dark theme meant duplicating every rule. Preprocessors such as **Sass** (2006) added variables like `$brand`, but they are replaced with fixed values at **build time**, so they cannot change while the page is running. CSS custom properties live in the browser, follow the cascade and inheritance, and can be changed at **runtime** by a media query, a class or JavaScript.

### Scope and inheritance

Custom properties **inherit**, so a value set on an element applies to all its descendants, and can be overridden for one part of the page:

```css
:root          { --accent: var(--a1); }
.danger-zone   { --accent: oklch(60% 0.18 25); }   /* red inside this section only */

.button { background: var(--accent); }             /* one rule, two looks */
```

```html
<button class="button">Request blood</button>              <!-- brown -->
<section class="danger-zone">
  <button class="button">Delete my account</button>         <!-- red -->
</section>
```

### Changing variables from JavaScript

```javascript
// Read and write custom properties at runtime
const root = document.documentElement;
root.style.setProperty("--a1", "#d4945e");                          // change the accent
const accent = getComputedStyle(root).getPropertyValue("--a1");     // " #d4945e"

// Pass a value from JavaScript into CSS, e.g. the cursor position for a spotlight
window.addEventListener("pointermove", (e) => {
  root.style.setProperty("--x", `${e.clientX}px`);
  root.style.setProperty("--y", `${e.clientY}px`);
});
```

```css
.spotlight {
  background: radial-gradient(
    600px circle at var(--x, 50%) var(--y, 50%),
    color-mix(in oklch, var(--a1) 15%, transparent),
    transparent 60%
  );
}
```

> **Real-world example:** Your portfolio's "cursor spotlight" is this pattern: JavaScript writes only two numbers (the pointer position) into custom properties, and CSS does all the drawing with a gradient. JavaScript never touches colours or sizes, so the effect follows the theme automatically.

### Dark mode

There are two common approaches, and production apps usually combine them: follow the operating system by default, and let the user override it.

```css
/* 1. Light theme by default */
:root {
  color-scheme: light dark;   /* tells the browser both are supported: native form
                                 controls and scrollbars follow the active scheme */
  --bg: #fbf7f0;
  --ink: #241a12;
  --accent: #8a5a35;
}

/* 2. Follow the OS setting */
@media (prefers-color-scheme: dark) {
  :root {
    --bg: #0b0907;
    --ink: #efe3cf;
    --accent: #c08552;
  }
}

/* 3. An explicit user choice, saved by JavaScript, wins over the OS */
:root[data-theme="light"] { color-scheme: light; --bg: #fbf7f0; --ink: #241a12; }
:root[data-theme="dark"]  { color-scheme: dark;  --bg: #0b0907; --ink: #efe3cf; }

body {
  background: var(--bg);
  color: var(--ink);
}
```

```javascript
// theme.js: save and apply the user's choice
const saved = localStorage.getItem("theme");           // "light", "dark" or null
if (saved) document.documentElement.dataset.theme = saved;

function setTheme(theme) {
  document.documentElement.dataset.theme = theme;      // sets data-theme on html
  localStorage.setItem("theme", theme);
}
```

> **Common mistake:** Applying the saved theme in a script that runs **after** the page has painted, so users with dark mode see a white flash on every page load. The theme must be applied **before the first paint**: a tiny inline script at the top of the `head` (not `defer`), or a server-rendered attribute based on a cookie. In Next.js, libraries such as `next-themes` inject that inline script for you; you will then also need `suppressHydrationWarning` on the `html` element, because the attribute changes before React hydrates.

> **Tip:** The newer `light-dark()` function picks between two values based on the active `color-scheme`: `color: light-dark(#241a12, #efe3cf);`. It is supported in current major browsers and removes a lot of duplication for simple themes.

> **Note:** The portfolio uses **one** theme only, set in the `:root` block of `src/app/globals.css`. Because every component reads colours through variables, adding a light theme later would mean defining one new block of variables, without touching any component.

> **In one line:** Custom properties are runtime, inheritable variables; put design tokens on `:root`, override them for themes or sections, and change them from JavaScript when needed.

## 12.15 Pseudo-classes and pseudo-elements

> **Difference:** **pseudo-class vs pseudo-element.** A **pseudo-class** (one colon, `:hover`) selects an existing element when it is in a particular **state** or **position**: hovered, focused, checked, the first child. A **pseudo-element** (two colons, `::before`) styles a **part** of an element, or creates a box that does not exist in the HTML: the first line, the placeholder text, generated content before or after. Old CSS used one colon for both (`:before`), and browsers still accept it for the original four pseudo-elements.

### State pseudo-classes

| Pseudo-class | Matches |
|---|---|
| `:hover` | The pointer is over the element |
| `:active` | The element is being pressed |
| `:focus` | The element has focus (by mouse, keyboard or script) |
| `:focus-visible` | The element has focus **and** the browser thinks a focus ring should be shown (usually keyboard focus) |
| `:focus-within` | The element **or any descendant** has focus |
| `:visited` | A link the user has visited (only colours can be changed, for privacy) |
| `:checked` | A checked checkbox or radio, or a selected option |
| `:disabled` / `:enabled` | Form controls that are disabled / enabled |
| `:required` / `:optional` | Form controls with and without `required` |
| `:valid` / `:invalid` | Controls that pass / fail validation (Chapter 11) |
| `:user-invalid` | Invalid **after the user has interacted** with the control |
| `:placeholder-shown` | An input currently showing its placeholder (it is empty) |
| `:target` | The element whose `id` matches the URL fragment (`#faq`) |
| `:open` | An open `details`, `dialog` or `select` (newer) |

```css
a:hover { color: var(--a1); }

/* Focus rings for keyboard users, not after mouse clicks */
:focus-visible {
  outline: 2px solid var(--a1);
  outline-offset: 2px;
}

/* Highlight the whole form row when its input is focused */
.field:focus-within { background: color-mix(in oklch, var(--a1) 8%, transparent); }

/* Show errors only after the user has typed something wrong */
input:user-invalid { border-color: oklch(60% 0.18 25); }
```

> **Difference:** **`:focus` vs `:focus-visible`.** `:focus` matches every time an element receives focus, including when you click a button with the mouse, so a focus ring styled with `:focus` appears after every click, which is why designers asked developers to remove outlines. `:focus-visible` matches only when the browser's heuristics say a visible indicator helps, mainly keyboard navigation (and always for text inputs). Style focus rings with `:focus-visible`, and never remove focus indication completely.

### Structural pseudo-classes

```css
li:first-child          { border-top: 0; }
li:last-child           { border-bottom: 0; }
tr:nth-child(even)      { background: rgb(255 255 255 / 3%); }   /* zebra stripes */
li:nth-child(3n + 1)    { /* 1st, 4th, 7th ... */ }
li:nth-child(-n + 3)    { font-weight: 700; }                    /* the first three */
p:only-child            { margin: 0; }
.card:not(.featured)    { opacity: 0.9; }
.list > * + *           { margin-top: 1rem; }    /* "lobotomised owl": space between items */
```

### `:has()`: the parent selector

For twenty years, CSS could not select an element based on what it **contains**. `:has()`, supported in all major browsers since late 2023, finally allows it.

```css
/* A card that contains an image gets a different layout */
.card:has(img) { grid-template-rows: 12rem auto; }

/* A form row whose input is invalid shows its label in red */
.field:has(input:user-invalid) label { color: oklch(60% 0.18 25); }

/* Stop the page scrolling while a modal dialog is open */
body:has(dialog[open]) { overflow: hidden; }

/* Style a donor card when its "available" checkbox is ticked */
.donor-card:has(input[name="available"]:checked) { border-color: var(--a1); }

/* An h2 immediately followed by a p (select the h2, not the p) */
h2:has(+ p) { margin-bottom: 0.25rem; }
```

> **Real-world example:** In the "Create request" form of BloodBridge's web admin panel, the urgency radio group uses `:has()` to style the whole option tile when its radio is checked: `.urgency-option:has(input:checked) { border-color: var(--accent); background: ... }`. This used to require JavaScript to toggle a class on the parent. Now the CSS reads the state of the native, accessible radio input directly.

### Pseudo-elements

```css
/* ::before and ::after create a child box at the start / end of the element's content */
.required-label::after {
  content: " *";                      /* REQUIRED: without content, nothing is created */
  color: oklch(60% 0.18 25);
}

.badge::before {
  content: "";                        /* an empty string for a purely decorative shape */
  display: inline-block;
  width: 0.5rem;
  height: 0.5rem;
  border-radius: 50%;
  background: currentColor;
  margin-inline-end: 0.375rem;
}

input::placeholder  { color: color-mix(in oklch, var(--ink) 50%, transparent); }
::selection         { background: var(--a1); color: var(--bg); }  /* highlighted text */
li::marker          { color: var(--a1); }                         /* list bullets */
p::first-line       { font-weight: 600; }
dialog::backdrop    { background: rgb(0 0 0 / 60%); backdrop-filter: blur(4px); }
```

> **Common mistake:** Putting meaningful text in `content`, such as `content: "New!"` or a price. Generated content cannot be selected or copied, is not translated reliably, and may or may not be read by screen readers. Use pseudo-elements for decoration (dots, quotes, arrows, the required-field star next to a field that also has `required`), and keep real information in the HTML.

> **In one line:** Pseudo-classes select elements by state or position, including parents with `:has()`; pseudo-elements style parts of elements or add decorative boxes with `content`.

## 12.16 Transitions, transforms and animations

### Transitions

A **transition** animates a property **from its old value to its new value** whenever it changes, for example on hover.

```css
.button {
  background: var(--a2);
  transform: translateY(0);
  transition:
    background-color 150ms ease,
    transform 150ms ease;           /* list exactly the properties that should animate */
}
.button:hover {
  background: var(--a1);
  transform: translateY(-2px);
}
```

| Part | Meaning | Example |
|---|---|---|
| `transition-property` | Which properties to animate | `transform, opacity` |
| `transition-duration` | How long | `200ms`, `0.3s` |
| `transition-timing-function` | The speed curve | `ease`, `linear`, `ease-in`, `ease-out`, `ease-in-out`, `cubic-bezier(0.2, 0.8, 0.2, 1)`, `steps(4)` |
| `transition-delay` | Wait before starting | `100ms` |

> **Tip:** Use `ease-out` (fast start, gentle end) for things **entering** the screen and responding to the user, and `ease-in` for things **leaving**. Keep UI transitions short, roughly 150 to 300 ms. Longer animations make an interface feel slow.

> **Common mistake:** Writing `transition: all 0.3s`. It animates **every** property that changes, including ones you did not intend (layout properties such as `width` or `padding`, which are expensive), and it makes theme switches fade slowly across the whole page. Name the properties you want.

### Transforms

**Transforms** move, scale, rotate or skew an element **visually**, without changing the layout around it.

```css
.a { transform: translateX(1rem); }                 /* move right */
.b { transform: translate(-50%, -50%); }             /* move by half its own size */
.c { transform: scale(1.05); }                       /* 5% bigger */
.d { transform: rotate(45deg); }
.e { transform: translateY(-4px) scale(1.02); }      /* combine: applied right to left */

/* Individual transform properties (newer): easier to animate separately */
.f { translate: 0 -4px; scale: 1.02; rotate: 3deg; }

.g { transform-origin: top left; }                   /* the point it scales/rotates around */
```

### Keyframe animations

An **animation** runs through a sequence of steps defined with `@keyframes`, independently of state changes. It can loop, run on page load, and have many steps.

```css
@keyframes pulse {
  0%, 100% { transform: scale(1);    opacity: 1; }
  50%      { transform: scale(1.15); opacity: 0.7; }
}

.live-dot {
  width: 0.625rem;
  height: 0.625rem;
  border-radius: 50%;
  background: oklch(65% 0.2 145);                 /* green: device online */
  animation: pulse 1.6s ease-in-out infinite;
}

@keyframes fade-up {
  from { opacity: 0; translate: 0 1rem; }
  to   { opacity: 1; translate: 0 0; }
}

.reveal {
  animation: fade-up 400ms ease-out both;         /* both: keep the first and last frame */
  animation-delay: calc(var(--i, 0) * 60ms);      /* stagger items with --i: 0, 1, 2 ... */
}
```

| Property | Meaning |
|---|---|
| `animation-name` | Which `@keyframes` to run |
| `animation-duration` | Length of one cycle |
| `animation-timing-function` | Speed curve |
| `animation-delay` | Wait before starting (can be negative to start part-way) |
| `animation-iteration-count` | `1`, `3`, `infinite` |
| `animation-direction` | `normal`, `reverse`, `alternate` |
| `animation-fill-mode` | `none`, `forwards` (keep the last frame), `backwards` (apply the first frame during the delay), `both` |
| `animation-play-state` | `running` or `paused` |

> **Difference:** **transition vs animation.** A **transition** needs a **trigger**: it animates between two values when a property changes (hover, a class added by JavaScript). An **animation** runs on its own, as soon as it is applied, through any number of keyframes, and can repeat forever. Use transitions for interactive feedback and animations for loading spinners, pulsing indicators and entrance effects.

> **Real-world example:** NOX shows a pulsing green dot next to every device that is currently sending live GPS updates over Socket.IO. When a device misses its heartbeat, the app swaps the class to `offline`, which stops the animation and transitions the colour to grey over 300 ms. Both effects animate only `transform`, `opacity` and colour, so a list of hundreds of devices stays smooth.

### Which properties are cheap to animate

Recall the rendering steps from Chapter 11: **layout → paint → composite**.

| Changing... | Triggers | Cost |
|---|---|---|
| `width`, `height`, `margin`, `padding`, `top`, `left`, `font-size`, `border-width` | Layout, paint, composite | Expensive: the browser recalculates positions of many elements |
| `color`, `background-color`, `box-shadow`, `border-color` | Paint, composite | Medium |
| `transform`, `opacity` (and usually `filter`) | Composite only | Cheap: can run on the GPU, even when the main thread is busy |

> **Key idea:** Animate **`transform`** and **`opacity`** whenever possible. To move an element, animate `translate`, not `left`. To grow it, animate `scale`, not `width`. These two properties let the browser keep the element on its own **compositor layer** and animate it at 60 frames per second (or more on high-refresh screens) without recalculating layout.

> **Tip:** `will-change: transform` tells the browser to prepare a layer in advance. Add it only to elements that are about to animate, and remove it after; applying it to many elements wastes GPU memory and can make performance worse.

### Respecting `prefers-reduced-motion`

Some people get dizzy, nauseous or distracted from motion on screen, especially large movements, parallax and zooming. Operating systems have a "Reduce motion" setting, and CSS can read it.

```css
/* Option 1: remove motion for users who asked for less */
@media (prefers-reduced-motion: reduce) {
  *,
  *::before,
  *::after {
    animation-duration: 0.01ms !important;
    animation-iteration-count: 1 !important;
    transition-duration: 0.01ms !important;
    scroll-behavior: auto !important;
  }
}

/* Option 2 (often better): add motion only for users who did NOT ask for less */
@media (prefers-reduced-motion: no-preference) {
  .reveal { animation: fade-up 400ms ease-out both; }
}
```

```javascript
// The same preference in JavaScript, e.g. for a canvas animation
const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
if (reduce.matches) {
  drawSingleFrame();          // render one static frame instead of an animation loop
} else {
  requestAnimationFrame(loop);
}
reduce.addEventListener("change", () => location.reload()); // or switch modes live
```

> **Real-world example:** Your portfolio's README says that with `prefers-reduced-motion` the particle hero "renders a single static frame (manual morph still works)". That is the right balance: motion the user did not ask for is removed, but motion the user **triggers** (clicking to switch shapes) still works, because a reduced-motion preference does not mean "no feedback at all". The project's `useReducedMotion` hook wraps the `matchMedia` call above.

> **In one line:** Use transitions for state changes and keyframes for independent motion, animate only `transform` and `opacity` where you can, and always honour `prefers-reduced-motion`.

> **Looking ahead:** Two kinds of animation that used to need JavaScript are moving into CSS. **Scroll-driven animations** tie a keyframe animation to scroll position with `animation-timeline: scroll()` or `view()`, so reading-progress bars and fade-in-on-scroll effects need no scroll listeners. **View transitions** let the browser animate between two states of a page, and between two separate pages of a multi-page site. Chromium browsers support both, Safari has added them, and the specifications are still growing. Expect animation libraries to be used less for these common effects, because the browser can run them off the main thread. What to learn now: keyframes, `transform`, `opacity` and `prefers-reduced-motion`, since the new features reuse all of them.

## 12.17 Modern CSS

CSS has changed more since 2020 than in the ten years before. Features that once needed Sass, JavaScript or hacks are now built in. Several have already appeared in this chapter (`:has()`, container queries, cascade layers, `oklch()`, `dvh`); this section collects the rest you will use regularly.

### Nesting

Native CSS nesting, supported in all major browsers since 2023, lets you write rules inside other rules, as Sass has allowed for years.

```css
.donor-card {
  padding: 1rem;
  border: 1px solid var(--a2);

  /* A nested descendant: same as .donor-card h3 */
  h3 {
    margin: 0 0 0.25rem;
  }

  /* & refers to the parent selector: same as .donor-card:hover */
  &:hover {
    border-color: var(--a1);
  }

  /* Same as .donor-card.is-urgent */
  &.is-urgent {
    border-width: 2px;
  }

  /* Media queries can be nested too */
  @media (width >= 48rem) {
    padding: 1.5rem;
  }
}
```

> **Common mistake:** Nesting deeply because it is easy: `.page { .main { .list { .card { .title { span { ... } } } } } }`. Each level adds to the specificity and ties the CSS to the exact HTML structure, the same problems as long selectors (section 12.2). Keep nesting to one or two levels, mostly for `&:hover`, `&:focus-visible`, modifiers and media queries.

> **Difference:** **native nesting vs Sass nesting.** They look similar, but Sass is compiled to flat CSS at build time and supports string tricks such as `&__title` to build BEM class names (section 12.18). Native nesting runs in the browser and does **not** support concatenating selector strings: `&__title` does not mean `.card__title`. Native nested selectors also behave as if wrapped in `:is()`, which can change specificity in rare cases.

### `min()`, `max()` and `clamp()`

```css
.container {
  width: min(100% - 2rem, 72rem);       /* full width minus a margin, but never above 72rem */
  margin-inline: auto;                   /* centred */
}

.sidebar { width: max(16rem, 25%); }     /* at least 16rem, otherwise a quarter */

.section {
  padding-block: clamp(2rem, 5vw, 6rem); /* fluid spacing between limits */
}
```

`min()` picks the smallest of its values, `max()` the largest, and `clamp(min, preferred, max)` keeps the preferred value within the limits. Inside them you can do maths with mixed units (`100% - 2rem`) without writing `calc()`.

### `aspect-ratio`

```css
.video-frame { aspect-ratio: 16 / 9; width: 100%; }     /* height follows width */
.avatar      { aspect-ratio: 1; width: 3rem; border-radius: 50%; object-fit: cover; }
```

`object-fit: cover` makes an image fill its box and crop the overflow, like a background image, instead of being stretched. `object-position` chooses which part stays visible.

### Feature queries with `@supports`

```css
.panel { background: rgb(20 16 12 / 95%); }               /* solid fallback */

@supports (backdrop-filter: blur(8px)) {
  .panel {
    background: rgb(20 16 12 / 60%);
    backdrop-filter: blur(8px);                           /* frosted glass where supported */
  }
}

@supports selector(:has(a)) {
  /* rules that depend on :has() */
}
```

> **Real-world example:** Your portfolio's "glass/bento cards" use a translucent background with `backdrop-filter: blur()`. Wrapping the glass effect in `@supports` and keeping a solid fallback means older browsers and some low-end Android WebViews still show readable text instead of transparent text over the animated hero.

### Other features worth knowing

| Feature | What it does |
|---|---|
| `scroll-behavior: smooth` | Smooth scrolling for in-page links (disable it under reduced motion) |
| `scroll-margin-top` | Leaves room above a `#target` so a sticky header does not cover it |
| `scroll-snap-type` / `scroll-snap-align` | Carousels that snap to each item, with no JavaScript |
| `accent-color` | Recolours native checkboxes, radios, ranges and progress bars |
| `inset` | Shorthand for `top`, `right`, `bottom`, `left` |
| `gap` in Flexbox | Space between flex items (once Grid-only) |
| `@property` | Registers a custom property with a type, so it can be animated (for example an animated gradient angle) |
| `content-visibility: auto` | Skips rendering of off-screen sections until needed (section 12.20) |
| View transitions | Animated transitions between page states or pages, coordinated by the browser (`document.startViewTransition()`), newer and still evolving |

```css
html { scroll-padding-top: 5rem; }       /* every #anchor lands below the sticky header */
input[type="checkbox"] { accent-color: var(--a1); }
```

> **In one line:** Modern CSS gives you nesting, `min()`/`max()`/`clamp()`, `aspect-ratio`, `@supports`, `:has()`, container queries and layers, which replace most of what preprocessors and JavaScript layout hacks used to do.

> **Looking ahead:** Variables and nesting were the two main reasons to use Sass, and both are now native CSS. The remaining reasons are logic and reuse, and those are arriving too. Chrome has started shipping an `if()` function for choosing a value inside a declaration, and the CSS Working Group is specifying custom functions with `@function` and reusable groups of declarations called mixins. Expect new projects to need preprocessors less each year, with build tools used mainly for bundling, minifying and older-browser fallbacks. What to learn now: write plain modern CSS first, and check each new feature's Baseline status on MDN before you rely on it in production.

## 12.18 CSS architecture

On a one-page site, any CSS works. On an application with hundreds of components and several developers, CSS has a structural problem: **every selector is global**. A `.title` rule written for donor cards also styles every other `.title` in the app. Developers become afraid to delete or change anything, so the stylesheet only grows. CSS architecture is the set of conventions and tools that keep styles predictable at scale.

### BEM

**BEM** (Block, Element, Modifier), created at the Russian search company **Yandex**, is a naming convention that makes every class unique and describes its role:

```css
.donor-card { }                    /* Block: an independent component */
.donor-card__name { }              /* Element: a part of the block (two underscores) */
.donor-card__badge { }
.donor-card--urgent { }            /* Modifier: a variation (two dashes) */
.donor-card__badge--verified { }
```

```html
<article class="donor-card donor-card--urgent">
  <h3 class="donor-card__name">Ayesha Khan</h3>
  <span class="donor-card__badge donor-card__badge--verified">Verified</span>
</article>
```

Every selector is a single class, so specificity is always (0, 1, 0), and nothing depends on the HTML nesting. The cost is long class names and discipline: nothing enforces the convention except code review.

### CSS Modules

**CSS Modules** (introduced around 2015) solve the global problem with a build step. You write normal class names in a file ending in `.module.css`; the build tool renames each class to something unique and gives you a JavaScript object to use them.

```css
/* src/components/DonorCard.module.css */
.card {
  padding: 1rem;
  border: 1px solid var(--a2);
  border-radius: var(--radius);
}
.name { margin: 0; }
.urgent { border-color: var(--a1); }
```

```tsx
// src/components/DonorCard.tsx
import styles from "./DonorCard.module.css";

type Props = { name: string; urgent?: boolean };

export function DonorCard({ name, urgent = false }: Props) {
  return (
    <article className={urgent ? `${styles.card} ${styles.urgent}` : styles.card}>
      <h3 className={styles.name}>{name}</h3>
    </article>
  );
}
// In the browser, the class becomes something like "DonorCard_card__x7Ab2"
```

Next.js supports CSS Modules with no configuration. Global styles go in a normal `.css` file imported once in the root layout (`app/layout.tsx` imports `./globals.css`).

### CSS-in-JS

**CSS-in-JS** libraries (styled-components, Emotion) let you write CSS inside JavaScript or TypeScript files, often as tagged template literals, with values taken directly from props:

```tsx
// styled-components (shown for recognition; not used in this book's projects)
import styled from "styled-components";

const Card = styled.article<{ $urgent?: boolean }>`
  padding: 1rem;
  border: 1px solid ${(p) => (p.$urgent ? "#c08552" : "#8a5a35")};
`;
```

These **runtime** libraries generate and inject CSS while the app runs. That costs JavaScript bundle size and CPU time on every render, and it fits poorly with React Server Components, which run on the server without the client-side context those libraries rely on. Newer **zero-runtime** tools (vanilla-extract, Panda CSS, Linaria) keep the "CSS written in TypeScript" style but extract plain CSS files at build time.

### Preprocessors and PostCSS

**Sass** (`.scss` files) adds variables, nesting, mixins, functions and loops, compiled to CSS at build time. Much of its value now exists in CSS itself (custom properties, nesting, `color-mix()`), so new projects use it less. **PostCSS** is different: a tool that transforms CSS with plugins (adding vendor prefixes with Autoprefixer, minifying, or running Tailwind). Tailwind v4 is installed in Next.js through its PostCSS plugin, `@tailwindcss/postcss` (Chapter 13).

### Choosing an approach

| Approach | Scoping | Runtime cost | Works with Server Components | Typical use |
|---|---|---|---|---|
| Plain global CSS + BEM | Naming convention only | None | Yes | Small sites, design-system base styles |
| CSS Modules | Automatic, per file | None | Yes | Component styles in Next.js without a framework |
| Utility-first (Tailwind) | Classes are tiny and reusable, so there is little to clash | None | Yes | Most new React and Next.js projects, including your portfolio (Chapter 13) |
| Runtime CSS-in-JS | Automatic | Yes | Limited | Existing apps built with styled-components or Emotion |
| Zero-runtime CSS-in-JS | Automatic | None | Yes | Teams that want type-safe styles in TypeScript |
| Sass | Naming convention | None | Yes | Older projects; teams that need mixins and loops |

> **Difference:** **CSS Modules vs Tailwind.** With **CSS Modules**, you write traditional CSS rules with meaningful class names in a separate file per component, and the build tool makes those names unique. With **Tailwind**, you compose small single-purpose utility classes (`p-4 rounded-xl border`) directly in the markup and rarely write CSS files at all. Both produce static CSS with no runtime cost. Modules suit teams that prefer CSS syntax and separate files; Tailwind suits teams that want speed and a shared design scale enforced by the class names.

> **In one line:** CSS is global by default, so large projects need a convention (BEM) or a tool (CSS Modules, Tailwind, zero-runtime CSS-in-JS) to keep styles scoped and predictable.

> **From the past:** In November 2014 **Christopher Chedeau** (known as Vjeux), an engineer on the React team at Facebook, gave a talk called "CSS in JS". He listed the problems Facebook had with CSS at scale, such as global names, dead code nobody dared delete and unpredictable order, and showed styles written as JavaScript objects inside components. The talk started a wave of libraries, including styled-components and Emotion, that ruled React projects for years. In 2022 **Sam Magura**, a maintainer of Emotion, published a widely read post explaining why his team was moving away from runtime CSS-in-JS: generating styles while the page rendered added work to every render and made the app slower. The lesson for you: the problems Vjeux named were real, but the fix should not cost the user speed, which is why zero-runtime tools, CSS Modules and Tailwind took over.

## 12.19 Debugging layout in DevTools

Open Chrome DevTools (F12), choose the **Elements** panel and select an element. The tools you need are all there.

| Tool | Where | Use it to |
|---|---|---|
| **Styles** pane | Elements → Styles | See every rule that matches, in cascade order, with losing declarations crossed out and invalid ones marked with a warning icon. Edit values live; toggle declarations with checkboxes |
| **Computed** pane | Elements → Computed | See the final value of every property and click through to the rule that set it |
| **Box model diagram** | Bottom of Computed (or Styles) | See the exact content, padding, border and margin sizes |
| **`.cls` button** | Styles toolbar | Add or remove classes to test variants |
| **`:hov` button** | Styles toolbar | Force `:hover`, `:focus`, `:focus-visible`, `:active` so you can inspect those styles |
| **Flex / Grid badges** | Next to the element in the DOM tree | Show overlays of lines, gaps, areas and track sizes on the page |
| **Layout** pane | Elements → Layout | List every grid and flex container and configure overlays |
| **Device toolbar** | Ctrl+Shift+M | Test any screen size, device pixel ratio and touch |
| **Rendering** drawer | ⋮ → More tools → Rendering | Paint flashing, layout shift regions, emulate `prefers-color-scheme`, `prefers-reduced-motion` and vision deficiencies |
| **Contrast ratio** | Click a colour swatch | See the WCAG ratio and suggested colours that pass |

> **Tip:** When an element is the wrong size or in the wrong place, temporarily add `* { outline: 1px solid red; }` in the Styles pane. Outlines take no space (section 12.4), so you see every box's real edges without changing the layout. Overflowing elements, unexpected margins and collapsed containers become obvious immediately.

### A checklist for common CSS bugs

| Symptom | Usual cause | Fix |
|---|---|---|
| A declaration is crossed out | It lost the cascade | Check specificity, layer and order in the Styles pane |
| A declaration has a warning triangle | Invalid property or value (a typo, a missing unit) | Fix the syntax: `margin: 10` needs `10px` |
| Horizontal scrollbar on phones | Something wider than the viewport: a fixed width, long URL, `100vw` with a scrollbar | Find it with the outline trick; use `max-width: 100%`, `min-width: 0` or `overflow-wrap: anywhere` |
| Flex item will not shrink or ellipsis does not appear | `min-width: auto` | `min-width: 0` on the item |
| `z-index` is ignored | Not positioned, or trapped in a stacking context | Section 12.10 |
| `position: sticky` does not stick | Missing `top`, or an ancestor with `overflow` | Section 12.9 |
| Gap above a section that has no margin | Margin collapsing from the first child | `display: flow-root` or padding on the parent |
| `height: 100%` does nothing | The parent has no defined height | Use Grid or Flexbox to size it, or `min-height` on the parent chain |
| Style works locally, not in production | Different CSS order after bundling, a purged class, or a case-sensitive file path | Compare the Computed pane in both; check the build output |

> **Real-world example:** When you first add the Google Map to Pillpoint's results page, a common result is an empty box of zero height. The Computed pane shows the map `div` has `height: 0`: the map library fills its container, but the container's `height: 100%` points at a parent with no height. Giving the map wrapper `aspect-ratio: 4 / 3` on phones and placing it in a grid row with `min-height: 24rem` on larger screens fixes it without any JavaScript.

> **In one line:** The Styles, Computed and Layout panes, forced states and the outline trick explain almost every layout bug in minutes.

## 12.20 CSS performance

CSS is rarely the slowest part of a page, but it is on the **critical rendering path** (Chapter 11): the browser paints nothing until the CSS in the `head` has loaded, and badly chosen properties can make scrolling and animation stutter.

### Loading

- **Keep the CSS for the first view small.** Remove unused rules (Tailwind generates only the classes you use; for other projects, Coverage in DevTools, Ctrl+Shift+P → "Show Coverage", shows unused bytes).
- **Avoid `@import` chains**; bundle at build time.
- **Load non-critical CSS separately** (for example, a print stylesheet with `media="print"` is downloaded at low priority and does not block rendering).
- Next.js automatically splits CSS per route and minifies it in production builds.

### Rendering: reflow, repaint and compositing

| Term | Meaning |
|---|---|
| **Reflow** (layout) | Recalculating the sizes and positions of elements. Can affect the whole page |
| **Repaint** | Redrawing pixels of elements whose appearance changed |
| **Compositing** | Combining already-painted layers; the cheapest step |

**Layout thrashing** happens when JavaScript repeatedly **writes** a style and then **reads** a layout value in a loop. Each read forces the browser to finish layout immediately.

```javascript
// Bad: forces a reflow on every iteration (write, then read, then write...)
for (const card of cards) {
  card.style.height = `${card.offsetWidth * 0.75}px`;   // read offsetWidth after a write
}

// Good: read everything first, then write everything
const widths = cards.map((card) => card.offsetWidth);   // all reads
cards.forEach((card, i) => {
  card.style.height = `${widths[i] * 0.75}px`;          // all writes
});

// Better: let CSS do it, with no JavaScript at all
// .card { aspect-ratio: 4 / 3; }
```

> **Difference:** **reflow vs repaint.** A **reflow** recalculates geometry: something's size or position changed (width, padding, font size, adding an element), and the browser may need to move many other elements. A **repaint** only redraws pixels when appearance changes without geometry (colour, background, shadow). Every reflow is followed by a repaint, but not every repaint needs a reflow. Animating `transform` and `opacity` avoids both and only composites.

### Containment

```css
/* Long pages: skip rendering work for sections far off-screen */
.history-section {
  content-visibility: auto;
  contain-intrinsic-size: auto 600px;   /* an estimated height so the scrollbar is stable */
}

/* A widget whose internals never affect the rest of the page */
.live-map-widget { contain: layout paint; }
```

`content-visibility: auto` can make long pages with many sections (a donation history, a long list of NOX alerts) render much faster, because the browser skips layout and paint for sections the user has not scrolled to.

> **Note:** Selector matching speed is almost never a real problem today. Browsers match selectors very quickly, and advice like "avoid the universal selector" comes from much older engines. Spend your effort on CSS size, layout-triggering animations and layout thrashing instead.

> **In one line:** Keep critical CSS small, animate only composited properties, batch JavaScript reads and writes to avoid layout thrashing, and use containment for long or complex pages.

## 12.21 Putting it all together: the BloodBridge requests dashboard

We will now style a complete page: the web dashboard a hospital coordinator uses to see open blood requests and nearby donors. It uses design tokens, a dark and light theme, a Grid page layout with named areas, a responsive card grid, Flexbox components, a container query, `:has()`, accessible focus, and motion that respects user preferences.

### The project

```bash
mkdir -p ~/code/bloodbridge-dashboard && cd ~/code/bloodbridge-dashboard
touch index.html styles.css
npx serve .
```

```text
bloodbridge-dashboard/
├── index.html      structure (Chapter 11 rules)
└── styles.css      tokens, base, layout, components, utilities: in that order
```

### `index.html`

```html
<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>Open requests | BloodBridge Dashboard</title>
  <link rel="stylesheet" href="styles.css" />
</head>
<body>
  <div class="layout">
    <header class="topbar">
      <a class="brand" href="/">BloodBridge</a>
      <nav aria-label="Main">
        <ul class="nav-links">
          <li><a href="/requests" aria-current="page">Requests</a></li>
          <li><a href="/donors">Donors</a></li>
        </ul>
      </nav>
      <a class="button" href="/requests/new">New request</a>
    </header>

    <aside class="filters" aria-label="Filters">
      <fieldset>
        <legend>Blood group</legend>
        <label class="chip"><input type="checkbox" name="group" value="O-" /> O-</label>
        <label class="chip"><input type="checkbox" name="group" value="O+" /> O+</label>
        <label class="chip"><input type="checkbox" name="group" value="A+" /> A+</label>
      </fieldset>
    </aside>

    <main class="content">
      <h1>Open requests</h1>
      <ul class="card-grid">
        <li class="card-slot">
          <article class="request-card is-urgent">
            <span class="live-dot" aria-hidden="true"></span>
            <div class="request-card__body">
              <h2 class="request-card__title">O- needed at DHQ Hospital Gujrat</h2>
              <p class="request-card__meta">3 bags · 12 donors within 10 km</p>
            </div>
            <a class="button button--small" href="/requests/481">Notify donors</a>
          </article>
        </li>
        <li class="card-slot">
          <article class="request-card">
            <span class="live-dot" aria-hidden="true"></span>
            <div class="request-card__body">
              <h2 class="request-card__title">A+ for surgery, Aziz Bhatti Hospital</h2>
              <p class="request-card__meta">1 bag · 31 donors within 10 km</p>
            </div>
            <a class="button button--small" href="/requests/482">Notify donors</a>
          </article>
        </li>
      </ul>
    </main>

    <footer class="footer">
      <p>Donors can give blood again 90 days after their last donation.</p>
    </footer>
  </div>
</body>
</html>
```

### `styles.css`

```css
/* ── 1. Layer order: later layers win ───────────────────────────────────── */
@layer reset, tokens, base, layout, components, utilities;

/* ── 2. Reset ───────────────────────────────────────────────────────────── */
@layer reset {
  *, *::before, *::after { box-sizing: border-box; }
  * { margin: 0; }
  img, svg, video { display: block; max-width: 100%; height: auto; }
  input, button, select, textarea { font: inherit; color: inherit; }
  ul[class] { list-style: none; padding: 0; }
}

/* ── 3. Design tokens: light theme by default, dark from the OS ─────────── */
@layer tokens {
  :root {
    color-scheme: light dark;
    --bg: oklch(97.5% 0.01 80);
    --surface: oklch(100% 0 0);
    --ink: oklch(24% 0.02 55);
    --muted: oklch(45% 0.02 55);
    --accent: oklch(51.2% 0.082 57.2);        /* #8a5a35: passes AA on light surfaces */
    --on-accent: oklch(98% 0.01 80);
    --urgent: oklch(55% 0.19 25);
    --online: oklch(65% 0.18 145);
    --border: color-mix(in oklch, var(--ink) 15%, transparent);
    --radius: 0.75rem;
    --space: 1rem;
    --z-header: 10;
  }

  @media (prefers-color-scheme: dark) {
    :root {
      --bg: oklch(14.1% 0.006 70.6);          /* #0b0907 */
      --surface: oklch(19.7% 0.013 55.5);
      --ink: oklch(92% 0.03 80.7);            /* #efe3cf */
      --muted: oklch(75% 0.03 70);
      --accent: oklch(66.5% 0.099 60.7);      /* #c08552: passes AA on the dark bg */
      --on-accent: oklch(14.1% 0.006 70.6);
      --urgent: oklch(68% 0.17 25);
    }
  }
}

/* ── 4. Base element styles ─────────────────────────────────────────────── */
@layer base {
  body {
    background: var(--bg);
    color: var(--ink);
    font-family: system-ui, -apple-system, "Segoe UI", Roboto, sans-serif;
    line-height: 1.6;
  }
  h1 {
    font-size: clamp(1.75rem, 1rem + 2.5vw, 2.75rem);
    line-height: 1.15;
    text-wrap: balance;
    margin-block-end: calc(var(--space) * 1.5);
  }
  a { color: var(--accent); }
  :focus-visible {
    outline: 2px solid var(--accent);
    outline-offset: 2px;
  }
}

/* ── 5. Page layout: Grid with named areas, mobile first ────────────────── */
@layer layout {
  .layout {
    display: grid;
    grid-template-columns: 1fr;
    grid-template-rows: auto auto 1fr auto;
    grid-template-areas: "top" "filters" "content" "footer";
    min-height: 100vh;
    min-height: 100svh;
  }
  .topbar  { grid-area: top; }
  .filters { grid-area: filters; }
  .content { grid-area: content; }
  .footer  { grid-area: footer; }

  @media (width >= 56rem) {
    .layout {
      grid-template-columns: 16rem 1fr;
      grid-template-rows: auto 1fr auto;
      grid-template-areas:
        "top     top"
        "filters content"
        "footer  footer";
    }
  }

  .content, .filters, .footer { padding: calc(var(--space) * 1.5); }
  .footer { color: var(--muted); border-block-start: 1px solid var(--border); }
}

/* ── 6. Components ──────────────────────────────────────────────────────── */
@layer components {
  /* Top bar: Flexbox, sticky */
  .topbar {
    position: sticky;
    top: 0;
    z-index: var(--z-header);
    display: flex;
    align-items: center;
    gap: calc(var(--space) * 1.5);
    padding: var(--space) calc(var(--space) * 1.5);
    background: color-mix(in oklch, var(--bg) 85%, transparent);
    border-block-end: 1px solid var(--border);

    @supports (backdrop-filter: blur(8px)) {
      backdrop-filter: blur(8px);
    }

    .brand { font-weight: 800; text-decoration: none; color: var(--ink); }
    .button { margin-inline-start: auto; }      /* push to the end */
  }

  .nav-links {
    display: flex;
    gap: var(--space);

    a { color: var(--muted); text-decoration: none; }
    a[aria-current="page"] { color: var(--ink); font-weight: 600; }
  }

  /* Button */
  .button {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    min-height: 2.75rem;                        /* comfortable touch target */
    padding: 0.5em 1.1em;
    border-radius: 999px;
    background: var(--accent);
    color: var(--on-accent);
    font-weight: 600;
    text-decoration: none;
    white-space: nowrap;
    transition: background-color 150ms ease, translate 150ms ease;

    &:hover { background: color-mix(in oklch, var(--accent) 85%, var(--ink)); }
    &:active { translate: 0 1px; }
  }
  .button--small { min-height: 2.25rem; font-size: 0.875rem; }

  /* Filter chips: style the label when its checkbox is checked, with :has() */
  .filters fieldset { border: 0; padding: 0; display: flex; flex-wrap: wrap; gap: 0.5rem; }
  .filters legend { font-weight: 600; margin-block-end: 0.5rem; }
  .chip {
    display: inline-flex;
    align-items: center;
    gap: 0.4rem;
    padding: 0.35rem 0.8rem;
    border: 1px solid var(--border);
    border-radius: 999px;
    cursor: pointer;

    input { accent-color: var(--accent); }
    &:has(input:checked) {
      border-color: var(--accent);
      background: color-mix(in oklch, var(--accent) 15%, transparent);
    }
    &:has(input:focus-visible) { outline: 2px solid var(--accent); outline-offset: 2px; }
  }

  /* Responsive card grid: no media query needed */
  .card-grid {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(min(20rem, 100%), 1fr));
    gap: var(--space);
  }

  /* Each slot is a container, so the card adapts to ITS width, not the viewport */
  .card-slot { container-type: inline-size; }

  .request-card {
    display: grid;
    grid-template-columns: auto 1fr;
    gap: 0.75rem var(--space);
    align-items: start;
    padding: calc(var(--space) * 1.25);
    background: var(--surface);
    border: 1px solid var(--border);
    border-inline-start: 4px solid var(--border);
    border-radius: var(--radius);

    &.is-urgent { border-inline-start-color: var(--urgent); }

    .button { grid-column: 1 / -1; }            /* full-width button when narrow */
  }

  @container (min-width: 30rem) {
    .request-card {
      grid-template-columns: auto 1fr auto;
      align-items: center;

      .button { grid-column: auto; }            /* button moves beside the text */
    }
  }

  .request-card__body { min-width: 0; }         /* allow long titles to wrap or clip */
  .request-card__title { font-size: 1.05rem; line-height: 1.3; }
  .request-card__meta { color: var(--muted); font-size: 0.875rem; }

  /* Live indicator: animated only if the user has not asked for less motion */
  .live-dot {
    width: 0.625rem;
    height: 0.625rem;
    margin-block-start: 0.45rem;
    border-radius: 50%;
    background: var(--online);
  }
  @media (prefers-reduced-motion: no-preference) {
    .live-dot { animation: pulse 1.6s ease-in-out infinite; }
  }
  @keyframes pulse {
    0%, 100% { scale: 1;    opacity: 1; }
    50%      { scale: 1.35; opacity: 0.6; }
  }
}

/* ── 7. Utilities: small, single-purpose, always win ────────────────────── */
@layer utilities {
  .sr-only {
    position: absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip-path: inset(50%);
    white-space: nowrap;
  }
}
```

### Checking it

Validate the HTML with the tool from Chapter 11, and run the CSS through a real CSS parser to catch syntax errors:

```bash
npm init -y
npm install -D html-validate lightningcss-cli
npx html-validate index.html
npx lightningcss --targets ">= 0.5%" styles.css -o dist.css   # parses, then compiles
```

`html-validate` reports `form-dup-name` for the three checkboxes that share `name="group"`. Sharing a name is valid HTML for checkboxes: the browser sends `group=O-&group=O%2B`, and `FormData.getAll("group")` returns every ticked value. The validator only allows it for radios by default, so add checkboxes to the rule's `shared` list in `.htmlvalidate.json`:

```json
{
  "extends": ["html-validate:recommended"],
  "rules": {
    "doctype-style": "off",
    "void-style": ["error", { "style": "selfclosing" }],
    "form-dup-name": [
      "error",
      { "shared": ["radio", "checkbox", "button", "reset", "submit"] }
    ]
  }
}
```

**Lightning CSS** is a fast CSS parser and compiler written in Rust. It fails on syntax errors, and its output in `dist.css` shows what older browsers would receive: nesting is flattened into ordinary selectors (`.topbar .brand`), and `color-scheme` gets extra helper variables (`--lightningcss-light`, `--lightningcss-dark`) for browsers without native support. Next.js and Tailwind v4 use the same kind of tooling at build time.

Then open the page and test it like a user:

1. Resize the window from 320 px to 1600 px. The filters move from above the content to a sidebar at 56rem; cards go from one to two or three columns; each card's button moves beside the text when **the card** (not the window) is at least 30rem wide.
2. In DevTools → Rendering, switch **prefers-color-scheme** between light and dark. Every colour changes, because every rule reads tokens.
3. Switch **prefers-reduced-motion** to `reduce`. The live dots stop pulsing.
4. Press Tab through the page. Every link, button and chip shows the same 2-pixel accent ring; the chip shows it around the whole pill thanks to `:has(input:focus-visible)`.
5. Tick a blood-group chip. Its border and background change with no JavaScript.
6. Click a colour swatch in the Styles pane for `.request-card__meta` and check the contrast ratio in both themes.

### Walking through the decisions

| Decision | Section | Why |
|---|---|---|
| `@layer reset, tokens, base, layout, components, utilities` | 12.3 | Priority is decided by layer order, so selectors can stay short and nothing needs `!important` |
| `box-sizing: border-box`, `font: inherit` on controls | 12.3, 12.4 | Predictable sizes; form controls use the page font |
| Tokens in OKLCH on `:root`, overridden in a dark-mode media query | 12.6, 12.14 | One place to change the theme; even lightness steps |
| `--accent` changes per theme | 12.6 | `#8a5a35` passes AA on light, `#c08552` on dark; neither passes on both |
| `color-scheme: light dark` | 12.14 | Native checkboxes and scrollbars follow the theme |
| Grid with named areas, rewritten at one breakpoint | 12.12, 12.13 | The whole page layout is readable at a glance and changes in one place |
| `100vh` then `100svh` | 12.5 | Fallback for old browsers; correct height on mobile |
| `position: sticky` top bar with a z-index token | 12.9, 12.10 | Always visible, layered predictably |
| Flexbox in the top bar with `margin-inline-start: auto` | 12.11 | Pushes the button to the end, in LTR and RTL |
| `repeat(auto-fill, minmax(min(20rem, 100%), 1fr))` | 12.12 | Responsive cards without media queries, safe on tiny screens |
| `container-type: inline-size` on each slot and `@container` | 12.13 | The card adapts to its own space wherever it is used |
| `border-inline-start` for the urgency stripe | 12.4 | Moves to the right in an Urdu layout automatically |
| `min-width: 0` on the card body | 12.11 | Long hospital names cannot break the layout |
| `:has(input:checked)` on chips | 12.15 | Styled state with a real, accessible checkbox and no JavaScript |
| `:focus-visible` rings with `outline` | 12.4, 12.15 | Visible for keyboard users, no layout shift |
| `clamp()` heading size with a `rem` part | 12.13 | Fluid, but still respects the user's font size |
| Animation only in `prefers-reduced-motion: no-preference`; animates `scale` and `opacity` | 12.16 | Accessible and composited, so smooth |
| `@supports` around `backdrop-filter` | 12.17 | Readable fallback everywhere |

> **Key idea:** Notice how little CSS each decision needed, and that the layout has **one** media query. Modern CSS lets components adapt to their own space (`auto-fill`, container queries), lets state come from HTML (`:has()`, `:checked`, `aria-current`), and lets themes come from tokens. That is the same model Tailwind v4 uses under the hood, which is why the next chapter will feel familiar.

## CSS cheat sheet

| Goal | CSS |
|---|---|
| Sensible sizing everywhere | `*, *::before, *::after { box-sizing: border-box; }` |
| Centre one thing | `display: grid; place-items: center;` |
| Row with space between | `display: flex; justify-content: space-between; align-items: center; gap: 1rem;` |
| Push an item to the end | `margin-inline-start: auto;` (in a flex container) |
| Equal columns | `display: grid; grid-template-columns: repeat(3, 1fr);` |
| Responsive cards, no media query | `grid-template-columns: repeat(auto-fill, minmax(min(16rem, 100%), 1fr));` |
| Page layout | `grid-template-areas: "header header" "nav main";` + `grid-area` on children |
| Centred readable column | `width: min(100% - 2rem, 72rem); margin-inline: auto;` |
| Fluid heading | `font-size: clamp(2rem, 1rem + 4vw, 4.5rem);` |
| Readable paragraphs | `max-width: 65ch; line-height: 1.6;` |
| Truncate one line | `white-space: nowrap; overflow: hidden; text-overflow: ellipsis; min-width: 0;` |
| Full-height mobile section | `min-height: 100svh;` |
| Badge in a corner | parent `position: relative;` child `position: absolute; top: 0; right: 0;` |
| Sticky header | `position: sticky; top: 0; z-index: 10;` |
| Contain z-indexes | `isolation: isolate;` |
| Theme token | `:root { --accent: oklch(66.5% 0.099 60.7); }` · `color: var(--accent);` |
| Dark mode | `@media (prefers-color-scheme: dark) { :root { ... } }` + `color-scheme: light dark;` |
| Tint a colour | `color-mix(in oklch, var(--accent) 15%, transparent)` |
| Keyboard focus ring | `:focus-visible { outline: 2px solid var(--accent); outline-offset: 2px; }` |
| Style a parent by its child | `.card:has(img) { ... }` |
| Component that adapts to its space | `container-type: inline-size;` + `@container (min-width: 30rem) { ... }` |
| Smooth, cheap animation | animate `transform`/`translate`/`scale` and `opacity` only |
| Respect motion settings | `@media (prefers-reduced-motion: no-preference) { ... }` |
| Order priorities without `!important` | `@layer base, components, utilities;` |
| Debug every box | `* { outline: 1px solid red; }` (temporarily) |

## Chapter summary

- **CSS** separates presentation from structure. It was proposed by Håkon Wium Lie in 1994, with Bert Bos, and is now developed as separate **modules** with their own levels.
- A **rule** is a selector plus declarations. Browsers skip declarations they do not understand, which allows fallbacks. Prefer external stylesheets; avoid `@import` chains.
- **Selectors** match by type, class, id, attribute and relationship (descendant, child, sibling). Keep them short.
- The **cascade** decides between competing declarations by origin and importance, inline styles, **cascade layers**, **specificity** (IDs, then classes/attributes/pseudo-classes, then types) and finally **order**. `:where()` has zero specificity; `!important` is a last resort.
- **Inheritance** passes text-related properties to children only when nothing else sets them. `inherit`, `initial`, `unset` and `revert` control it.
- Every element is a **box** of content, padding, border and margin. Use `box-sizing: border-box`. Vertical margins **collapse**. Outlines take no space. **Logical properties** follow the writing direction.
- Use **`rem`** for type and spacing, `em` for self-relative sizes, `ch` for line length, **`svh`/`dvh`** for mobile heights, and unitless `line-height`.
- Colours can be hex, `rgb()`, `hsl()` or **`oklch()`**; OKLCH gives perceptually even palettes. Check **contrast** for every text colour.
- Load fonts as **WOFF2** with `font-display: swap`, ideally self-hosted or through `next/font`. Urdu Nastaliq needs extra line height.
- `display` controls how boxes take part in layout. `display: none`, `visibility: hidden` and `opacity: 0` hide in different ways.
- **Positioning**: `relative` (offset, keeps space), `absolute` (to the nearest positioned ancestor), `fixed` (to the viewport), `sticky` (until a threshold). **`z-index`** only competes inside a **stacking context**.
- **Flexbox** is one-dimensional: `flex` shares space; `justify-content` aligns on the main axis, `align-items` on the cross axis; remember `min-width: 0`.
- **Grid** is two-dimensional: tracks with `fr`, `repeat()` and `minmax()`, named areas, `auto-fill`/`auto-fit`, and `subgrid`.
- **Responsive design** is mobile first with `min-width` media queries, fluid sizes with `clamp()`, and **container queries** for components.
- **Custom properties** are inheritable runtime variables: the basis of design tokens and **dark mode**, and a bridge from JavaScript to CSS.
- **Pseudo-classes** select states (`:hover`, `:focus-visible`, `:user-invalid`) and relationships, including parents with **`:has()`**; **pseudo-elements** style parts or add decorative boxes.
- **Transitions** animate changes; **keyframe animations** run on their own. Animate `transform` and `opacity`, and always honour **`prefers-reduced-motion`**.
- **Modern CSS** includes nesting, `min()`/`max()`/`clamp()`, `aspect-ratio` and `@supports`.
- At scale, CSS needs an architecture: **BEM**, **CSS Modules**, utility-first **Tailwind**, or zero-runtime CSS-in-JS.
- Debug with DevTools' **Styles**, **Computed** and **Layout** panes, forced states and the outline trick. For performance, keep critical CSS small and avoid **reflows** and **layout thrashing**.

## Key terms

| Term | Simple meaning |
|---|---|
| CSS | The language that describes how HTML elements look and are laid out |
| Rule / declaration | A selector with a block of styles / one `property: value` pair |
| Selector | A pattern that chooses which elements a rule applies to |
| Combinator | A symbol in a selector that describes a relationship: space, `>`, `+`, `~` |
| Cascade | The algorithm that chooses the winning declaration when several apply |
| Specificity | A score (IDs, classes, types) that ranks selectors in the cascade |
| Cascade layer | A named group of styles whose order decides priority before specificity |
| Inheritance | Children taking a property's value from their parent when nothing sets it |
| User-agent stylesheet | The browser's built-in default styles |
| Reset | CSS that removes or evens out browser defaults |
| Box model | Content, padding, border and margin around every element |
| `box-sizing` | Whether `width` includes padding and border (`border-box`) or not |
| Margin collapsing | Adjacent vertical margins merging into the larger one |
| Logical property | A direction-aware property such as `margin-inline-start` |
| `rem` / `em` | Relative to the root font size / to the element's own font size |
| Viewport units | Sizes relative to the screen, such as `vw`, `svh` and `dvh` |
| OKLCH | A perceptually even colour notation: lightness, chroma, hue |
| Contrast ratio | How different text and background brightness are; AA needs 4.5:1 for body text |
| `@font-face` / `font-display` | Loads a web font / controls what shows while it loads |
| Normal flow | Default layout: blocks stack, inline content wraps in lines |
| Containing block | The box an absolutely positioned element is placed relative to |
| Stacking context | A group of elements layered as one unit for `z-index` |
| Flexbox | One-dimensional layout along a main axis and a cross axis |
| Main axis / cross axis | The direction flex items flow / the perpendicular direction |
| Grid | Two-dimensional layout of rows and columns |
| `fr` | A fraction of a grid container's free space |
| Media query | A condition on the viewport, device or user preferences |
| Container query | A condition on the size of a parent container |
| Mobile first | Base styles for small screens, enhanced with `min-width` queries |
| Custom property | A CSS variable (`--name`) that inherits and can change at runtime |
| Design token | A named design value, such as a colour or spacing step, shared everywhere |
| Pseudo-class / pseudo-element | A state or position selector (`:hover`) / a part or generated box (`::before`) |
| `:has()` | Selects an element based on what it contains or what follows it |
| Transition / animation | Animation between two values on change / keyframe animation that runs by itself |
| Transform | A visual move, scale or rotation that does not affect layout |
| `prefers-reduced-motion` | The user's request for less motion on screen |
| BEM | A naming convention: block, block__element, block--modifier |
| CSS Modules | `.module.css` files whose class names are made unique at build time |
| CSS-in-JS | Writing styles inside JavaScript or TypeScript files |
| Reflow / repaint / composite | Recalculate layout / redraw pixels / combine layers |
| Layout thrashing | Forcing repeated reflows by mixing style writes and layout reads |

## Exercises

1. Create a page with a `p` inside `div#box.card`. Write four conflicting `color` rules using `p`, `.card p`, `#box p` and an inline style. Predict the winner, check it in DevTools, then remove rules one by one and predict again.
2. Calculate the specificity of: `nav ul li a`, `.nav .item:hover`, `#app .card > h2::before`, `:where(.prose) p`, `:is(#hero, .banner) h1`. Check your answers by hovering the selectors in DevTools.
3. Build a card with `width: 300px; padding: 20px; border: 2px solid`. Measure its real width in the box model diagram with `content-box` and with `border-box`. Explain the numbers.
4. Create two paragraphs with `margin-bottom: 32px` and `margin-top: 16px`. Measure the gap. Then put the second paragraph inside a flex container and measure again. Explain the difference.
5. Convert your portfolio's four colours (`#c08552`, `#8a5a35`, `#efe3cf`, `#0b0907`) into a five-step OKLCH scale for the accent (lightness 85%, 75%, 66.5%, 51.2%, 35%, same hue and similar chroma). Check the contrast of each step against `--bg` and `--ink`, and mark which steps are safe for body text.
6. Build a navbar with Flexbox: a logo on the left, three links in the middle, and a button pushed to the right with an auto margin. Make it wrap neatly on a 320 px screen.
7. Build a donor row with an avatar, a very long name and a "Call" button. Make the name truncate with an ellipsis. Show that it fails without `min-width: 0`, then fix it.
8. Build a dashboard with Grid named areas: header, sidebar, main and footer. Below 48rem, stack everything in one column with the sidebar after main. Do it by changing only `grid-template-areas` and `grid-template-columns`.
9. Create a card grid with `auto-fill` and another with `auto-fit`, each with only two cards, on a wide screen. Describe and screenshot the difference.
10. Reproduce the "z-index does not work" bug: a dropdown with `z-index: 9999` inside a header with `position: relative; z-index: 1`, overlapped by a sibling with `z-index: 2`. Then fix it in two different ways and explain each.
11. Add a dark theme to any page with custom properties, following the OS setting by default and overridden by a toggle button that saves the choice in `localStorage`. Make sure there is no white flash on reload.
12. Make a donor card component that is vertical by default and horizontal when its container is at least 28rem wide, using a container query. Place the same card in a narrow sidebar and a wide main column on the same page.
13. Build a hover effect for a card that lifts it by 4 px and adds a shadow, with a transition. Then animate it a second way using `top` instead of `translate`, record both in the DevTools Performance panel, and compare the layout work. Make both respect `prefers-reduced-motion`.
14. Rebuild the `.request-card` from section 12.21 as a React component with a CSS Module (`RequestCard.module.css`) in a Next.js project, keeping the container query and the `:has()` chip styles. Inspect the generated class names in the browser.

## Interview questions

> **Interview:** How does the CSS cascade decide which rule applies?

When several declarations set the same property on the same element, the browser compares them in a fixed order and stops at the first difference. First it considers origin and importance: for normal declarations, author styles beat user styles, which beat the browser's defaults, and `!important` reverses that order and beats normal declarations. Then inline `style` attributes beat selector-based rules. Then cascade layers: for normal declarations, later layers beat earlier ones and unlayered styles beat all layers. Then specificity: a selector with more IDs wins, then more classes, attributes and pseudo-classes, then more type selectors and pseudo-elements. Finally, if everything is equal, the declaration that appears last wins. Inheritance only applies when no declaration targets the element at all.

> **Interview:** How is specificity calculated?

Specificity is a three-part score, often written (A, B, C). A counts ID selectors; B counts class selectors, attribute selectors and pseudo-classes; C counts type selectors and pseudo-elements. The universal selector and combinators count nothing. Scores are compared from left to right, so one ID beats any number of classes. `:is()` and `:not()` take the specificity of their most specific argument, while `:where()` always contributes zero, which is useful for defaults that should be easy to override. Inline styles beat any selector, and `!important` sits in a separate, higher-priority group altogether.

> **Interview:** Explain the box model and `box-sizing`.

Every element is rendered as a box made of the content area, padding around it, a border, and margin outside the border. By default, `box-sizing: content-box`, `width` and `height` apply only to the content, so padding and border are added on top and the element ends up larger than the width you set. With `box-sizing: border-box`, `width` and `height` include padding and border, and the content shrinks to fit, which matches how designers specify sizes. Most projects set `border-box` on every element in their reset.

> **Interview:** When would you use Flexbox and when Grid?

Flexbox is a one-dimensional, content-driven layout: items are placed along one axis, their content and flex values determine their sizes, and lines can wrap but do not align with each other. It suits components such as navbars, toolbars, button groups, tag lists and the inside of a card. Grid is two-dimensional and layout-driven: the container defines rows and columns, and items are placed into them so they align both horizontally and vertically. It suits page layouts, dashboards, card grids and forms. In practice I use Grid for the page structure and Flexbox inside components, and both support `gap`.

> **Interview:** Why might `z-index: 9999` not bring an element to the front?

There are two common reasons. First, `z-index` only affects positioned elements and flex or grid items, so on a static block it does nothing. Second, and more often, the element is inside a stacking context created by an ancestor, for example one with `position: relative` and a `z-index`, or with `opacity` less than 1, a `transform`, a `filter` or `isolation: isolate`. Z-index values only compete within the same stacking context, so the whole ancestor group is layered by the ancestor's own z-index, and 9999 inside it cannot rise above a sibling of that ancestor. The fix is to raise the ancestor, remove the property that created the context, or render the element elsewhere, such as through a portal or in the top layer with a native `dialog`.

> **Interview:** What is the difference between media queries and container queries?

Media queries test the viewport and device or user features, such as width, orientation, `prefers-color-scheme` and `prefers-reduced-motion`, so they suit page-level decisions like how many columns the layout has. Container queries test the size of an ancestor that has been declared a container with `container-type`, so a component can adapt to the space it actually has, whether it is placed in a narrow sidebar or a wide main area. Container queries make components truly reusable, while media queries remain the right tool for global layout and user preferences.

> **Interview:** Which CSS properties are cheap to animate, and why?

`transform` (including the individual `translate`, `scale` and `rotate` properties) and `opacity` are the cheapest, because changing them does not affect layout or require repainting the element's pixels. The browser can promote the element to its own compositor layer and animate it on the compositor, often on the GPU, even while the main thread is busy. Properties such as `width`, `height`, `top`, `left`, `margin` and `padding` trigger layout, followed by paint and composite, for potentially many elements every frame, which causes dropped frames. Colours and shadows avoid layout but still need repainting.

> **Interview:** How do you implement dark mode in CSS?

I define design tokens as custom properties on `:root`, for example `--bg`, `--ink` and `--accent`, and make every rule use them. I provide a second set of values inside `@media (prefers-color-scheme: dark)`, so the theme follows the operating system, and set `color-scheme: light dark` so native controls and scrollbars match. To let users override it, I set a `data-theme` attribute on the `html` element with selectors such as `:root[data-theme="dark"]`, store the choice in `localStorage` or a cookie, and apply it before first paint with a small inline script or server rendering, to avoid a flash of the wrong theme. I also check contrast in both themes, because a colour that passes on dark often fails on light.

> **Interview:** What is `:has()` and why was it such a big addition?

`:has()` is a relational pseudo-class that matches an element if the selector list inside it matches something relative to it, usually a descendant, as in `.card:has(img)`, or a following sibling, as in `h2:has(+ p)`. For most of CSS's history, selectors could only look down and forward from the element being styled, so styling a parent based on its children, or a label based on the state of an input inside it, required JavaScript to toggle classes. With `:has()`, state that already exists in the HTML, such as `:checked`, `:user-invalid` or `[open]`, can directly drive styles on ancestors, which reduces JavaScript and keeps native, accessible controls as the single source of truth.
