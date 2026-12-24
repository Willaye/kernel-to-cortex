# Chapter 11: HTML

Every web page you have ever opened, from Google's search box to your own portfolio, starts as a plain text file of HTML. React components, Next.js pages and Tailwind classes all end up as HTML in the browser. When a page is slow to appear, when a screen reader cannot find the "Search" button, when Google shows the wrong title for your site, or when Next.js prints a "hydration mismatch" error, the cause is very often the HTML underneath.

Many developers treat HTML as the easy part and rush past it to JavaScript. That is a mistake that shows in their work. A page built from the right elements is faster, works with a keyboard and a screen reader for free, ranks better in search engines, and needs far less JavaScript and CSS. A page built from a pile of `div` elements has to rebuild all of that by hand, and usually gets it wrong. Interviewers know this, which is why "What is semantic HTML?" and "What is the difference between `defer` and `async`?" are such common questions.

This chapter starts with the smallest piece, a single tag, and builds up to the full story of how a browser turns bytes into pixels. We finish by writing a complete, accessible, search-engine-ready medicine search page for Pillpoint, and then converting part of it to JSX for Next.js.

**What you will learn in this chapter**

- Where HTML came from and who maintains it today
- The structure of every HTML document, line by line
- Elements, tags, attributes and the rules for nesting them
- What the DOM is and how it differs from the HTML you wrote
- Text elements, and why `strong` is not the same as `b`
- Semantic HTML: `header`, `nav`, `main`, `section`, `article`, `aside` and `footer`
- Links, and when to use a link and when to use a button
- Images done properly: `alt`, `srcset`, `sizes`, lazy loading and modern formats
- Lists and tables, used for the right jobs
- Forms in depth: every input type, labels, validation and how data is sent
- Video, audio and iframes
- The `head`: meta tags, Open Graph, canonical URLs and structured data for SEO
- Accessibility: landmarks, focus, keyboard use and ARIA
- How the browser parses HTML and the critical rendering path
- `defer`, `async` and module scripts, and resource hints
- How JSX in React differs from HTML

> **Analogy:** Throughout this chapter, a web page is **a building**. HTML is the **structure**: the walls, rooms, doors, windows and signs that say "Exit" and "Reception". CSS (Chapter 12) is the **paint, furniture and lighting**. JavaScript (Chapter 14) is the **electricity and lifts** that make things move. A building with good structure is usable even before it is painted. A building with no real rooms, just one huge hall with curtains hung everywhere, is confusing for everyone, and impossible for a visitor who cannot see the curtains.

## 11.1 What HTML is

**HTML** stands for **HyperText Markup Language**.

- **HyperText** means text that contains links to other text. You click a link and jump to another document.
- **Markup** means you take ordinary text and *mark* parts of it with labels that say what they are: "this is a heading", "this is a list", "this is a link".
- **Language** here means a set of agreed labels and rules, not a programming language.

> **Key idea:** HTML is not a programming language. It has no variables, no loops and no `if`. It **describes the structure and meaning** of content. The browser reads that description and decides how to display it. This is why HTML is called **declarative** (Chapter 1): you say *what* something is, not *how* to draw it.

> **The problem it solved:** In 1989, **Tim Berners-Lee**, a scientist at CERN in Switzerland, saw that researchers had documents spread across many incompatible computers with no easy way to link one to another. He proposed a system of linked documents and, by the end of 1990, had written the first web browser, the first web server and the first version of HTML. HTML borrowed the idea of angle-bracket tags from **SGML**, an older document markup standard, but kept it small and simple so that anyone could write a page by hand. In 1991 he published a list of about 18 tags. Those simple tags, plus the URL and HTTP (Chapter 2), became the World Wide Web.

### A short history of the standard

The history explains why HTML is so forgiving and why some old habits still appear in tutorials.

| Period | What happened | Why it matters to you |
|---|---|---|
| Early 1990s | HTML grows quickly; HTML 2.0 is published as an IETF standard in 1995 | The basic tags you still use (`p`, `a`, `ul`, `form`) date from here |
| Mid to late 1990s | The **browser wars**: Netscape and Internet Explorer add their own tags (`blink`, `marquee`, `font`) to win users | Pages worked in one browser and broke in the other |
| 1997–1999 | The **W3C** (World Wide Web Consortium, founded by Berners-Lee in 1994) publishes HTML 3.2 and HTML 4.01 | Presentation tags such as `font` are deprecated; CSS is meant to do styling |
| 2000s | **XHTML**: HTML rewritten with strict XML rules; one syntax error could stop the whole page | Explains old code with `<br />` and lowercase-only rules |
| 2004 | Apple, Mozilla and Opera form the **WHATWG** (Web Hypertext Application Technology Working Group) to evolve HTML for web *applications* instead of strict XML | Their work became **HTML5** |
| 2014 | HTML5 becomes a W3C Recommendation | Brought `video`, `audio`, `canvas`, semantic elements, new input types and a precise parsing algorithm |
| 2019 onwards | W3C and WHATWG agree that the WHATWG **HTML Living Standard** is the single official HTML | There is no "HTML6". HTML is updated continuously |

> **Difference:** **HTML5 vs the HTML Living Standard.** "HTML5" was a version name and a marketing term for a large bundle of new features. Today the official specification is simply **HTML**, a living document at `html.spec.whatwg.org` that changes whenever browsers agree on something new. When people say "HTML5" now, they usually just mean modern HTML.

> **Tip:** When you want to know exactly how an element behaves, read **MDN Web Docs** (developer.mozilla.org). It is written for developers, has examples and shows browser support tables. The WHATWG specification is the final authority, but it is written for browser makers.

> **In one line:** HTML is a markup language that labels content with its meaning, and the browser turns those labels into a page.

## 11.2 Your first HTML document

Create a folder and a file:

```bash
mkdir -p ~/code/html-practice && cd ~/code/html-practice
touch index.html
code .                         # open the folder in VS Code
```

Type this into `index.html`. Every line is explained below.

```html
<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>BloodBridge: find blood donors near you</title>
  </head>
  <body>
    <h1>BloodBridge</h1>
    <p>Find a matching blood donor within 10 km.</p>
  </body>
</html>
```

| Line | What it does |
|---|---|
| `<!doctype html>` | Tells the browser to use **standards mode**, the modern, correct rendering rules. It is not a tag; it is a declaration. Case does not matter. |
| `<html lang="en">` | The **root element** that contains everything. `lang` tells screen readers which voice and pronunciation to use, helps translation tools and helps search engines. Use `lang="ur"` for an Urdu page. |
| `<head>` | Information **about** the page that is mostly not shown: title, character encoding, links to CSS, meta tags for search engines. |
| `<meta charset="utf-8" />` | The character encoding (Chapter 1). Put it first in the `head`; the browser must know the encoding before it reads any text. |
| `<meta name="viewport" ...>` | Tells mobile browsers to use the real device width instead of pretending to be a 980-pixel desktop screen and zooming out. Without it, your responsive CSS does not work on phones. |
| `<title>` | The text shown in the browser tab, in bookmarks and as the blue link in Google results. Every page needs a unique, descriptive title. |
| `<body>` | Everything the user sees and interacts with. |
| `<h1>` | The main heading of the page. |
| `<p>` | A paragraph. |

> **Common mistake:** Leaving out `<!doctype html>`. The page still appears, but the browser switches to **quirks mode**, which imitates bugs from browsers of the late 1990s so that very old pages keep working. In quirks mode, the CSS box model, table sizing and some layout rules behave differently, and you will chase "CSS bugs" that are really a missing first line.

### Opening the page

There are three ways to view it, from simplest to most professional:

```bash
# 1. Open the file directly (the URL starts with file://)
xdg-open index.html            # Linux; on macOS use: open index.html

# 2. Serve the folder over HTTP (closer to a real website)
npx serve .                    # then open the http://localhost:3000 address it prints
python3 -m http.server 8000    # or this, using Python: http://localhost:8000

# 3. In VS Code, install the "Live Server" extension and click "Go Live";
#    the page reloads every time you save
```

> **Difference:** **`file://` vs `http://localhost`.** Opening a file directly uses the `file://` protocol. Some features behave differently or are blocked there: JavaScript modules, `fetch` of local files and some security features. Serving the folder with a small HTTP server makes the page behave like a real website. Use a server as soon as you add JavaScript.

> **Tip:** In VS Code, type `!` in an empty `.html` file and press Tab. The built-in **Emmet** tool writes the whole starting document for you. Emmet also expands shortcuts: `ul>li*3` becomes a list with three items, and `nav>a.link*4` becomes a `nav` with four links that have the class `link`.

> **In one line:** Every HTML page is a doctype, then an `html` element containing a `head` (information about the page) and a `body` (what the user sees).

## 11.3 Elements, tags and attributes

### The anatomy of an element

```text
  opening tag            content          closing tag
 ┌──────────────────┐ ┌──────────────┐ ┌────┐
 <a href="/donors"   >Find donors     </a>
  │  └──┬─┘ └───┬──┘
  │   attribute value
  │   name
  element name

 └───────────────────────────────────────────┘
                  the whole element
```

- A **tag** is the text in angle brackets: `<a ...>` is an opening tag, `</a>` is a closing tag.
- An **element** is the whole thing: opening tag, content and closing tag. It becomes one object in the page.
- An **attribute** is extra information inside the opening tag, written as `name="value"`.

> **Difference:** **tag vs element.** A tag is a piece of *text* in the source file. An element is the *thing* that tag creates in the page. You write two tags, `<p>` and `</p>`, to create one paragraph element. People say "the p tag" casually, and that is fine in conversation, but in debugging the difference matters: the browser can create elements even when you did not write the tags (section 11.4).

### Void elements

Some elements have no content and therefore no closing tag. They are called **void elements**: `br`, `hr`, `img`, `input`, `meta`, `link`, `source`, `track`, `wbr`, `area`, `base`, `col` and `embed`.

```html
<img src="/logo.svg" alt="BloodBridge" />
<input type="email" name="email" />
<br>
```

The `/` before `>` in `<br />` is optional in HTML. It is ignored by the browser. Many teams keep it because JSX requires it and Prettier adds it.

> **Common mistake:** Writing a "self-closing" non-void element, such as `<div />` or `<script src="app.js" />`. In HTML (not JSX), the `/` is ignored, so `<div />` is just an **opening** tag, and everything after it ends up inside that `div` until the browser decides to close it. A `<script />` written this way swallows the rest of the page as script content. Only void elements can be written without a closing tag.

### Nesting

Elements go inside other elements. They must close in the reverse order they opened, like brackets in maths.

```html
<!-- Correct: em opens inside p and closes inside p -->
<p>Donors must wait <em>90 days</em> between donations.</p>

<!-- Wrong: the tags overlap -->
<p>Donors must wait <em>90 days</p></em>
```

Some elements may only contain certain other elements. A `ul` may contain only `li` (and script-supporting elements). A `p` may not contain block-like elements such as `div`, `ul` or another `p`. An `a` may not contain another `a` or a `button`. These rules come from **content models** in the specification, and breaking them causes surprising results (section 11.4 and 11.18).

### Attributes

```html
<input type="checkbox" name="available" checked />
<a href="https://bloodbridge.pk" target="_blank" rel="noopener">BloodBridge</a>
<p class="note warning" id="cooldown-note" data-days="90">You can donate again soon.</p>
```

Rules for attributes:

- Write names in lowercase. Values usually go in double quotes. Quotes are optional for simple values, but always using them avoids bugs.
- **Boolean attributes** are true when present and false when absent: `checked`, `disabled`, `required`, `hidden`, `readonly`, `multiple`, `autofocus`. `disabled="false"` still **disables** the element, because the attribute is present.
- An element can have many classes, separated by spaces, but only one `id`.

> **Common mistake:** Writing `<button disabled="false">` and expecting an enabled button. For boolean attributes, the value does not matter; only presence matters. Remove the attribute to make it false. In React you write `disabled={false}`, and React removes the attribute for you.

### Global attributes

These attributes work on every element:

| Attribute | Purpose | Example |
|---|---|---|
| `id` | A unique name in the page; used by links (`#id`), labels, CSS and JavaScript | `id="search"` |
| `class` | One or more names for styling and selection; can repeat across elements | `class="card urgent"` |
| `style` | Inline CSS for this element only (prefer stylesheets) | `style="color: red"` |
| `title` | A tooltip on hover. Not reliable for touch or screen-reader users, so never put important information only here | `title="Last updated today"` |
| `lang` | The language of this element's content | `lang="ur"` |
| `dir` | Text direction: `ltr`, `rtl` or `auto` | `dir="rtl"` for Urdu |
| `hidden` | Hides the element completely (from sight and from screen readers) | `hidden` |
| `tabindex` | Controls keyboard focus (section 11.15) | `tabindex="0"` |
| `data-*` | Your own custom data for JavaScript or CSS | `data-donor-id="42"` |
| `aria-*` and `role` | Accessibility information (section 11.15) | `aria-label="Close"` |
| `contenteditable` | Makes the content editable by the user | `contenteditable="true"` |
| `inert` | Makes an element and its children non-interactive and hidden from assistive technology | `inert` |

> **Difference:** **`id` vs `class`.** An `id` must be **unique** in the page and identifies exactly one element, like a national ID card number. A `class` is a **label** that many elements can share, like a job title. Use `id` for things that must be found exactly (a link target, a `label` pointing to an input). Use `class` for styling groups of elements. In CSS, an `id` selector is far more specific than a class (Chapter 12), which is one reason teams avoid styling by `id`.

```html
<ul>
  <li data-donor-id="17" data-blood-group="O+">Ayesha, 2.1 km away</li>
  <li data-donor-id="23" data-blood-group="O+">Bilal, 4.8 km away</li>
</ul>

<script>
  // data-* attributes become properties of element.dataset, in camelCase
  const first = document.querySelector("li");
  console.log(first.dataset.donorId);      // "17" (always a string)
  console.log(first.dataset.bloodGroup);   // "O+"
</script>
```

### Comments, special characters and whitespace

```html
<!-- This is a comment. The browser ignores it, but anyone can read it with "View source". -->

<p>Use &lt;main&gt; once per page.</p>          <!-- shows: Use <main> once per page. -->
<p>Prices &amp; stock</p>                        <!-- shows: Prices & stock -->
<p>Rs&nbsp;1,250</p>                             <!-- a non-breaking space: never splits -->
<p>&copy; 2026 Pillpoint</p>                     <!-- © -->
```

Characters with special meaning (`<`, `>`, `&`, and `"` inside attribute values) are written as **character references**, also called *entities*. Because your file is UTF-8, you can type most other characters (such as `©`, `ا` or `😀`) directly.

> **Warning:** HTML comments are sent to every visitor. Never put passwords, internal URLs, API keys or "TODO: fix this security hole" in an HTML comment.

**Whitespace collapses.** In normal text, any run of spaces, tabs and new lines is shown as a **single space**. This lets you indent your HTML freely. To keep the exact spacing (for code or poetry), use `pre` (section 11.5) or CSS `white-space`.

```html
<p>These     words
   are     on    one line with single spaces.</p>
```

### Block and inline

By default, elements display in one of two main ways:

| | Block elements | Inline elements |
|---|---|---|
| Layout | Start on a new line and take the full available width | Sit inside a line of text, only as wide as their content |
| Examples | `div`, `p`, `h1`–`h6`, `ul`, `li`, `section`, `form`, `table` | `span`, `a`, `strong`, `em`, `code`, `img`, `input`, `label` |
| Width and height | Can be set with CSS | Ignored for most inline elements (images and inputs are exceptions) |

> **Note:** "Block" and "inline" are really **CSS display values** that browsers apply by default, not HTML rules. Modern HTML describes elements with **content categories** instead (flow content, phrasing content, interactive content and so on). For everyday work, "block vs inline" is a useful simplification. You can change any element's display with CSS (Chapter 12) without changing its meaning.

> **In one line:** An element is an opening tag, content and a closing tag; attributes add information; and elements nest inside each other like brackets.

## 11.4 The DOM: the page as a tree

When the browser reads your HTML, it does not keep it as text. It builds a tree of objects in memory called the **DOM** (Document Object Model). JavaScript, CSS and screen readers all work with this tree, not with your file.

```html
<!doctype html>
<html lang="en">
  <head><title>Donors</title></head>
  <body>
    <h1>Donors</h1>
    <ul>
      <li>Ayesha</li>
      <li>Bilal</li>
    </ul>
  </body>
</html>
```

```text
document
└── html  (lang="en")
    ├── head
    │   └── title
    │       └── "Donors"            ← a text node
    └── body
        ├── h1
        │   └── "Donors"
        └── ul
            ├── li
            │   └── "Ayesha"
            └── li
                └── "Bilal"
```

Each box in the tree is a **node**. The main kinds are:

| Node type | What it is |
|---|---|
| **Document** | The root of the whole tree (`document` in JavaScript) |
| **Element** | One element, such as `ul` or `li` |
| **Text** | The text inside an element (including whitespace between tags) |
| **Comment** | An HTML comment |

Family words describe positions in the tree. The `ul` is the **parent** of each `li`. The two `li` elements are **siblings**. Both are **children** of `ul` and **descendants** of `body`. CSS selectors (Chapter 12) use exactly these relationships.

> **The problem it solved:** In the late 1990s, Netscape and Internet Explorer each exposed the page to JavaScript in a different way (often called "DOM Level 0" and the two companies' "Dynamic HTML" models). Code that changed a page worked in one browser and failed in the other. The W3C published the **DOM Level 1** specification in 1998: one standard, language-independent model of a document as a tree of nodes with standard methods. Today the DOM is maintained by the WHATWG as the **DOM Living Standard**.

### HTML is forgiving: the browser repairs your mistakes

The HTML parsing algorithm (section 11.16) never stops with an error. It always produces a tree, even from broken markup. This is helpful for users and dangerous for developers, because the tree may not be what you wrote.

```html
<!-- What you wrote -->
<p>Available donors:
  <div>Ayesha</div>
</p>
```

```text
What the browser builds:

body
├── p
│   └── "Available donors:"
├── div
│   └── "Ayesha"
└── p          ← an extra, empty paragraph created from the stray </p>
```

A `p` cannot contain a `div`, so the browser **closes the paragraph automatically** when it sees `<div>`. The later `</p>` has no open paragraph to close, so the browser creates a new, empty one.

> **Real-world example:** In your portfolio (Next.js 15, React 19), a component that renders a `div` inside a `p`, for example a `<p>` that wraps a `<Card />` component returning a `div`, causes a **hydration error**. The server sends the HTML, the browser repairs it into a different tree, and when React compares that tree with what it expected, they no longer match. The fix is to use valid nesting, for example change the outer `p` to a `div`.

> **Try it:** Open any page, press **F12** (or Ctrl+Shift+I) and look at the **Elements** panel in Chrome DevTools. This is the live DOM, not the source. Now press **Ctrl+U** to see the original HTML source. Compare them on a React or Next.js site: the source may be short, while the Elements panel shows the full tree built by JavaScript.

> **Difference:** **HTML source vs DOM.** The HTML source is the text the server sent, which "View source" shows. The DOM is the live tree in memory: it includes repairs the parser made and every change JavaScript made since the page loaded. DevTools' Elements panel shows the DOM. Search engines and link previews often read the source; users see the DOM.

### Working with the DOM from JavaScript

You will study the DOM API in Chapter 14. Here is a taste, so you can see how HTML and JavaScript meet:

```html
<button id="load" type="button">Show donor count</button>
<p id="count"></p>

<script>
  const button = document.getElementById("load");      // find one element by id
  const output = document.querySelector("#count");      // the same, with a CSS selector

  button.addEventListener("click", () => {
    const items = document.querySelectorAll("li");       // all matching elements
    output.textContent = `${items.length} donors found`; // change the text node
  });
</script>
```

> **Difference:** **attribute vs property.** An **attribute** is written in the HTML: `<input value="Ali">`. A **property** is a field on the JavaScript object the browser created: `input.value`. The attribute is the *starting* value. When the user types "Sara", `input.value` becomes `"Sara"`, but `input.getAttribute("value")` is still `"Ali"`. Most attributes have a matching property, but the names can differ: the `class` attribute is the `className` property, and the `for` attribute is the `htmlFor` property. React uses the property names, which is why JSX has `className` and `htmlFor` (section 11.18).

> **In one line:** The browser turns HTML text into the DOM, a live tree of node objects that JavaScript, CSS and assistive technology all work with.

## 11.5 Text: headings, paragraphs and inline meaning

### Headings

HTML has six heading levels, `h1` to `h6`. They form an **outline** of the page, like the table of contents of a book.

```html
<h1>Pillpoint</h1>                         <!-- the page's main topic: one per page -->
  <h2>Search medicines</h2>
  <h2>Pharmacies near you</h2>
    <h3>Open now</h3>
    <h3>Open 24 hours</h3>
  <h2>How Pillpoint works</h2>
```

(The indentation is only for reading; the browser ignores it.)

Rules that professionals follow:

- Use **one `h1`** per page that says what the page is about.
- **Do not skip levels** going down: an `h2` section contains `h3`s, not `h5`s.
- Choose the heading level by **position in the outline**, never by size. If you want a smaller `h2`, change its size in CSS.

> **Real-world example:** Screen-reader users often navigate by headings. In NVDA or VoiceOver they press a key (H in NVDA) to jump from heading to heading, or open a list of all headings, much like skimming a newspaper. On a Pillpoint results page with a clear outline, a blind user jumps straight to "Open now". On a page where every title is a styled `div`, there are no headings to jump to, so the user must listen to the whole page from the top.

> **Common mistake:** Picking `h4` because "it looks the right size", or using a heading for text that is not a heading (such as a big price). This breaks the outline for search engines and screen readers. Headings are for structure; CSS is for size.

### Paragraphs and line breaks

```html
<p>BloodBridge matches donors within 10 km of the request.</p>
<p>A donor can give blood again 90 days after the last donation.</p>

<address>
  Pillpoint Pharmacy<br>
  GT Road, Gujrat<br>
  Pakistan
</address>

<hr>   <!-- a thematic break: a change of topic between paragraphs -->
```

Use `br` only when the line break is part of the content, such as in an address or a poem. Never use several `br` elements to create space; that is CSS's job (`margin`).

### Inline elements that add meaning

| Element | Meaning | Typical display |
|---|---|---|
| `strong` | **Strong importance**, seriousness or urgency | Bold |
| `em` | **Stress emphasis** that changes the meaning of a sentence | Italic |
| `b` | Draws attention without extra importance (keywords, product names) | Bold |
| `i` | A different voice: technical terms, foreign words, thoughts | Italic |
| `mark` | Highlighted because it is relevant right now (search matches) | Yellow background |
| `small` | Side comments and fine print (legal text, copyright) | Smaller text |
| `code` | A piece of computer code | Monospace |
| `kbd` | Keyboard input the user should type | Monospace |
| `samp` | Sample output from a program | Monospace |
| `abbr` | An abbreviation, with its full form in `title` | Dotted underline in some browsers |
| `time` | A date or time, with a machine-readable `datetime` | Normal |
| `q` | A short inline quotation (adds quote marks) | "Quoted" |
| `cite` | The title of a work (a book, a film, a paper) | Italic |
| `sub` / `sup` | Subscript / superscript | H₂O, x² |
| `del` / `ins` | Removed / added text | Strikethrough / underline |
| `s` | Text that is no longer accurate (an old price) | Strikethrough |
| `span` | No meaning at all; a hook for CSS or JavaScript | Normal |

```html
<p><strong>Warning:</strong> do not take this medicine with alcohol.</p>
<p>I said the donor was <em>available</em>, not that she had confirmed.</p>
<p>Search results for <mark>paracetamol</mark> in Gujrat.</p>
<p>Press <kbd>Ctrl</kbd> + <kbd>K</kbd> to search.</p>
<p>Run <code>npm run dev</code> to start the server.</p>
<p>Last donation: <time datetime="2026-08-01">1 August 2026</time>.</p>
<p>The <abbr title="World Health Organization">WHO</abbr> recommends regular donors.</p>
<p>Price: <s>Rs 450</s> Rs 390</p>
<p><small>Prices are updated by each pharmacy and may change.</small></p>
```

> **Difference:** **`strong` vs `b`, and `em` vs `i`.** `strong` and `em` carry **meaning**: importance and stress. Some screen readers and search engines treat that meaning as real information. `b` and `i` only mark text as *different* without saying it is more important. All four look similar by default, which is why the difference is easy to forget. Ask: "If I read this sentence aloud, would I say this word with more force?" If yes, use `strong` or `em`.

> **Tip:** The `time` element with a `datetime` attribute lets you show a friendly date ("yesterday", "1 August 2026") to humans while giving machines an exact ISO 8601 value (`2026-08-01T14:30:00+05:00`). Search engines, browser extensions and your own JavaScript can read the exact value.

### Quotations and code blocks

```html
<blockquote cite="https://www.who.int/">
  <p>Blood is the most precious gift that anyone can give to another person.</p>
</blockquote>

<pre><code>npx create-next-app@latest pillpoint-web
cd pillpoint-web
npm run dev</code></pre>
```

`pre` keeps every space and line break exactly as written and uses a monospace font. Put `code` inside it to say the content is code.

### Text direction and Urdu

Urdu and Arabic are written right to left. Set `lang` and `dir` so the browser lays out text and punctuation correctly, and screen readers use the right voice.

```html
<!-- A whole page in Urdu -->
<html lang="ur" dir="rtl">

<!-- A single Urdu sentence inside an English page -->
<p lang="ur" dir="rtl">یہ پیغام ایک فراڈ ہو سکتا ہے۔</p>

<!-- User-generated text whose direction you do not know in advance -->
<p><bdi>یوسف</bdi> sent you a message.</p>
```

> **Real-world example:** ScamShield AI shows a verdict for scam messages in Urdu and English. On its web dashboard, each explanation is wrapped in an element with the right `lang` and `dir="auto"`. With `dir="auto"`, the browser looks at the first strong character of the text and chooses left-to-right or right-to-left by itself, so mixed English and Urdu messages display correctly without extra code. `bdi` (bidirectional isolation) stops a user's Urdu name from scrambling the surrounding English punctuation.

> **In one line:** Choose text elements for what the text *means*, headings for the outline, and leave its appearance to CSS.

## 11.6 Semantic HTML and page structure

**Semantic** means "related to meaning". **Semantic HTML** means using the element whose meaning matches the content: a `nav` for navigation, a `button` for a button, an `article` for an article.

> **The problem it solved:** Before HTML5, there were no elements for common page parts such as a header or a navigation menu. Developers built everything from `div` elements with class names: `<div class="header">`, `<div id="nav">`, `<div class="footer">`. This became known as **"div soup"**. To a browser, a search engine or a screen reader, every `div` means nothing at all, so none of them could tell the menu from the main article. In the mid-2000s, researchers studied class names across millions of pages and found the same names again and again: `header`, `nav`, `footer`, `content`, `sidebar`. HTML5 turned those common patterns into real elements with real meaning.

### The landmark elements

```html
<body>
  <header>
    <a href="/">Pillpoint</a>
    <nav aria-label="Main">
      <ul>
        <li><a href="/search">Search</a></li>
        <li><a href="/pharmacies">Pharmacies</a></li>
        <li><a href="/about">About</a></li>
      </ul>
    </nav>
  </header>

  <main>
    <h1>Find a medicine near you</h1>

    <section aria-labelledby="results-title">
      <h2 id="results-title">Results</h2>
      <article>
        <h3>Al-Shifa Pharmacy</h3>
        <p>Panadol 500 mg in stock. 1.2 km away.</p>
      </article>
    </section>

    <aside aria-label="Health tip">
      <p>Always check the expiry date on the box.</p>
    </aside>
  </main>

  <footer>
    <p><small>&copy; 2026 Pillpoint</small></p>
  </footer>
</body>
```

```text
┌──────────────────────────────────────────────┐
│ header    logo, site name                    │
│   nav     main menu                          │
├──────────────────────────────────────────────┤
│ main      the unique content of THIS page    │
│ ┌──────────────────────────┐ ┌─────────────┐ │
│ │ section  "Results"       │ │ aside       │ │
│ │ ┌──────────────────────┐ │ │ related     │ │
│ │ │ article  one result  │ │ │ content     │ │
│ │ └──────────────────────┘ │ │             │ │
│ └──────────────────────────┘ └─────────────┘ │
├──────────────────────────────────────────────┤
│ footer    copyright, contact, links          │
└──────────────────────────────────────────────┘
```

| Element | Meaning | Rules and tips |
|---|---|---|
| `header` | Introductory content for the page or for a section: logo, title, search | Can appear more than once: the page header and an `article`'s header |
| `nav` | A block of **major** navigation links | Not every group of links; use it for main menus, breadcrumbs, table of contents. Label several `nav`s with `aria-label` |
| `main` | The **dominant, unique** content of the page | Only **one** visible `main` per page. Not inside `header`, `nav`, `aside` or `footer` |
| `section` | A thematic group of content, normally **with a heading** | If you cannot think of a heading for it, it is probably a `div` |
| `article` | A **self-contained** piece that makes sense on its own: a blog post, a product card, a comment, a donor card | Ask: "Could this be shared or syndicated alone?" |
| `aside` | Content **related but separate** from the main content: tips, related links, ads | A sidebar is the classic example |
| `footer` | Closing content for the page or a section: copyright, contact, author | Like `header`, can belong to an `article` |
| `figure` / `figcaption` | Self-contained media (image, chart, code sample) with an optional caption | The caption describes the figure |
| `address` | Contact information for the page or article author | Not for any postal address in the text |
| `search` | A container for a search or filter feature | A recent element; supported in current major browsers |
| `div` | **No meaning.** A generic box for styling or layout | Use when nothing else fits |

> **Difference:** **`section` vs `article` vs `div`.** An `article` is complete on its own: you could put it on another site and it would still make sense (a donor card, a news item). A `section` is one part of something bigger, grouped by topic, and usually starts with a heading ("Results", "Pricing"). A `div` has no meaning and exists only so that CSS or JavaScript has something to hold. When unsure, ask in this order: is it self-contained (`article`)? Is it a themed part with a heading (`section`)? Otherwise, `div`.

> **Difference:** **`div` vs `span`.** Both have no meaning. A `div` is a **block-level** generic container; a `span` is an **inline** generic container used inside a line of text. Use a `span` to style one word; use a `div` to wrap a group of elements for layout.

### Why semantics matter in practice

1. **Accessibility.** Screen readers announce landmarks ("main", "navigation", "banner") and let users jump between them (section 11.15). A `header` at the top level of the page is exposed as the **banner** landmark, `footer` as **contentinfo**, `nav` as **navigation**, `main` as **main**, and `aside` as **complementary**.
2. **Search engines.** Google and others use structure to understand what the main content is and what is navigation or boilerplate.
3. **Free behaviour.** Real elements come with built-in features: a `button` is focusable and works with Enter and Space, a `details` element opens and closes without JavaScript, a `form` submits on Enter.
4. **Readable code.** A teammate who sees `<nav>` knows what it is instantly. `<div class="nv-wrp">` needs explaining.
5. **Reader modes and other tools.** Browser reader views, translation tools and link-preview generators find the main content more reliably.

> **Common mistake:** Replacing every `div` with `section` "to be semantic". A `section` with no heading and no clear topic is just a `div` with a misleading name, and some screen readers announce it as a region if it has a label. Semantic HTML means **accurate** elements, not **fancy** elements. A layout wrapper that only exists for CSS Grid should stay a `div`.

> **Real-world example:** Your portfolio README promises "semantic landmarks, one H1 with an accessible name". In the Next.js code, that means the root layout renders the `header` and `footer` once, each page renders exactly one `main` containing exactly one `h1`, and each home-page part (Services, Projects, FAQ, Contact) is a `section` with its own `h2` and an `id` such as `id="projects"`, so the navigation links can point to `#projects`.

> **In one line:** Semantic HTML means choosing the element that describes the content's role, which gives you accessibility, SEO and built-in behaviour for free.

> **Looking ahead:** A new kind of visitor is starting to read web pages: AI agents that browse, fill in forms and click buttons on a user's behalf. Several AI companies and browser makers have already released early versions of such agents. Many of them work out what a page contains from its DOM and accessibility tree, the same structure a screen reader uses. Expect pages built from clear landmarks, real headings, labelled controls and real buttons to work better with these tools than pages built from anonymous `div` elements. What to learn now: semantic HTML and accessible names, because the same habits that help screen-reader users are likely to help software agents too.

## 11.7 Links

The `a` (anchor) element creates a **hyperlink**, the feature that made the web a web.

```html
<a href="https://pillpoint.pk/search">Search medicines</a>
```

### Kinds of URL in `href`

| Kind | Example | Resolves to (on page `https://pillpoint.pk/pharmacies/12`) |
|---|---|---|
| **Absolute URL** | `https://bloodbridge.pk/donate` | Exactly that address, on any site |
| **Root-relative** | `/search` | `https://pillpoint.pk/search` |
| **Relative** | `stock` | `https://pillpoint.pk/pharmacies/stock` |
| **Parent-relative** | `../about` | `https://pillpoint.pk/about` |
| **Fragment** | `#hours` | The element with `id="hours"` on the current page |
| **Protocol-relative** | `//cdn.example.com/a.js` | Same protocol as the page; outdated, prefer `https://` |

> **Common mistake:** Using relative links like `href="about"` inside a site with nested URLs. They work on `/` and break on `/pharmacies/12`, because a relative path is resolved against the **current page's folder**. Inside your own site, prefer **root-relative** links (`/about`), which always start from the domain. In Next.js you use the `Link` component with root-relative paths (Chapter 17).

### Special links

```html
<!-- Jump to a part of the page (the element must have that id) -->
<a href="#faq">Read the FAQ</a>
<section id="faq">...</section>

<!-- Email, phone and SMS: open the matching app -->
<a href="mailto:hello@pillpoint.pk?subject=Stock%20question">Email us</a>
<a href="tel:+923001234567">Call +92 300 1234567</a>
<a href="sms:+923001234567">Send an SMS</a>

<!-- WhatsApp: a normal https link with the number in international format, digits only -->
<a href="https://wa.me/923001234567?text=Hello%2C%20I%20want%20a%20website">
  Chat on WhatsApp
</a>

<!-- Ask the browser to download instead of opening (same-origin files) -->
<a href="/reports/stock-2026-11.csv" download>Download stock report</a>

<!-- Open in a new tab -->
<a href="https://maps.google.com/?q=Gujrat" target="_blank" rel="noopener noreferrer">
  Open in Google Maps
</a>
```

Text in URLs must be **percent-encoded**: a space becomes `%20`, a comma `%2C`. In JavaScript, `encodeURIComponent("Hello, I want a website")` does this for you.

> **Real-world example:** Your portfolio's contact form has no backend. The primary button is a `https://wa.me/<number>?text=<brief>` link that is rebuilt on every keystroke, with the brief passed through `encodeURIComponent`. When the visitor clicks it, WhatsApp opens with the message already written. It is just an `a` element with a carefully built `href`, which is why it works on every phone and needs no server.

### `target="_blank"` and `rel`

`target="_blank"` opens the link in a new tab. `rel` describes the relationship between your page and the linked page:

| `rel` value | Meaning |
|---|---|
| `noopener` | The new tab gets no access to your page through `window.opener`. Prevents "reverse tabnabbing", where the new page redirects your tab to a fake login page |
| `noreferrer` | Do not send the `Referer` header (the linked site does not see which page linked to it). Also implies `noopener` |
| `nofollow` | Ask search engines not to pass ranking credit to the link |
| `sponsored` | The link is paid or an advertisement |
| `ugc` | The link is user-generated content (comments, forum posts) |

> **Note:** Modern browsers now treat `target="_blank"` as `rel="noopener"` by default. Writing `rel="noopener noreferrer"` is still a good habit: it states your intent, protects users of older browsers, and linters such as `eslint-plugin-react` warn when it is missing.

> **Tip:** Do not open your own pages in new tabs. It breaks the Back button and surprises users. Use `target="_blank"` mainly for external documents the user wants to keep alongside your page, such as a map or a PDF.

### Writing good link text

```html
<!-- Bad: meaningless out of context -->
<p>To see pharmacies that stock Panadol, <a href="/search?q=panadol">click here</a>.</p>

<!-- Good: the link text says where it goes -->
<p>See <a href="/search?q=panadol">pharmacies that stock Panadol</a>.</p>
```

Screen-reader users often pull up a list of every link on the page. A list of ten "click here" and "read more" links is useless. Search engines also use link text to understand the target page.

> **In one line:** A link takes the user to another place, so its `href` must be a real URL and its text must say where it goes.

## 11.8 Buttons vs links

This is one of the most important decisions in HTML, and one of the most often wrong.

```html
<!-- A link: goes somewhere -->
<a href="/donors/17">View Ayesha's profile</a>

<!-- A button: does something on this page -->
<button type="button" id="notify">Notify nearby donors</button>
```

> **Difference:** **link vs button.** A **link** (`a href`) **navigates**: it changes the URL and takes the user to another page or another part of the page. It can be opened in a new tab, bookmarked and copied. A **button** **performs an action**: submits a form, opens a menu, sends a request, toggles dark mode. The rule is simple: if it changes the URL, use a link; if it does something, use a button. Screen readers announce them differently ("link" vs "button"), and they respond to different keys: links activate with Enter, buttons with Enter **and** Space.

### The three button types

```html
<form action="/login" method="post">
  <input name="email" type="email" />
  <button>Log in</button>                     <!-- no type: defaults to "submit"! -->
  <button type="reset">Clear</button>          <!-- resets fields to starting values -->
  <button type="button">Show password</button> <!-- does nothing by itself; for JavaScript -->
</form>
```

> **Common mistake:** A "Show password" or "Add another phone number" button inside a form that, when clicked, unexpectedly **submits the form** and reloads the page. Inside a `form`, a `button` with no `type` is a **submit** button. Always write `type="button"` for buttons that are not meant to submit. Many teams enable a lint rule for this.

### Why a `div` with a click handler is not a button

```html
<!-- Bad: looks like a button, is not a button -->
<div class="btn" onclick="notifyDonors()">Notify donors</div>

<!-- Good -->
<button type="button" class="btn" onclick="notifyDonors()">Notify donors</button>
```

The `div` version is broken for many users:

| Feature | `button` | `div` with `onclick` |
|---|---|---|
| Reachable with the Tab key | Yes | No (needs `tabindex="0"`) |
| Activates with Enter and Space | Yes | No (needs a `keydown` handler) |
| Announced as "button" by screen readers | Yes | No (needs `role="button"`) |
| Can be disabled with `disabled` | Yes | No (needs custom logic and `aria-disabled`) |
| Submits a form | Yes, if `type="submit"` | No |
| Works in Windows High Contrast and other user modes | Yes | Often not |

To make the `div` behave like a button, you would add `role`, `tabindex`, two keyboard handlers and disabled logic, and you would probably still miss something. The real `button` already does all of it.

> **Common mistake:** Using a link as a button: `<a href="#" onclick="openMenu()">Menu</a>`. The `#` adds a fragment to the URL, may scroll the page to the top, and a screen reader says "link" for something that is not navigation. If there is no real URL, it is a button.

> **Key idea:** Style is not semantics. You can make a link look like a button (a big coloured "Download app" call to action) or a button look like a link (a text-only "Cancel"). Choose the element by **what it does**, then use CSS to make it look the way the design requires.

### Interactive elements that need no JavaScript

Modern HTML includes several interactive widgets that used to need JavaScript libraries.

```html
<!-- details/summary: a disclosure widget (open/close), keyboard accessible -->
<details>
  <summary>Who can donate blood?</summary>
  <p>Healthy adults aged 18 to 60 who weigh at least 50 kg and have not donated
     in the last 90 days.</p>
</details>

<!-- Several details with the same name: only one can be open at a time (an accordion) -->
<details name="faq"><summary>Is it free?</summary><p>Yes.</p></details>
<details name="faq">
  <summary>Is my number shared?</summary>
  <p>Only after you accept.</p>
</details>

<!-- dialog: a real modal dialog -->
<dialog id="confirm">
  <form method="dialog">                       <!-- submitting this form closes the dialog -->
    <p>Send an alert to 12 nearby donors?</p>
    <button value="cancel">Cancel</button>
    <button value="send">Send alert</button>
  </form>
</dialog>
<button type="button" id="open-confirm">Request blood</button>

<script>
  const dialog = document.getElementById("confirm");
  document.getElementById("open-confirm").addEventListener("click", () => {
    dialog.showModal();                         // modal: blocks the page, Esc closes it
  });
  dialog.addEventListener("close", () => {
    console.log("User chose:", dialog.returnValue); // "cancel" or "send"
  });
</script>

<!-- popover: a light-weight popup controlled by a button, no JavaScript needed -->
<button type="button" popovertarget="help">Help</button>
<div id="help" popover>
  <p>Enter a medicine name, then choose a city.</p>
</div>
```

`showModal()` opens the dialog on the **top layer** above everything else, makes the rest of the page inert (it cannot be clicked or focused), shows a `::backdrop` you can style, moves focus into the dialog, and closes on Escape. Writing all of that yourself is hard to get right.

> **Real-world example:** Your portfolio's FAQ uses native `details` and `summary`. It opens and closes with a mouse, with the keyboard (Tab to the question, Enter or Space to toggle) and with a screen reader that announces "collapsed" or "expanded", and it works even before any JavaScript loads. In Chrome, find-in-page (Ctrl+F) even searches the hidden answers and opens the matching one.

> **In one line:** Links go somewhere, buttons do something; always use the real element and style it, instead of faking it with a `div`.

> **Looking ahead:** The `popover` attribute was the first step in letting HTML open and close things without JavaScript. The next step, **invoker commands**, adds `command` and `commandfor` attributes so a plain `button` can open a dialog, close it or toggle a popover by itself. Chromium-based browsers shipped them first, and other browsers have been following. Expect more everyday interface behaviour, such as menus, tooltips and dialogs, to move from JavaScript libraries into native HTML over the next few years. What to learn now: the real `button`, `dialog` and `popover` elements, because these new features are built on top of them.

## 11.9 Images

Images are usually the heaviest part of a web page. On many sites they make up most of the downloaded bytes, and the largest image on the screen is often the element the browser measures for **Largest Contentful Paint** (LCP), one of Google's Core Web Vitals (section 11.17). Getting images right is the quickest performance win in front-end work.

### The basic image

```html
<img
  src="/images/donor-ayesha.jpg"
  alt="Ayesha Khan, a registered O+ donor, smiling outside a hospital"
  width="800"
  height="600"
/>
```

| Attribute | Purpose |
|---|---|
| `src` | The URL of the image file |
| `alt` | **Alternative text**: what the image communicates, for people who cannot see it and when it fails to load |
| `width`, `height` | The image's real size in pixels (no `px`). The browser uses the ratio to **reserve space** before the file arrives |

### Writing `alt` text

`alt` is required on every `img`. What you write depends on the image's job:

| Image's job | What to write | Example |
|---|---|---|
| **Informative**: shows something the text does not | A short description of what it shows | `alt="Map showing three donors within 5 km"` |
| **Functional**: inside a link or button | What the link or button **does** | `alt="Pillpoint home"` for a logo link |
| **Decorative**: only for looks | An **empty** `alt=""` so screen readers skip it | `alt=""` |
| **Text in an image** | The same text | `alt="50% off all vitamins"` |
| **Complex**: a chart or diagram | A short `alt`, and the full data in nearby text or a table | `alt="Donations per month, 2026; table below"` |

```html
<!-- Functional: the image is the only content of the link -->
<a href="/"><img src="/logo.svg" alt="Pillpoint home" width="120" height="32" /></a>

<!-- Decorative: empty alt, not missing alt -->
<img src="/divider-wave.svg" alt="" width="1200" height="40" />
```

> **Common mistake:** Leaving out `alt` entirely, or writing `alt="image"`, `alt="photo123.jpg"` or `alt="picture of a logo"`. With no `alt`, many screen readers read the **file name** aloud ("donor underscore final underscore two dot jpeg"). Do not start with "Image of"; the screen reader already says "image". For decorative images use `alt=""`, which tells assistive technology to skip the image entirely.

### Preventing layout shift

When an image without `width` and `height` loads, the browser does not know how tall it will be. It first lays out the page with zero height for the image, then pushes all the content down when the file arrives. The user is about to tap "Call pharmacy" and suddenly taps an advert instead. This movement is measured by **Cumulative Layout Shift** (CLS), another Core Web Vital.

```text
Without width/height                 With width="800" height="600"

┌──────────────────┐                 ┌──────────────────┐
│ Heading          │                 │ Heading          │
│ [Call pharmacy]  │  ← user aims    ├──────────────────┤
└──────────────────┘                 │ (empty box with  │
      image loads...                 │  4:3 space kept) │
┌──────────────────┐                 ├──────────────────┤
│ Heading          │                 │ [Call pharmacy]  │  ← never moves
├──────────────────┤                 └──────────────────┘
│      IMAGE       │
├──────────────────┤
│ [Call pharmacy]  │  ← jumped down
└──────────────────┘
```

With `width` and `height` set, modern browsers calculate the **aspect ratio** (800 ÷ 600 = 4:3) and reserve the right space immediately. The image can still be responsive in CSS:

```css
img {
  max-width: 100%;   /* never wider than its container */
  height: auto;      /* keep the aspect ratio from width/height */
}
```

### Lazy loading and loading priority

```html
<!-- Below the fold: load only when the user scrolls near it -->
<img src="/pharmacy-gallery-3.jpg" alt="Inside the pharmacy" width="600" height="400"
     loading="lazy" decoding="async" />

<!-- The hero image at the top: load it as early as possible -->
<img src="/hero.webp" alt="A pharmacist handing medicine to a customer"
     width="1600" height="900" fetchpriority="high" />
```

| Attribute | Values | Effect |
|---|---|---|
| `loading` | `lazy`, `eager` (default) | `lazy` delays the download until the image is near the viewport |
| `decoding` | `async`, `sync`, `auto` | A hint that decoding the image may happen off the main thread |
| `fetchpriority` | `high`, `low`, `auto` | A hint about how important this download is compared with others |

> **Common mistake:** Adding `loading="lazy"` to **every** image, including the large hero image at the top of the page. The browser then waits until layout to discover that the hero is visible and only starts downloading it late, which makes LCP worse. Lazy-load images below the fold; give the main above-the-fold image `fetchpriority="high"` and never lazy-load it. In Next.js, `next/image` lazy-loads by default and you mark the hero image with the `priority` prop (or `preload` in the newest versions; check the docs for your version) (Chapter 17).

### Responsive images: `srcset` and `sizes`

A phone with a 400-pixel-wide screen should not download a 2,400-pixel-wide photo meant for a large monitor. `srcset` offers the browser several versions of the same image; the browser picks the best one for the screen.

**Width descriptors (`w`) with `sizes`**, for images that change size with the layout:

```html
<img
  src="/donors/ayesha-800.jpg"
  srcset="
    /donors/ayesha-400.jpg   400w,
    /donors/ayesha-800.jpg   800w,
    /donors/ayesha-1600.jpg 1600w
  "
  sizes="(min-width: 1024px) 33vw, 100vw"
  alt="Ayesha Khan, O+ donor"
  width="1600"
  height="1200"
/>
```

- `srcset` lists each file and its real width in pixels (`400w` means 400 pixels wide).
- `sizes` tells the browser **how wide the image will be displayed**, before CSS has loaded. Here: on screens at least 1024 px wide, one third of the viewport width (`33vw`); otherwise the full viewport width.
- The browser multiplies the display width by the screen's **device pixel ratio** (DPR; a typical modern phone is 2 or 3) and picks the smallest file that is big enough. A 400 px phone at DPR 2 needs 800 pixels, so it downloads `ayesha-800.jpg`.
- `src` is the fallback for very old browsers.

**Density descriptors (`x`)**, for images that are always the same CSS size, such as a logo:

```html
<img src="/logo-120.png" srcset="/logo-120.png 1x, /logo-240.png 2x, /logo-360.png 3x"
     alt="Pillpoint" width="120" height="32" />
```

> **Difference:** **`w` descriptors vs `x` descriptors.** Use **`w` + `sizes`** when the image's display width changes with the screen (a full-width banner, a card in a responsive grid). Use **`x`** when the image always displays at the same size in CSS pixels (a 120-pixel logo, an avatar) and you only need sharper versions for high-density screens.

### `picture`: modern formats and art direction

The `picture` element wraps several `source` elements and one `img`. The browser uses the **first** `source` it supports, and the `img` provides `alt`, size and the fallback.

```html
<!-- Format switching: AVIF if supported, then WebP, then JPEG -->
<picture>
  <source type="image/avif" srcset="/hero.avif" />
  <source type="image/webp" srcset="/hero.webp" />
  <img src="/hero.jpg" alt="A pharmacist handing medicine to a customer"
       width="1600" height="900" fetchpriority="high" />
</picture>

<!-- Art direction: a different crop on small screens -->
<picture>
  <source media="(max-width: 600px)" srcset="/banner-square.webp" />
  <img src="/banner-wide.webp" alt="Donate blood this winter" width="1600" height="500" />
</picture>
```

> **Difference:** **`srcset` on `img` vs `picture`.** With `srcset` alone, the browser **chooses** between sizes of the **same** image, and may pick differently (for example to save data). With `picture` and `media`, **you** decide which image is used under which conditions, which you need when the crop or content changes (art direction) or when you serve different file formats.

### Image formats

| Format | Best for | Notes |
|---|---|---|
| **JPEG** | Photos | Universal support; lossy; no transparency |
| **PNG** | Screenshots, images needing exact pixels or transparency | Lossless; large for photos |
| **GIF** | Very old simple animations | Only 256 colours; use video or animated WebP instead |
| **WebP** | Photos and graphics on the web | Usually much smaller than JPEG and PNG at similar quality; transparency and animation; supported by all current browsers |
| **AVIF** | Photos where size matters most | Often smaller than WebP; slower to encode; supported by all current major browsers |
| **SVG** | Logos, icons, illustrations, charts | Vector (maths, not pixels): sharp at any size; tiny; can be styled with CSS; it is XML text |
| **ICO** | `favicon.ico` for very old browsers | Largely replaced by PNG and SVG favicons |

> **Real-world example:** Your portfolio's hero cut-out is `public/willaye-cutout.webp`. WebP keeps the transparent background of a PNG (needed so the photo sits over the giant "Portfolio" word) at a fraction of the file size. The About section uses `willaye.jpg`, and `next/image` automatically serves it as WebP or AVIF, resized to the screen, to browsers that support those formats.

### SVG: inline or as an image

```html
<!-- As an image file: cached, simple, cannot be styled from the page's CSS -->
<img src="/icons/blood-drop.svg" alt="" width="24" height="24" />

<!-- Inline: part of the DOM, can use currentColor and CSS, adds to HTML size -->
<button type="button" aria-label="Request blood">
  <svg width="24" height="24" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
    <path d="M12 2C9 7 6 10 6 14a6 6 0 0 0 12 0c0-4-3-7-6-12z" fill="currentColor" />
  </svg>
</button>
```

`aria-hidden="true"` hides the decorative icon from screen readers, and the button's `aria-label` provides its name. `fill="currentColor"` makes the icon use the text colour, so it changes automatically on hover or in dark mode.

> **Warning:** Never allow users to upload SVG files that you then display inline or serve from your main domain without sanitising them. An SVG can contain `script` elements and event handlers, which makes it a route for cross-site scripting (XSS, Chapter 9). Treat user-uploaded SVG like user-uploaded HTML.

> **In one line:** Every image needs a meaningful (or deliberately empty) `alt`, real `width` and `height`, the right size for the screen, a modern format, and lazy loading only when it is below the fold.

> **From the past:** In February 1993 **Marc Andreessen**, a student working on the **Mosaic** browser, posted a proposal for a new `img` tag to the mailing list where early web developers discussed HTML. Other people on the list suggested more general designs that could embed any kind of media with fallback content inside it. Andreessen's team shipped `img` in Mosaic anyway, Mosaic became hugely popular, and the tag became part of HTML because pages already used it. That is why `img` is a void element with its text alternative squeezed into an attribute, and why `picture` and `source` had to be added decades later to offer choices. The lesson for you: features that ship first in a popular product often become the standard, and you live with their design for a long time.

## 11.10 Lists

HTML has three kinds of lists.

```html
<!-- Unordered list: order does not matter -->
<ul>
  <li>Valid CNIC</li>
  <li>Weight above 50 kg</li>
  <li>No donation in the last 90 days</li>
</ul>

<!-- Ordered list: order matters -->
<ol>
  <li>Search for the medicine</li>
  <li>Choose a pharmacy</li>
  <li>Reserve or call</li>
</ol>

<!-- Ordered list options -->
<ol start="5" reversed type="a">       <!-- counts down from e: e, d, c ... -->
  <li>Fifth</li>
  <li>Fourth</li>
</ol>

<!-- Description list: name/value pairs, glossaries, metadata -->
<dl>
  <dt>Blood group</dt>
  <dd>O+</dd>
  <dt>Last donation</dt>
  <dd><time datetime="2026-08-01">1 August 2026</time></dd>
  <dt>Distance</dt>
  <dd>2.1 km</dd>
</dl>
```

Lists can be nested; the inner list goes **inside** an `li`:

```html
<ul>
  <li>Painkillers
    <ul>
      <li>Paracetamol</li>
      <li>Ibuprofen</li>
    </ul>
  </li>
</ul>
```

> **Tip:** Navigation menus are lists of links: `nav > ul > li > a`. Screen readers announce "list, 4 items", which tells users how many choices there are before they start. Cards in a results grid are also often a `ul` of `li` elements, each containing an `article`.

> **Common mistake:** Putting anything other than `li` directly inside `ul` or `ol`, such as `<ul><div>...</div></ul>` or `<ul><a>...</a></ul>`. It is invalid, and screen readers may announce the wrong number of items. Wrap the content in `li`. In React, `<ul>{items.map((d) => <DonorCard key={d.id} />)}</ul>` is wrong if `DonorCard` returns an `article`; it must return an `li`, or you wrap it: `<li key={d.id}><DonorCard /></li>`.

> **Note:** In Safari, if you remove list bullets with CSS `list-style: none`, VoiceOver may stop announcing the element as a list. If the list semantics matter (for example a navigation menu), you can add `role="list"` to the `ul`. Tailwind's Preflight reset removes list styles, so this comes up in Tailwind projects (Chapter 13).

## 11.11 Tables

Tables are for **tabular data**: information with rows and columns, where each cell relates to both its row heading and its column heading.

> **The problem it solved:** Tables were added to HTML in the mid-1990s for scientific data. For about a decade, designers also misused them for **page layout**, because there was no better way to put a sidebar next to content. Layout tables made pages heavy, hard to change and confusing for screen readers, which announced "table with 3 columns and 14 rows" for a normal page. CSS layout (floats, then Flexbox and Grid, Chapter 12) replaced them. Today tables are only for data.

```html
<table>
  <caption>Panadol 500 mg stock near Gujrat Chowk</caption>
  <thead>
    <tr>
      <th scope="col">Pharmacy</th>
      <th scope="col">Distance</th>
      <th scope="col">Price (Rs)</th>
      <th scope="col">In stock</th>
    </tr>
  </thead>
  <tbody>
    <tr>
      <th scope="row">Al-Shifa Pharmacy</th>
      <td>1.2 km</td>
      <td>45</td>
      <td>Yes</td>
    </tr>
    <tr>
      <th scope="row">City Medicos</th>
      <td>2.8 km</td>
      <td>42</td>
      <td>No</td>
    </tr>
  </tbody>
  <tfoot>
    <tr>
      <th scope="row">Cheapest</th>
      <td colspan="3">Rs 42 at City Medicos</td>
    </tr>
  </tfoot>
</table>
```

| Element | Meaning |
|---|---|
| `table` | The table |
| `caption` | The table's title; read first by screen readers. Must be the first child |
| `thead`, `tbody`, `tfoot` | Header rows, body rows and footer rows. Help screen readers and printing (headers repeat on each printed page) |
| `tr` | A table row |
| `th` | A **header** cell. `scope="col"` or `scope="row"` says which cells it labels |
| `td` | A **data** cell |
| `colspan`, `rowspan` | Make a cell span several columns or rows |

With `th` and `scope`, a screen reader reading the cell "42" says "City Medicos, Price (Rs), 42". Without them, the user hears "42" and must remember which column they are in.

> **Difference:** **`th` vs `td`.** A `th` is a **heading** that labels other cells; a `td` holds **data**. Making a cell bold with CSS does not make it a header. Use `th` for the first row (column headings) and often the first column (row headings).

> **Tip:** Wide tables break small screens. Wrap the table in a container that scrolls horizontally (`overflow-x: auto` in CSS), and keep the `table` element. On phones, some designs turn rows into cards, but keep a real table for the data on larger screens; do not rebuild a table out of `div` elements.

> **In one line:** Lists group related items, tables present data in rows and columns, and neither is ever used just for layout.

## 11.12 Forms in depth

Forms are how users send information to your application: logging in, registering as a donor, searching for medicine, reporting a scam message. They are also where accessibility, security and user experience meet, so they deserve the most care.

> **The problem it solved:** The first web pages could only be read. In the early 1990s the `form` element and the `input` element (with types such as text, checkbox, radio and submit) were added so that pages could **send data back** to a server, using the HTTP methods GET and POST (Chapter 2). This turned the web from a library into a platform for applications: search engines, shopping, banking. HTML5 later added many new input types (`email`, `date`, `number`, `range`, `color` and more) and built-in validation, which replaced large amounts of JavaScript.

### How a form sends data

```html
<form action="/api/donors/search" method="get">
  <label for="blood-group">Blood group</label>
  <select id="blood-group" name="bloodGroup">
    <option value="O+">O+</option>
    <option value="A+">A+</option>
  </select>

  <label for="city">City</label>
  <input id="city" name="city" type="text" value="Gujrat" />

  <button type="submit">Search</button>
</form>
```

When the user clicks Search, the browser:

1. Collects every **successful control**: each enabled field that has a `name` (and, for checkboxes and radios, is checked).
2. Builds `name=value` pairs: `bloodGroup=O%2B&city=Gujrat` (the `+` becomes `%2B`).
3. For `method="get"`, appends them to the URL as a **query string** and navigates to `/api/donors/search?bloodGroup=O%2B&city=Gujrat`.
4. For `method="post"`, sends them in the **request body** instead.

```text
GET form submission                  POST form submission
───────────────────                  ────────────────────
GET /search?bloodGroup=O%2B&city=    POST /login HTTP/1.1
    Gujrat HTTP/1.1                  Content-Type: application/
Host: bloodbridge.pk                   x-www-form-urlencoded

(no body)                            email=sara%40mail.com&password=...
```

| Attribute | Purpose |
|---|---|
| `action` | The URL that receives the data. If omitted, the current page's URL |
| `method` | `get` (default) or `post`. HTML forms support only these two (plus `dialog`) |
| `enctype` | How a POST body is encoded: `application/x-www-form-urlencoded` (default), `multipart/form-data` (required for file uploads) or `text/plain` |
| `novalidate` | Turns off the browser's built-in validation (useful when JavaScript handles it) |
| `autocomplete` | `on` or `off` for the whole form |
| `target` | Where to show the response, like a link's `target` |

> **Difference:** **GET vs POST forms.** A **GET** form puts the data in the URL. Use it for searches and filters: the results page can be bookmarked, shared and cached, and pressing Back works well. Never use GET for passwords or personal data, because URLs are stored in history, server logs and analytics. A **POST** form puts the data in the body. Use it for anything that **changes** data (registering, logging in, placing an order) or that is private. HTML forms cannot send PUT, PATCH or DELETE; for those, JavaScript uses `fetch` (Chapter 14), or a framework uses Server Actions (Chapter 17).

> **Common mistake:** Forgetting the `name` attribute. An input with an `id` but no `name` looks fine and the user can type in it, but its value is **never sent**. `id` connects the input to its `label` and to CSS; `name` is the key in the submitted data. Most real inputs need both.

### Labels

Every form control needs a **label**: visible text that says what to enter, programmatically connected to the control.

```html
<!-- Option 1: explicit label, connected by for="id" (most flexible) -->
<label for="email">Email address</label>
<input id="email" name="email" type="email" autocomplete="email" />

<!-- Option 2: implicit label, the input is inside the label -->
<label>
  <input type="checkbox" name="terms" required />
  I agree to the terms
</label>
```

A connected label gives three benefits: a screen reader reads "Email address, edit text" when the input is focused; clicking the label focuses the input (or toggles the checkbox, which makes small checkboxes much easier to tap on a phone); and voice-control users can say "click Email address".

> **Common mistake:** Using `placeholder` instead of a label: `<input placeholder="Email">`. The placeholder disappears as soon as the user starts typing, so they forget what the field was for; its grey text is often too faint to read; and not all assistive technology treats it as a label. Use a real `label` always, and use `placeholder` only for an example of the format, such as `placeholder="0300 1234567"`.

### Input types

The `type` attribute changes the control, the on-screen keyboard on phones and the built-in validation.

| `type` | What it is | Notes |
|---|---|---|
| `text` | A single line of text | The default if `type` is missing |
| `email` | An email address | Validates the basic format; phones show an `@` key; `multiple` allows a comma-separated list |
| `password` | Hidden text | Use `autocomplete="current-password"` or `"new-password"` so password managers work |
| `tel` | A phone number | No format validation (numbers differ by country); phones show a number pad |
| `url` | A web address | Validates that it is an absolute URL |
| `number` | A number with spin buttons | `min`, `max`, `step`. Not for things that are not quantities (see below) |
| `range` | A slider | `min`, `max`, `step`, `value`. Show the value with an `output` element |
| `search` | A search box | May show a clear button; phones show a "Search" key |
| `date` | A date picker | Value is always `YYYY-MM-DD`, whatever the display format |
| `time` | A time picker | Value `HH:MM` |
| `datetime-local` | Date and time, no time zone | Value `YYYY-MM-DDTHH:MM`; you must handle the time zone yourself |
| `month`, `week` | A month or a week | Not supported in every desktop browser; test before using |
| `color` | A colour picker | Value is a hex colour such as `#c08552` |
| `file` | Choose files | `accept`, `multiple`, `capture`; the form needs `enctype="multipart/form-data"` |
| `checkbox` | An on/off choice | Sent only when checked; value is `on` unless you set `value` |
| `radio` | Choose one from a group | Radios with the **same `name`** form one group |
| `hidden` | A value not shown to the user | Still visible in DevTools and editable; never trust it |
| `submit`, `reset`, `button` | Buttons as inputs | Prefer the `button` element, which can contain icons and other HTML |
| `image` | An image used as a submit button | Rare today |

```html
<label for="phone">Phone</label>
<input id="phone" name="phone" type="tel" autocomplete="tel" inputmode="tel"
       placeholder="0300 1234567" />

<label for="radius">Search radius (km)</label>
<input id="radius" name="radius" type="range" min="1" max="25" step="1" value="10"
       oninput="document.getElementById('radius-out').value = this.value" />
<output id="radius-out" for="radius">10</output> km   <!-- shows the slider's value -->

<label for="last-donation">Last donation date</label>
<input id="last-donation" name="lastDonation" type="date" max="2026-11-07" />

<label for="screenshot">Screenshot of the message</label>
<input id="screenshot" name="screenshot" type="file"
       accept="image/png, image/jpeg, image/webp" />
```

> **Common mistake:** Using `type="number"` for things that are made of digits but are not **quantities**: phone numbers, CNIC numbers, OTP codes, card numbers, postal codes. Number inputs drop leading zeros, accept `e` (for scientific notation such as `1e5`), change value when the user scrolls the mouse wheel over them, and show spin buttons that make no sense for a phone number. Use `type="text"` (or `tel`) with `inputmode="numeric"` and a `pattern` instead.

```html
<!-- A 6-digit one-time code: numeric keyboard, auto-fill from SMS on supporting phones -->
<label for="otp">Verification code</label>
<input id="otp" name="otp" type="text" inputmode="numeric" pattern="[0-9]{6}"
       maxlength="6" autocomplete="one-time-code" required />
```

### `inputmode`, `enterkeyhint` and `autocomplete`

| Attribute | Purpose | Common values |
|---|---|---|
| `inputmode` | Which **on-screen keyboard** to show, without changing validation | `numeric`, `decimal`, `tel`, `email`, `url`, `search`, `text`, `none` |
| `enterkeyhint` | The label of the Enter key on phone keyboards | `search`, `send`, `next`, `done`, `go` |
| `autocomplete` | What kind of data the browser or password manager should fill in | `name`, `email`, `tel`, `username`, `current-password`, `new-password`, `one-time-code`, `street-address`, `address-level2` (city), `postal-code`, `bday`, `off` |

> **Tip:** Correct `autocomplete` values are one of the cheapest improvements you can make. A registration form with `autocomplete="name"`, `"email"` and `"tel"` can be filled in with two taps on a phone. It also helps users with motor or memory difficulties, and it is required for WCAG's "Identify Input Purpose" success criterion.

### Text areas, selects and datalists

```html
<label for="message">Paste the suspicious message</label>
<textarea id="message" name="message" rows="6" maxlength="2000" required
          dir="auto"></textarea>

<label for="city-select">City</label>
<select id="city-select" name="city" required>
  <option value="">Choose a city</option>            <!-- empty value: fails "required" -->
  <optgroup label="Punjab">
    <option value="lahore">Lahore</option>
    <option value="gujrat" selected>Gujrat</option>
  </optgroup>
  <optgroup label="Sindh">
    <option value="karachi">Karachi</option>
  </optgroup>
</select>

<!-- datalist: a free-text input WITH suggestions -->
<label for="medicine">Medicine</label>
<input id="medicine" name="q" list="medicine-suggestions" type="search" />
<datalist id="medicine-suggestions">
  <option value="Panadol 500 mg"></option>
  <option value="Brufen 400 mg"></option>
  <option value="Augmentin 625 mg"></option>
</datalist>
```

> **Difference:** **`select` vs `datalist` vs radio buttons.** A `select` forces the user to choose **one of a fixed list** and hides the options until opened; good for 5 to 50 options such as cities. A `datalist` gives **suggestions** but still lets the user type anything; good for search boxes. **Radio buttons** show every option at once; best for 2 to 5 options where comparing them matters, such as "Donor / Recipient". Checkboxes are for "choose any number".

> **Note:** `textarea` is not a void element. Its starting value is the **content** between the tags, not a `value` attribute, and any whitespace you put between the tags becomes part of the value. Write `<textarea></textarea>` on one line when it should start empty.

### Grouping with `fieldset` and `legend`

```html
<fieldset>
  <legend>I am registering as a</legend>
  <label><input type="radio" name="role" value="donor" required /> Donor</label>
  <label><input type="radio" name="role" value="recipient" /> Recipient</label>
</fieldset>

<fieldset disabled>                 <!-- disables every control inside at once -->
  <legend>Hospital details (coming soon)</legend>
  <label for="hospital">Hospital name</label>
  <input id="hospital" name="hospital" />
</fieldset>
```

The `legend` is read by screen readers before each option ("I am registering as a, Donor, radio button, 1 of 2"). Without it, the user hears only "Donor, radio button" and has to guess the question. Always group radio buttons, and related checkboxes, in a `fieldset` with a `legend`.

### Built-in validation

HTML can check many rules before the form is submitted, with no JavaScript:

| Attribute | Rule | Works on |
|---|---|---|
| `required` | Must not be empty (a checkbox must be checked) | Most controls |
| `minlength`, `maxlength` | Number of characters | Text-like inputs, `textarea` |
| `min`, `max` | Smallest and largest value | `number`, `range`, `date`, `time` and similar |
| `step` | Allowed increments (`step="0.01"` for money; `step="any"` for any decimal) | Numeric and date types |
| `pattern` | Must match a regular expression (the whole value) | Text-like inputs |
| `type` | Must be a valid email, URL and so on | `email`, `url` |

```html
<form action="/register" method="post">
  <label for="full-name">Full name</label>
  <input id="full-name" name="fullName" required minlength="3" maxlength="80"
         autocomplete="name" />

  <label for="cnic">CNIC (13 digits, no dashes)</label>
  <input id="cnic" name="cnic" required inputmode="numeric" pattern="[0-9]{13}"
         aria-describedby="cnic-hint" />
  <p id="cnic-hint">Example: 3420112345671</p>

  <label for="weight">Weight (kg)</label>
  <input id="weight" name="weight" type="number" min="50" max="200" step="1" required />

  <button type="submit">Register as donor</button>
</form>
```

When validation fails, the browser stops the submission, focuses the first invalid field and shows a message in the user's language. CSS can style valid and invalid fields with the `:valid`, `:invalid` and `:user-invalid` pseudo-classes (Chapter 12); `:user-invalid` only matches after the user has interacted with the field, so the form does not shout "invalid" at someone who has not typed anything yet.

> **Warning:** **Client-side validation is for the user's convenience, not for security.** Anyone can remove `required` in DevTools, change a `hidden` input, or skip the form entirely and send a request with `curl`. Every rule must be checked again on the server: with `class-validator` DTOs and `ValidationPipe` in NestJS (Chapter 23), with Pydantic in FastAPI (Chapter 26), or with a Zod schema in a Next.js Server Action (Chapter 17).

### The Constraint Validation API

JavaScript can read and extend the built-in validation:

```html
<form id="donor-form" novalidate>
  <label for="donor-email">Email</label>
  <input id="donor-email" name="email" type="email" required />
  <p id="donor-email-error" role="alert"></p>
  <button type="submit">Save</button>
</form>

<script>
  const form = document.getElementById("donor-form");
  const email = document.getElementById("donor-email");
  const error = document.getElementById("donor-email-error");

  email.addEventListener("input", () => {
    // A custom rule on top of the built-in ones
    if (email.value.endsWith("@example.com")) {
      email.setCustomValidity("Please use your real email address."); // marks it invalid
    } else {
      email.setCustomValidity("");                                    // clears the error
    }
  });

  form.addEventListener("submit", async (event) => {
    event.preventDefault();                       // stop the normal page reload
    if (!form.checkValidity()) {                  // runs every rule, returns true/false
      error.textContent = email.validationMessage; // the browser's message, translated
      email.setAttribute("aria-invalid", "true");
      email.focus();
      return;
    }
    email.removeAttribute("aria-invalid");
    error.textContent = "";

    const data = new FormData(form);              // collects every named field
    console.log(Object.fromEntries(data));        // { email: "sara@mail.com" }

    await fetch("/api/donors", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(Object.fromEntries(data)),
    });
  });
</script>
```

| Method or property | What it does |
|---|---|
| `form.checkValidity()` | Returns `true` if every field is valid |
| `form.reportValidity()` | Same, and shows the browser's error bubbles |
| `input.validity` | An object of flags: `valueMissing`, `typeMismatch`, `patternMismatch`, `tooShort`, `rangeOverflow`, `customError` and more |
| `input.validationMessage` | The browser's error text for the current problem |
| `input.setCustomValidity(msg)` | Sets a custom error (an empty string clears it) |
| `new FormData(form)` | Collects all named, enabled values, including files |

> **Real-world example:** Your portfolio's contact form uses `required` on the name and message fields for the native behaviour, but it handles submission in JavaScript: it blocks an empty name or message with a toast, builds the WhatsApp link from the field values, and offers "Copy brief". The validation logic is a small pure function that is tested with Vitest, and the Playwright smoke test fills the form like a real user.

### Uploading files

```html
<form action="/api/scans" method="post" enctype="multipart/form-data">
  <label for="shot">Upload a screenshot of the message</label>
  <input id="shot" name="screenshot" type="file" accept="image/*" required />
  <button type="submit">Check for scam</button>
</form>
```

`accept` only **filters the file picker**; users can still choose any file. On phones, `accept="image/*"` offers the camera and gallery, and adding `capture="environment"` opens the rear camera directly. The server must check the real file type and size: with `FileInterceptor` and file validators in NestJS (Chapter 24) or `UploadFile` in FastAPI (Chapter 26).

> **Real-world example:** ScamShield AI's web version accepts a screenshot of a WhatsApp or SMS message. The form uses `multipart/form-data`, the FastAPI endpoint receives it as `UploadFile`, checks that it really is an image under a size limit, and sends it to the OpenAI API as an image input (Volume 2, Chapter 6). The HTML `accept="image/*"` is only there to make the phone show the gallery.

### Progress, meter and output

```html
<label for="upload-progress">Uploading</label>
<!-- A task in progress -->
<progress id="upload-progress" max="100" value="40">40%</progress>

<label for="stock-level">Stock level</label>
<meter id="stock-level" min="0" max="100" low="20" high="80" optimum="100" value="15">
  15 of 100
</meter>                                                              <!-- a measurement -->
```

> **Difference:** **`progress` vs `meter`.** `progress` shows how far a **task** has got (an upload at 40%); without a `value` it shows an "in progress" animation. `meter` shows a **measurement within a known range** (stock level, disk usage, password strength) and can colour itself by the `low`, `high` and `optimum` thresholds. Use neither for decoration.

> **In one line:** A good form uses the right input types, a connected label for every control, `name` on every field, built-in validation for the user, and validation again on the server for security.

> **Looking ahead:** Developers have long replaced the native `select` with large JavaScript dropdowns, only because the native one could hardly be styled. A new opt-in, `appearance: base-select` in CSS, makes a real `select` fully stylable, including its button, its list and options that contain icons or images. Chrome and Edge already ship an early version, and the work is being written into the HTML standard so other browsers can follow. Expect custom dropdown libraries to become less common, because the native element keeps keyboard support, form submission and screen-reader behaviour for free. What to learn now: build forms from native controls first and style them, instead of reaching for a component library at the start.

## 11.13 Media: video, audio and iframes

### Video

```html
<video controls width="1280" height="720" preload="metadata"
       poster="/videos/how-to-donate.jpg">
  <source src="/videos/how-to-donate.webm" type="video/webm" />
  <source src="/videos/how-to-donate.mp4" type="video/mp4" />
  <track kind="captions" src="/videos/how-to-donate.en.vtt" srclang="en" label="English"
         default />
  <track kind="captions" src="/videos/how-to-donate.ur.vtt" srclang="ur" label="اردو" />
  <p>Your browser cannot play this video.
     <a href="/videos/how-to-donate.mp4">Download it</a>.</p>
</video>
```

| Attribute | Purpose |
|---|---|
| `controls` | Show the browser's play, pause, volume and full-screen controls |
| `poster` | The image shown before playback starts |
| `preload` | `none` (download nothing until play), `metadata` (only duration and size), `auto` (the browser decides) |
| `autoplay` | Start immediately. Browsers block autoplay **with sound**, so it only works with `muted` |
| `muted`, `loop` | Start with no sound; repeat forever |
| `playsinline` | On iPhones, play inside the page instead of jumping to full screen |
| `width`, `height` | Reserve space (like images) |

The browser uses the first `source` it can play. `track` adds **captions** or **subtitles** in WebVTT format (`.vtt` files).

```html
<!-- A silent background video, like a GIF but far smaller -->
<video autoplay muted loop playsinline width="600" height="400" aria-hidden="true">
  <source src="/hero-loop.webm" type="video/webm" />
  <source src="/hero-loop.mp4" type="video/mp4" />
</video>
```

> **Difference:** **captions vs subtitles.** **Subtitles** translate the spoken words for viewers who can hear but do not understand the language. **Captions** are for viewers who cannot hear: they include the speech **and** important sounds such as "[siren]" or "[phone rings]". Use `kind="captions"` for accessibility.

> **Warning:** Large videos are expensive to serve. A 50 MB video watched 10,000 times is 500 GB of bandwidth. For anything longer than a short loop, host on YouTube or Vimeo, or use a video platform that serves adaptive streaming (HLS or DASH), which changes quality with the user's connection.

### Audio

```html
<audio controls preload="none">
  <source src="/audio/scam-warning-ur.mp3" type="audio/mpeg" />
  <source src="/audio/scam-warning-ur.ogg" type="audio/ogg" />
  <a href="/audio/scam-warning-ur.mp3">Download the audio warning</a>
</audio>
```

### Iframes: a page inside a page

An **iframe** (inline frame) embeds another web page, usually from another site.

```html
<!-- A YouTube video -->
<iframe
  width="560" height="315"
  src="https://www.youtube-nocookie.com/embed/VIDEO_ID"
  title="How blood donation works"
  loading="lazy"
  allow="accelerometer; autoplay; clipboard-write; encrypted-media; picture-in-picture"
  allowfullscreen
  referrerpolicy="strict-origin-when-cross-origin"
></iframe>

<!-- A Google Map for a pharmacy location (embed URL from Google Maps: Share → Embed) -->
<iframe
  width="600" height="400"
  src="https://www.google.com/maps/embed?pb=EMBED_CODE"
  title="Map: Al-Shifa Pharmacy, GT Road, Gujrat"
  loading="lazy"
  referrerpolicy="no-referrer-when-downgrade"
></iframe>
```

| Attribute | Purpose |
|---|---|
| `src` | The page to embed |
| `title` | **Required for accessibility**: tells screen-reader users what the frame contains |
| `loading="lazy"` | Do not load until near the viewport (iframes are heavy: a YouTube embed loads hundreds of kilobytes of JavaScript) |
| `allow` | Which powerful features the embedded page may use (camera, geolocation, full screen) |
| `sandbox` | Applies strict restrictions; you then add back only what is needed |
| `referrerpolicy` | How much of your URL the embedded site sees |

```html
<!-- Showing untrusted HTML (for example, an email preview) safely -->
<iframe sandbox srcdoc="<p>Message content here</p>" title="Email preview"></iframe>

<!-- Allow scripts but keep it in a unique origin, unable to read your cookies -->
<iframe sandbox="allow-scripts" src="https://widgets.example.com/chart" title="Chart"></iframe>
```

> **Warning:** Never combine `sandbox="allow-scripts allow-same-origin"` for content from **your own** origin. Together, they let the framed page remove its own sandbox, which makes the sandbox useless. Also stop other sites from framing **your** pages (a trick called **clickjacking**, where an invisible copy of your page is placed over a fake button) by sending the HTTP header `Content-Security-Policy: frame-ancestors 'self'` (or the older `X-Frame-Options: DENY`). In NestJS and Express, the `helmet` package sets these headers (Chapter 22).

> **Real-world example:** Pillpoint shows each pharmacy on a map. A simple Google Maps embed iframe works for a single location, but it cannot show your own markers for many pharmacies or react to clicks. For the search results map, Pillpoint uses the Google Maps JavaScript API instead, drawing into a `div` with a fixed height. The iframe stays on the static "Contact us" page, where one marker is enough and no API key is needed.

### Canvas

The `canvas` element is a blank drawing surface that JavaScript paints pixels on, used for charts, games, image editors and visual effects.

```html
<canvas id="hero" width="800" height="600" role="img"
        aria-label="An animated cloud of particles forming a globe">
  Animated particle globe.
</canvas>
```

Content inside a canvas is invisible to screen readers and search engines, because it is only pixels. Give it a `role="img"` and an `aria-label` that describes what it shows, or provide the same information elsewhere in HTML.

> **Real-world example:** The portfolio's hero is a hand-written Canvas 2D particle engine that morphs between developer-themed shapes. The `h1` with the name is real HTML text placed over the canvas, so it is visible to search engines and screen readers and can be the LCP element. The canvas itself has an `aria-label`, and with `prefers-reduced-motion` it draws one static frame (Chapter 12).

> **In one line:** Use `video` and `audio` with controls and captions, give every iframe a `title` and lazy loading, and remember that canvas content is invisible to assistive technology unless you describe it.

> **From the past:** Through the 2000s almost every video on the web, including YouTube, played inside **Adobe Flash**, a browser plug-in. When Apple released the iPhone in 2007, its browser did not support Flash, and in April 2010 **Steve Jobs** published an open letter, "Thoughts on Flash", explaining why it never would: poor battery life, crashes, security holes and controls designed for a mouse. Sites that wanted mobile visitors switched to the new HTML5 `video` element, and YouTube made HTML5 video its default in 2015. Adobe ended support for Flash at the end of 2020. The lesson for you: content locked inside a plug-in disappears when the plug-in does, while content built on open web standards keeps working.

## 11.14 The head: meta tags and SEO

The `head` is never shown on the page, but it controls how the page is **found**, **shared** and **loaded**. Search engines, social networks, messaging apps and the browser itself all read it.

**SEO** (search engine optimisation) means making pages easy for search engines to find, understand and show well in results. Most of technical SEO happens in the `head` and in using semantic HTML in the `body`.

### A complete, professional `head`

```html
<!doctype html>
<html lang="en">
<head>
  <!-- 1. Encoding and viewport: always first -->
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />

  <!-- 2. Title and description: what Google shows -->
  <title>Panadol 500 mg in stock near Gujrat | Pillpoint</title>
  <meta name="description"
        content="See which pharmacies near you have Panadol 500 mg in stock, with prices,
                 distance and opening hours. Updated by pharmacies every day." />

  <!-- 3. The one official URL of this page -->
  <link rel="canonical" href="https://pillpoint.pk/medicines/panadol-500mg" />

  <!-- 4. Instructions for search engine crawlers -->
  <meta name="robots" content="index, follow" />

  <!-- 5. Open Graph: link previews on WhatsApp, Facebook, LinkedIn -->
  <meta property="og:type" content="website" />
  <meta property="og:site_name" content="Pillpoint" />
  <meta property="og:title" content="Panadol 500 mg in stock near Gujrat" />
  <meta property="og:description" content="Prices, distance and opening hours." />
  <meta property="og:url" content="https://pillpoint.pk/medicines/panadol-500mg" />
  <meta property="og:image" content="https://pillpoint.pk/og/panadol-500mg.png" />
  <meta property="og:image:width" content="1200" />
  <meta property="og:image:height" content="630" />
  <meta property="og:image:alt" content="Pillpoint: Panadol 500 mg availability" />
  <meta property="og:locale" content="en_PK" />

  <!-- 6. X (Twitter) card -->
  <meta name="twitter:card" content="summary_large_image" />

  <!-- 7. Icons, theme colour and web app manifest -->
  <link rel="icon" href="/favicon.ico" sizes="32x32" />
  <link rel="icon" href="/icon.svg" type="image/svg+xml" />
  <link rel="apple-touch-icon" href="/apple-touch-icon.png" />
  <link rel="manifest" href="/manifest.webmanifest" />
  <meta name="theme-color" content="#0b0907" />

  <!-- 8. Other language versions of this page -->
  <link rel="alternate" hreflang="en" href="https://pillpoint.pk/medicines/panadol-500mg" />
  <link rel="alternate" hreflang="ur" href="https://pillpoint.pk/ur/medicines/panadol-500mg" />

  <!-- 9. Performance hints and styles (section 11.17) -->
  <link rel="preconnect" href="https://maps.googleapis.com" />
  <link rel="stylesheet" href="/styles.css" />
  <script src="/app.js" defer></script>
</head>
<body>
  ...
</body>
</html>
```

### The fields, one by one

| Tag | What it does | Good practice |
|---|---|---|
| `title` | The tab title and the blue headline in search results | Unique per page; the most specific words first; about 50 to 60 characters so it is not cut off; brand at the end |
| `meta name="description"` | Often used as the grey snippet under the result | About 150 to 160 characters; a real summary that makes people click. It does not directly change ranking |
| `link rel="canonical"` | The single preferred URL when the same content is reachable at several URLs (`?ref=whatsapp`, `http` vs `https`, trailing slashes) | Absolute URL; usually points to itself |
| `meta name="robots"` | Tells crawlers what to do: `noindex` (do not show in results), `nofollow` (do not follow links) | Add `noindex` on login pages, search-result pages with no unique value, and staging sites |
| `og:*` (Open Graph) | Title, description, image and URL for link previews | `og:image` should be an absolute URL, 1200 × 630 pixels is the common size |
| `twitter:card` | Card style on X; X falls back to Open Graph for the rest | `summary_large_image` for a big image |
| `link rel="icon"` | The favicon in tabs and bookmarks | Provide an SVG and a 32 × 32 fallback; `apple-touch-icon` (180 × 180) for iOS home screens |
| `link rel="manifest"` | A JSON file that describes the site as an installable web app (name, icons, colours) | Needed for a Progressive Web App |
| `meta name="theme-color"` | The colour of the browser's address bar on some phones | Match your background |
| `link rel="alternate" hreflang` | Tells search engines about translated versions | Every version lists all versions, including itself |

> **The problem it solved:** When people shared links on Facebook in the late 2000s, the site had to guess which title and image to show, and often picked a random advert or logo. In 2010 Facebook introduced the **Open Graph protocol**: a small set of `meta` tags that let the page itself say "this is my title, description and image". Twitter (now X) added its own **Cards** soon after. Today WhatsApp, LinkedIn, Slack, Discord and Telegram all read Open Graph tags, which is why a link with good tags shows a large image preview in a chat.

> **Difference:** **`name` vs `property` in meta tags.** Standard HTML meta tags such as `description`, `viewport`, `robots` and `twitter:card` use the `name` attribute. Open Graph tags use the `property` attribute, because the protocol was based on RDFa, an older way of adding machine-readable data to HTML. Many parsers accept either, but follow each standard's documented form.

> **Difference:** **`noindex` vs `robots.txt`.** `robots.txt` is a file at the root of the site (`/robots.txt`) that tells crawlers which URLs they may **crawl**. `noindex` is a meta tag (or an `X-Robots-Tag` header) that tells search engines not to **show** a page in results. They are different: if `robots.txt` blocks a page, the crawler cannot read it, so it never sees the `noindex` tag, and the URL can still appear in results if other sites link to it. To keep a page out of search results, allow crawling and use `noindex`.

> **Common mistake:** Copying the same `title` and `description` to every page, often "Home | My App". Google may then rewrite them or treat pages as duplicates, and every shared link looks identical in chat apps. Each page should describe **itself**. In Next.js, the Metadata API makes this easy: each `page.tsx` exports its own `metadata` or `generateMetadata` (Chapter 17).

> **Note:** The `meta name="keywords"` tag is ignored by Google and has been for many years, because sites stuffed it with irrelevant words. Do not spend time on it.

### Structured data with JSON-LD

**Structured data** describes the page's content in a standard vocabulary (from **schema.org**) so search engines can show richer results: star ratings, opening hours, FAQs, event dates. The recommended format is **JSON-LD**, a JSON object in a `script` tag.

```html
<script type="application/ld+json">
{
  "@context": "https://schema.org",
  "@type": "Pharmacy",
  "name": "Al-Shifa Pharmacy",
  "telephone": "+92-300-1234567",
  "address": {
    "@type": "PostalAddress",
    "streetAddress": "GT Road",
    "addressLocality": "Gujrat",
    "addressCountry": "PK"
  },
  "geo": { "@type": "GeoCoordinates", "latitude": 32.5731, "longitude": 74.1005 },
  "openingHours": "Mo-Su 08:00-23:00",
  "url": "https://pillpoint.pk/pharmacies/al-shifa"
}
</script>
```

The browser does not run this script; `type="application/ld+json"` tells it the content is data. Test your markup with Google's **Rich Results Test** and the **Schema Markup Validator** at validator.schema.org.

> **Real-world example:** Your portfolio adds JSON-LD of type `ProfessionalService` to the home page, generates an Open Graph image with Next.js's `opengraph-image` file convention, and produces `sitemap.xml` and `robots.txt` from `sitemap.ts` and `robots.ts`. All of it depends on `site.siteUrl`, which is why the README says to set your real domain: canonical URLs, the sitemap and Open Graph URLs must be absolute and correct.

### `sitemap.xml` and `robots.txt`

```text
# https://pillpoint.pk/robots.txt
User-agent: *
Disallow: /admin/
Disallow: /api/
Sitemap: https://pillpoint.pk/sitemap.xml
```

A **sitemap** is an XML file listing the URLs you want search engines to know about, with optional last-modified dates. It helps new and deep pages get discovered. Submit it in **Google Search Console**, Google's free tool for seeing how your site appears in search, which pages are indexed, and which errors Google found.

> **Warning:** `robots.txt` is public, and it is a **request**, not a lock. Well-behaved crawlers obey it; attackers read it to find interesting paths such as `/admin/`. Protect private pages with authentication, never by hiding them in `robots.txt`.

> **In one line:** The `head` tells browsers how to load the page, search engines what it is about, and chat apps how to preview it, so every page needs its own title, description, canonical URL and Open Graph tags.

> **From the past:** In the 1990s early search engines trusted a tag called `<meta name="keywords">`, where a page listed the words it was about. Site owners quickly stuffed it with popular words that had nothing to do with their content, so the tag became a tool for spam. Search engines gave it less and less weight, and in 2009 **Google** stated publicly that it does not use the keywords meta tag in web ranking at all. Google ranks pages on their visible content, their links and signals such as the `title` and structured data instead. The lesson for you: search engines reward what users actually see, so spend your effort on a clear title, a real description and good content, not on hidden tricks.

## 11.15 Accessibility

**Accessibility** (often shortened to **a11y**: "a", 11 letters, "y") means building pages that everyone can use, including people who:

- are blind or have low vision, and use a **screen reader** (software that reads the page aloud, such as NVDA and JAWS on Windows, VoiceOver on macOS and iOS, TalkBack on Android, and Orca on Linux) or screen magnification;
- are colour-blind;
- cannot use a mouse and navigate with a **keyboard**, a switch device or voice control;
- are deaf or hard of hearing and need captions;
- have cognitive or learning disabilities and need clear, predictable pages;
- are temporarily limited: a broken arm, bright sunlight on a phone, a noisy bus, a slow connection.

> **The problem it solved:** As the web became the place for banking, government services, jobs and education, people with disabilities were locked out by pages that only worked with a mouse and good eyesight. In 1997 the W3C started the **Web Accessibility Initiative (WAI)**, which published the **Web Content Accessibility Guidelines (WCAG)**. WCAG 2.0 (2008) defined testable success criteria at three levels: A, AA and AAA. WCAG 2.1 (2018) added criteria for mobile and low vision, and **WCAG 2.2** (2023) added more, such as minimum target sizes and visible focus. Many laws, including the European Accessibility Act and the US ADA in court rulings, point to WCAG level **AA** as the standard.

WCAG is organised by four principles, remembered as **POUR**:

| Principle | Meaning | Examples |
|---|---|---|
| **Perceivable** | Users can see or hear the content in some way | `alt` text, captions, enough colour contrast, not relying on colour alone |
| **Operable** | Users can use every control | Keyboard access, visible focus, no keyboard traps, enough time, large enough targets |
| **Understandable** | Users can understand the content and controls | `lang` attribute, clear labels, helpful error messages, predictable navigation |
| **Robust** | It works with current and future assistive technology | Valid HTML, correct names and roles for controls |

> **Key idea:** Most accessibility comes **free** from semantic HTML. A real `button`, a connected `label`, headings in order, landmarks, `alt` on images and `lang` on the `html` element already solve a large share of common problems. ARIA and custom code are for the remaining cases, not a replacement for correct elements.

### The accessibility tree

From the DOM, the browser builds a second tree for assistive technology: the **accessibility tree**. Each important node gets:

| Property | Meaning | Example |
|---|---|---|
| **Role** | What it is | `button`, `link`, `heading` (level 2), `textbox`, `checkbox`, `navigation` |
| **Name** | What it is called | "Search", "Email address", "Pillpoint home" |
| **State** | Its current condition | checked, expanded, disabled, invalid, required |
| **Value** | Its current value | The text in a textbox, a slider's number |

A screen reader announces these: "Email address, edit text, required, invalid entry". You can inspect the accessibility tree in Chrome DevTools: Elements panel → **Accessibility** tab.

The **accessible name** is computed in priority order:

1. `aria-labelledby` (the text of other elements, referenced by `id`)
2. `aria-label` (a string you write)
3. The native source: a `label` for inputs, `alt` for images, `caption` for tables, `legend` for fieldsets, or the **text content** for buttons, links and headings
4. `title` (a last resort)

### Keyboard access and focus

Many users never touch a mouse. Test every page with only the keyboard:

| Key | Action |
|---|---|
| **Tab** / **Shift+Tab** | Move focus to the next / previous interactive element |
| **Enter** | Follow a link, press a button, submit a form |
| **Space** | Press a button, toggle a checkbox, scroll the page |
| **Arrow keys** | Move between radio buttons, options in a `select`, items in menus and tabs |
| **Escape** | Close a dialog, a popover or a menu |

**Focusable by default:** links with `href`, `button`, `input`, `select`, `textarea`, `summary`, and elements with `contenteditable`. Everything else needs `tabindex`.

| `tabindex` value | Effect |
|---|---|
| `0` | Add the element to the normal Tab order, in document order |
| `-1` | Focusable with JavaScript (`element.focus()`), but **not** reachable with Tab. Used for moving focus to a heading or a dialog |
| Positive (`1`, `2`, ...) | Jumps to the front of the Tab order. **Never use it**: it breaks the natural order and becomes impossible to maintain |

> **Common mistake:** Removing the focus outline with `outline: none` because the designer does not like it. Keyboard users then have no idea where they are on the page, which is like hiding the mouse cursor. Instead, design a clear focus style and use the `:focus-visible` pseudo-class (Chapter 12), which shows the ring for keyboard users but not after a mouse click. Your portfolio uses visible 2-pixel accent focus rings for exactly this reason.

> **Key idea:** **Tab order follows DOM order.** If CSS moves things visually (with `order` in Flexbox, Grid placement or absolute positioning), keyboard focus still follows the HTML source, and it jumps around the screen confusingly. Put elements in the HTML in a logical order first; use CSS layout without fighting it.

### A skip link

On every page, a keyboard user must Tab through the logo and every menu link before reaching the content. A **skip link** is the first focusable element on the page and jumps straight to `main`.

```html
<body>
  <a class="skip-link" href="#main">Skip to main content</a>
  <header>...many navigation links...</header>
  <main id="main" tabindex="-1">
    <h1>Find a medicine near you</h1>
  </main>
</body>
```

```css
.skip-link {
  position: absolute;
  left: 1rem;
  top: -100px;                    /* off-screen until focused */
}
.skip-link:focus {
  top: 1rem;                      /* slides into view when a keyboard user presses Tab */
}
```

### ARIA

**ARIA** (Accessible Rich Internet Applications), published by the W3C (WAI-ARIA 1.0 became a Recommendation in 2014), is a set of attributes that change what the accessibility tree reports: roles, names, states and relationships. It changes **only** what assistive technology hears. It adds **no** behaviour: `role="button"` does not make a `div` focusable or respond to Enter.

> **Key idea:** **The first rule of ARIA:** if a native HTML element or attribute already has the meaning and behaviour you need, use it instead of adding ARIA. A `button` beats `div role="button"`. A `nav` beats `div role="navigation"`. Surveys of large numbers of home pages (such as WebAIM's yearly "Million" report) have repeatedly found that pages with ARIA tend to have **more** detected accessibility errors, not fewer, because ARIA is easy to misuse.

The ARIA attributes you will actually use:

| Attribute | Purpose | Example |
|---|---|---|
| `aria-label` | Gives a name when there is no visible text | `<button aria-label="Close">×</button>` |
| `aria-labelledby` | Uses other visible text as the name | `<section aria-labelledby="results-title">` |
| `aria-describedby` | Extra description, read after the name | Linking an input to its hint or error text |
| `aria-hidden="true"` | Hides decorative content from assistive technology | Icons next to text, decorative SVGs |
| `aria-expanded` | Whether a controlled section is open | A menu button: `aria-expanded="false"` |
| `aria-controls` | Which element this control opens or changes | `aria-controls="mobile-menu"` |
| `aria-current` | The current item in a set | `aria-current="page"` on the active nav link |
| `aria-live` | Announce changes to this region without moving focus | `aria-live="polite"` on a results count |
| `aria-invalid` | The field's value is invalid | Set after failed validation |
| `aria-required` | The field is required (native `required` already does this) | Only on custom controls |
| `role` | Overrides the element's role | `role="alert"`, `role="status"`, `role="tablist"` |

```html
<!-- A mobile menu toggle -->
<button type="button" aria-expanded="false" aria-controls="mobile-menu" id="menu-button">
  <svg aria-hidden="true" focusable="false" width="24" height="24"><!-- icon --></svg>
  Menu
</button>
<nav id="mobile-menu" aria-label="Main" hidden>
  <ul>
    <li><a href="/" aria-current="page">Home</a></li>
    <li><a href="/search">Search</a></li>
  </ul>
</nav>

<script>
  const menuButton = document.getElementById("menu-button");
  const menu = document.getElementById("mobile-menu");
  menuButton.addEventListener("click", () => {
    const open = menuButton.getAttribute("aria-expanded") === "true";
    menuButton.setAttribute("aria-expanded", String(!open)); // tells screen readers
    menu.hidden = open;                                        // actually shows or hides
  });
</script>

<!-- Announce search results without moving the user's focus -->
<p aria-live="polite" id="results-status">12 pharmacies found</p>
```

> **Difference:** **`aria-label` vs `aria-labelledby` vs `aria-describedby`.** `aria-label` sets the name from a **string** you write, which is invisible on screen (and is not translated by browser translation tools). `aria-labelledby` sets the name from **visible text elsewhere** on the page, by `id`, so what users see and hear stays the same; prefer it when the text exists. `aria-describedby` does not change the name; it adds a **description** read after the name, such as a hint ("13 digits, no dashes") or an error message.

> **Difference:** **`hidden` vs `aria-hidden="true"` vs visually hidden.** The `hidden` attribute (or CSS `display: none`) hides the content from **everyone**. `aria-hidden="true"` hides it **only from assistive technology** while it stays visible; use it for decorative icons. A **visually hidden** CSS class (often called `sr-only`, as in Tailwind) hides content **only from sight** while screen readers still read it; use it for extra context such as "(opens in a new tab)". Never put `aria-hidden="true"` on anything focusable, or keyboard users will land on an element that screen readers cannot see.

> **Difference:** **`aria-live="polite"` vs `"assertive"` (and `role="status"` vs `role="alert"`).** A `polite` region is announced when the screen reader finishes what it is currently saying; use it for "12 results found" or "Saved". An `assertive` region **interrupts** immediately; use it only for urgent errors. `role="status"` behaves like a polite live region and `role="alert"` like an assertive one. The live region must exist in the page **before** its content changes, or many screen readers will not notice the change.

> **Common mistake:** Adding ARIA that contradicts the element: `<button role="link">`, `<h2 role="button">`, or `aria-label` on a `div` with no role (many screen readers ignore names on generic elements). Another frequent one is `aria-label` on a link whose visible text is different, so a voice-control user says "click Search" and nothing happens, because the accessible name is "Find medicines". Keep the accessible name the same as, or starting with, the visible text.

### Other essentials

- **Colour contrast:** normal text needs a contrast ratio of at least **4.5:1** against its background, and large text (about 24 px, or 18.66 px bold) at least **3:1** (WCAG AA). Check in DevTools (click a colour in the Styles panel) or with WebAIM's contrast checker.
- **Never rely on colour alone:** "fields in red are required" fails colour-blind users. Add text or an icon: "Required".
- **Target size:** make tap targets comfortably large; WCAG 2.2 AA asks for at least 24 × 24 CSS pixels, and 44 × 44 is a common design guideline for touch.
- **Motion:** respect the user's "reduce motion" setting with `prefers-reduced-motion` (Chapter 12).
- **Time limits and auto-moving content:** give users a way to pause carousels and extend time-outs.
- **Error messages:** say what went wrong and how to fix it, next to the field, linked with `aria-describedby`.

### Testing accessibility

```bash
# Automated checks from the terminal
npx @axe-core/cli http://localhost:3000        # axe: a widely used rule engine
npx lighthouse http://localhost:3000 --only-categories=accessibility --view
```

Tools catch only part of the problems: they can see that an image has no `alt`, but not that the `alt` is wrong. A complete check includes:

1. **Automated tools:** Lighthouse in Chrome DevTools, the axe DevTools extension, WAVE, and `eslint-plugin-jsx-a11y` in React projects.
2. **Keyboard test:** unplug the mouse; can you reach and use everything, and always see where focus is?
3. **Screen-reader test:** try NVDA (free, Windows), VoiceOver (built into macOS and iOS, Cmd+F5 on a Mac), TalkBack (Android) or Orca (Linux).
4. **Zoom test:** zoom the browser to 200% and 400%; nothing should be cut off or overlap.

> **Real-world example:** BloodBridge is used in emergencies, often by stressed relatives on old phones in bright hospital corridors. Accessibility features help everyone here: large, high-contrast "Request blood" buttons, a form that works with auto-fill, clear error text instead of red borders only, and `aria-live="polite"` announcements such as "8 donors found within 10 km" so a screen-reader user hears the result without hunting for it.

> **In one line:** Accessibility starts with semantic HTML, keyboard access and visible focus; ARIA only fills the gaps, and testing with real tools and a real keyboard finds what you missed.

> **From the past:** In 2016 **Guillermo Robles**, a blind man in California, sued **Domino's Pizza** because he could not order a pizza on its website or app with his screen reader. Domino's argued that the US disability law, the ADA, did not cover websites. In 2019 a federal appeals court disagreed and ruled that the site and app had to be accessible, and later that year the US Supreme Court declined to hear Domino's appeal. The case became a well-known warning to every company that sells online. The lesson for you: an inaccessible checkout is a legal and business risk, not only a design flaw, and fixing it with semantic HTML is far cheaper than fixing it in court.

## 11.16 How the browser turns HTML into pixels

Chapter 2 followed a request from the address bar to the server and back. This section picks up the story when the first bytes of HTML arrive.

> **The problem it solved:** Before HTML5, the specifications described what valid HTML looked like but not what browsers should do with **invalid** HTML, which was most of the web. Each browser invented its own error recovery, so the same broken page produced different DOM trees in Internet Explorer, Firefox and Safari, and scripts behaved differently. The WHATWG spent years studying real pages and wrote a precise **parsing algorithm** that says exactly how to handle every possible input, including every mistake. Since browsers adopted it (around 2010 to 2012), the same HTML produces the same DOM in every modern browser.

### From bytes to DOM

```text
Bytes from the network
3C 21 64 6F 63 74 79 70 65 ...
        │  decode using the charset (UTF-8)
        ▼
Characters
<!doctype html><html lang="en"><head>...
        │  tokenizer: recognise tags, attributes, text
        ▼
Tokens
DOCTYPE · StartTag(html, lang=en) · StartTag(head) · ...
        │  tree builder: create nodes, apply nesting
        │  and error-recovery rules
        ▼
DOM tree
document → html → head, body → ...
```

Three properties of this process explain most performance advice:

1. **It is incremental.** The browser does not wait for the whole file. It parses and can even start displaying the page while the rest is still downloading. This is why streaming HTML (sending the top of the page first) makes pages feel fast, and why Next.js streams Server Component output (Chapter 17).
2. **It is single-threaded.** Parsing happens on the browser's **main thread**, the same thread that runs your JavaScript and handles clicks.
3. **Scripts can stop it.** A classic `script` element may call `document.write()` and change the HTML that comes next, so the parser must **pause**, download the script, run it, and only then continue (section 11.17).

> **Note:** To reduce the cost of those pauses, browsers run a **preload scanner** (also called a speculative parser). While the main parser is blocked on a script, this lightweight scanner reads ahead in the raw HTML and starts downloading images, stylesheets and scripts it finds. It only sees resources written in the HTML, not ones added later by JavaScript, which is one more reason to put important images in the HTML instead of injecting them from scripts or CSS.

### The critical rendering path

The **critical rendering path** is the sequence of steps the browser must finish before it can draw the first pixels:

```text
 HTML ──► DOM ─────────┐
                       ├──► Render tree ──► Layout ──► Paint ──► Composite
 CSS  ──► CSSOM ───────┘   (visible nodes  (sizes and  (fill in   (combine
                            + their styles) positions)  pixels)    layers on
                                                                   the GPU)
          JavaScript can read and change both the DOM and the CSSOM
```

| Step | What happens |
|---|---|
| **DOM** | Built from the HTML, as above |
| **CSSOM** | The CSS Object Model: every stylesheet parsed into rules |
| **Render tree** | The DOM and CSSOM combined: only **visible** nodes (not `head`, not `display: none`), each with its final computed styles |
| **Layout** (or *reflow*) | Calculates the exact size and position of every box, starting from the viewport width |
| **Paint** | Turns each box into pixels: text, colours, borders, shadows, images, often in several layers |
| **Composite** | Puts the layers together in the right order, usually on the GPU, and shows the frame |

> **Key idea:** **CSS is render-blocking.** The browser will not paint anything until it has downloaded and parsed the CSS in the `head`, because painting with incomplete styles would show unstyled content and then jump (a "flash of unstyled content"). **Classic scripts are parser-blocking.** The parser stops at a classic `script` until it has been downloaded and run. A fast first paint therefore means: small CSS delivered early, and no blocking scripts in the `head`.

> **Analogy:** Building the page is like constructing our building from a plan that arrives by fax, one page at a time. The builders (the parser) put up walls as each page arrives. The interior designer's instructions (CSS) must arrive before anyone is allowed to see a room, so the opening is delayed until they are in. A classic script is a manager who arrives and says "stop all work until I have read my notes", because the notes might change the plan.

After the first paint, the last three steps run again whenever something changes. Changing a box's size or position triggers layout, paint and composite; changing only a colour triggers paint and composite; changing only `transform` or `opacity` can often skip straight to composite, which is why animations should use those two properties (Chapter 12).

### Events during loading

```html
<script>
  document.addEventListener("DOMContentLoaded", () => {
    // The HTML is fully parsed and the DOM is built; deferred scripts have run.
    // Images, iframes and fonts may still be loading.
    console.log("DOM ready");
  });

  window.addEventListener("load", () => {
    // Everything has loaded: images, stylesheets, iframes.
    console.log("Page fully loaded");
  });
</script>
```

> **Difference:** **`DOMContentLoaded` vs `load`.** `DOMContentLoaded` fires when the HTML has been parsed and the DOM is complete; it is the right moment to attach event handlers. `load` fires later, when every image, stylesheet and iframe has also finished. Waiting for `load` to make a page interactive can delay it by seconds on a slow connection.

> **In one line:** The browser streams bytes into a DOM, combines it with the CSSOM into a render tree, then lays out, paints and composites, and anything that blocks those steps delays the first pixels.

## 11.17 Scripts, resource hints and loading performance

### `defer`, `async` and modules

How you include a script decides whether it blocks the parser.

```html
<!-- 1. Classic script: blocks parsing while it downloads AND runs -->
<script src="/legacy.js"></script>

<!-- 2. defer: downloads in parallel, runs after parsing, in order -->
<script src="/vendor.js" defer></script>
<script src="/app.js" defer></script>         <!-- always runs after vendor.js -->

<!-- 3. async: downloads in parallel, runs as soon as it arrives, in any order -->
<script src="https://www.googletagmanager.com/gtag/js?id=G-XXXX" async></script>

<!-- 4. Module: deferred by default, supports import/export, strict mode -->
<script type="module" src="/main.js"></script>

<!-- 5. Inline script: runs immediately; defer and async have no effect on it -->
<script>window.APP_VERSION = "1.4.0";</script>
```

```text
Time ─────────────────────────────────────────────────────────►

Classic   HTML parsing ███████░░░░░░░░░░░░██████████
          script            ▓▓▓▓download▓▓▓▓▒▒run▒▒
                            (parser waits)

defer     HTML parsing ███████████████████████████████
          script            ▓▓▓▓download▓▓▓▓       ▒▒run▒▒
                                    (runs after parsing ends,
                                     before DOMContentLoaded)

async     HTML parsing ███████████████░░░░░░██████████
          script            ▓▓▓▓download▓▓▓▒▒run▒▒
                                    (runs the moment it arrives;
                                     parsing pauses while it runs)

█ parsing   ░ parser paused   ▓ downloading   ▒ executing
```

| | Blocks parsing while downloading? | When it runs | Order between scripts | Use for |
|---|---|---|---|---|
| Classic | Yes | Immediately when reached | Document order | Almost nothing today |
| `defer` | No | After the HTML is parsed, before `DOMContentLoaded` | Document order | Your own app code that needs the DOM |
| `async` | No | As soon as it has downloaded | Whichever finishes first | Independent third-party scripts: analytics, ads |
| `type="module"` | No | Like `defer` (or like `async` if you add `async`) | Document order | Modern code using `import` |

> **Difference:** **`defer` vs `async`.** Both download without blocking the parser. `defer` waits until the HTML is fully parsed and then runs scripts **in the order they appear**, so it is safe for code that depends on other scripts and on the DOM. `async` runs each script **the moment it arrives**, in unpredictable order, possibly before the DOM is complete, so it suits scripts that depend on nothing, like analytics.

> **Common mistake:** Putting `<script src="app.js"></script>` in the `head` and then calling `document.getElementById("search")` at the top of the script. The script runs before the `body` has been parsed, so the element does not exist yet and you get `null`, followed by `TypeError: Cannot read properties of null`. The old fix was moving scripts to the end of the `body`. The modern fix is `defer` (or `type="module"`) in the `head`, which starts the download early **and** runs after parsing.

> **Note:** `<script nomodule src="legacy.js"></script>` runs only in browsers that do **not** support modules. It was used to ship a separate build for very old browsers. Every current browser supports modules, so you will mainly see it in older projects.

### Resource hints

Resource hints tell the browser about work it can start early.

```html
<!-- Open the connection (DNS + TCP + TLS) to an origin you will use soon -->
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />

<!-- Only resolve the DNS name: cheaper, a fallback for many third-party origins -->
<link rel="dns-prefetch" href="https://maps.googleapis.com" />

<!-- Download a resource needed for THIS page that the parser would find late -->
<link rel="preload" href="/fonts/archivo.woff2" as="font" type="font/woff2" crossorigin />
<link rel="preload" href="/hero.webp" as="image" fetchpriority="high" />

<!-- Preload a JavaScript module and its dependencies -->
<link rel="modulepreload" href="/main.js" />

<!-- Low-priority download of something the NEXT page will probably need -->
<link rel="prefetch" href="/search" />
```

> **Difference:** **`preload` vs `prefetch` vs `preconnect`.** `preload` means "this page needs this file **now**; fetch it with high priority" (a font, the hero image). `prefetch` means "the user will **probably** need this on the **next** page; fetch it when idle". `preconnect` downloads nothing; it only sets up the **connection** to another origin so the first real request from there is faster. Preloading too many things competes for bandwidth and makes the page slower, so preload only the few files that matter for the first view.

> **Tip:** You rarely write these by hand in Next.js. `next/font` self-hosts fonts and preloads them, `next/image` with the hero image's priority setting preloads the LCP image, `next/link` prefetches pages in the viewport, and `next/script` offers `strategy="afterInteractive"` and `"lazyOnload"` for third-party scripts (Chapter 17). Understanding the HTML underneath tells you what those helpers are doing.

### Core Web Vitals

Google measures real users' experience with three **Core Web Vitals**, and uses them as one signal in search ranking:

| Metric | Measures | "Good" threshold | Typical HTML causes and fixes |
|---|---|---|---|
| **LCP** (Largest Contentful Paint) | How quickly the main content appears | 2.5 s or less | Hero image lazy-loaded or not preloaded; render-blocking CSS and scripts; large unoptimised images |
| **CLS** (Cumulative Layout Shift) | How much content jumps around while loading | 0.1 or less | Images, iframes and ads without `width`/`height`; content inserted above existing content; fonts swapping |
| **INP** (Interaction to Next Paint) | How quickly the page responds to clicks, taps and key presses | 200 ms or less | Too much JavaScript on the main thread; heavy event handlers |

INP replaced the older First Input Delay (FID) metric in March 2024. Measure them with Lighthouse and the **Performance** panel in Chrome DevTools, PageSpeed Insights (which also shows field data from real Chrome users), and the `web-vitals` npm package in your own analytics.

> **Real-world example:** The portfolio README says the particle engine is "code-split (`next/dynamic`, client-only) so it never blocks the hero's LCP", and that the stage has a "reserved stage height". In HTML terms: the `h1` and hero photo are in the initial HTML so the preload scanner finds them immediately; the heavy canvas script is loaded after first paint; and the hero area has a fixed height in CSS so nothing shifts when the canvas appears, keeping CLS near zero.

> **In one line:** Use `defer` or modules for your scripts, `async` for independent third-party scripts, preload only what the first view needs, and give media fixed dimensions to protect the Core Web Vitals.

> **Looking ahead:** Resource hints tell the browser what to fetch early. The newer **Speculation Rules API** goes further: a small JSON block in a `script type="speculationrules"` tag tells the browser which pages the user is likely to visit next, so it can prefetch them or even fully prerender them in the background. A click on such a link can then show the next page almost instantly. Chromium browsers support it today, and some large sites and platforms have already turned it on. Expect frameworks and hosting platforms to add speculation rules by default, as they did with image optimisation. What to learn now: the loading basics in this section, plus how prefetching affects your analytics and server load, because a prerendered page is requested before the user clicks.

## 11.18 HTML in React: JSX

React components do not return HTML. They return **JSX**, a syntax that looks like HTML but is converted to JavaScript function calls. React then creates the real DOM elements (in the browser) or HTML text (on the server, in Next.js). Because JSX is JavaScript, it follows JavaScript's rules and uses DOM **property** names (section 11.4), not HTML attribute names.

```tsx
// A Pillpoint search form written in JSX (React 19 / Next.js)
export function SearchForm() {
  return (
    <form action="/search" method="get" role="search" className="search-form">
      <label htmlFor="q">Medicine name</label>
      <input
        id="q"
        name="q"
        type="search"
        required
        autoComplete="off"
        enterKeyHint="search"
        aria-describedby="q-hint"
      />
      <p id="q-hint">For example: Panadol 500 mg</p>
      <button type="submit" style={{ minWidth: 120 }}>
        Search
      </button>
    </form>
  );
}
```

### HTML vs JSX differences

| HTML | JSX | Why |
|---|---|---|
| `class="card"` | `className="card"` | `class` is a reserved word in JavaScript |
| `for="email"` | `htmlFor="email"` | `for` is a reserved word in JavaScript |
| `<br>`, `<img ...>` | `<br />`, `<img ... />` | Every element must be closed |
| `<div />` is invalid | `<div />` is fine | In JSX, any element can be self-closing |
| `tabindex`, `maxlength`, `autocomplete`, `readonly` | `tabIndex`, `maxLength`, `autoComplete`, `readOnly` | Most attributes are camelCase (DOM property names) |
| `onclick="save()"` | `onClick={save}` | Event handlers are camelCase and take a **function**, not a string |
| `style="color: red; font-size: 14px"` | `style={{ color: "red", fontSize: 14 }}` | `style` takes an object with camelCase keys; numbers mean pixels for most properties |
| `<!-- comment -->` | `{/* comment */}` | Comments are JavaScript comments inside braces |
| `checked` (presence) | `checked={true}` or `checked`; `disabled={isSaving}` | Boolean props; `false` removes the attribute |
| `value="Ali"` on an input | `defaultValue="Ali"` (uncontrolled) or `value={name}` with `onChange` (controlled) | `value` in React makes the input **controlled** (Chapter 16) |
| `<textarea>Hi</textarea>` | `<textarea defaultValue="Hi" />` | React sets the value as a prop |
| `<select>` with `selected` on an option | `<select defaultValue="gujrat">` | React uses `value`/`defaultValue` on the `select` |
| `aria-label`, `data-id` | `aria-label`, `data-id` | **Exception:** `aria-*` and `data-*` stay lowercase with hyphens |
| Several top-level elements | One root, or a **Fragment** `<>...</>` | A component returns one value |
| Text with `{` or `}` | `{"{"}` | Braces start a JavaScript expression |

```tsx
type Donor = { id: number; name: string; bloodGroup: string; distanceKm: number };

export function DonorList({ donors }: { donors: Donor[] }) {
  if (donors.length === 0) {
    return <p role="status">No donors found within 10 km.</p>;
  }

  return (
    <>
      {/* The count is announced to screen readers when it changes */}
      <p role="status">{donors.length} donors found</p>
      <ul className="donor-list">
        {donors.map((donor) => (
          // key goes on the outermost element returned from map: here, the li
          <li key={donor.id}>
            <article aria-labelledby={`donor-${donor.id}`}>
              <h3 id={`donor-${donor.id}`}>{donor.name}</h3>
              <p>
                {donor.bloodGroup}, {donor.distanceKm.toFixed(1)} km away
              </p>
            </article>
          </li>
        ))}
      </ul>
    </>
  );
}
```

> **Key idea:** **JSX escapes text automatically.** `{donor.name}` is inserted as text, so a name like `<img src=x onerror=alert(1)>` is shown literally and never becomes HTML. This protects you from most cross-site scripting. The only way to insert raw HTML is the deliberately scary `dangerouslySetInnerHTML={{ __html: html }}`, and you must sanitise that HTML first (for example with DOMPurify) if any part of it came from a user.

> **Difference:** **JSX vs HTML templates.** HTML is a document format the browser parses directly. JSX is a JavaScript syntax extension that a compiler (SWC in Next.js, esbuild in Vite, or Babel) turns into calls such as `jsx("li", { children: ... })`. That is why JSX can contain any JavaScript expression in braces, why it needs one root, and why it uses JavaScript property names.

### Where the `html` and `body` come from in Next.js

In a Next.js App Router project, you write the document structure once, in the root layout:

```tsx
// src/app/layout.tsx
import type { Metadata } from "next";
import type { ReactNode } from "react";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "Pillpoint", template: "%s | Pillpoint" },   // per-page titles
  description: "Find medicines in stock at pharmacies near you.",
  metadataBase: new URL("https://pillpoint.pk"),                  // for absolute OG URLs
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>
        <a className="skip-link" href="#main">Skip to main content</a>
        {children}
      </body>
    </html>
  );
}
```

Next.js adds the doctype, `meta charset`, `meta viewport`, the `title`, the `meta` tags generated from `metadata`, the CSS links and the script tags for you. You never write a `head` element by hand in the App Router.

> **Common mistake:** Invalid nesting in JSX. JSX does not check HTML content models, so it happily compiles `<p><div>...</div></p>`, `<a href="/x"><a href="/y">...</a></a>`, `<button><button /></button>` or `<ul><div /></ul>`. On the server, React outputs that HTML; the browser's parser repairs it into a different tree (section 11.4); and React reports a **hydration** error ("In HTML, `div` cannot be a descendant of `p`") because the DOM does not match. The cure is the same as in plain HTML: follow the nesting rules. Watch for components that hide a `div` inside: a `<p>` that wraps `<Badge />` breaks if `Badge` returns a `div`.

> **In one line:** JSX is JavaScript that describes HTML, using DOM property names such as `className` and `htmlFor`, closing every tag, and escaping text by default, but the HTML rules for meaning and nesting still apply.

> **From the past:** In October 2005 a young developer named **Samy Kamkar** found that **MySpace** let users put some HTML into their profile pages and only partly filtered out scripts. He hid JavaScript in his own profile that added him as a friend, and copied itself onto the profile of anyone who viewed it, along with the line "but most of all, samy is my hero". Each infected profile infected its own visitors, and within about a day more than a million profiles carried the code, so MySpace had to take the site down to clean it. The **Samy worm** became the classic example of stored cross-site scripting (XSS), and Kamkar later faced criminal charges for it. The lesson for you: never insert user-supplied text into a page as HTML, which is exactly the mistake that JSX's automatic escaping and DOMPurify protect you from.

## 11.19 Validating and debugging HTML

Browsers never show HTML errors; they silently repair them. You need tools to find them.

```bash
# The W3C Nu HTML Checker: paste a URL or upload a file at validator.w3.org/nu

# html-validate: a fast offline validator you can run in CI
npm install -D html-validate
npx html-validate "public/**/*.html"

# Lighthouse: performance, accessibility, best practices and SEO in one report
npx lighthouse http://localhost:3000 --view

# In React projects, catch accessibility mistakes while typing
npm install -D eslint-plugin-jsx-a11y
```

| Tool | Finds |
|---|---|
| W3C Nu HTML Checker / `html-validate` | Invalid nesting, missing required attributes, duplicate `id`s, unknown elements |
| Chrome DevTools **Elements** panel | The real DOM after repairs and JavaScript; edit HTML live to experiment |
| DevTools **Accessibility** pane | Each element's role, name and state; the full accessibility tree |
| DevTools **Issues** panel | Form fields without labels, missing `autocomplete`, other problems Chrome detects |
| **Lighthouse** | Missing `alt`, low contrast, missing meta description, non-crawlable links, render-blocking resources |
| `eslint-plugin-jsx-a11y` | JSX accessibility mistakes at write time: missing `alt`, click handlers on non-interactive elements |

> **Common mistake:** Duplicate `id` values, usually from rendering the same component twice (two search forms that both use `id="q"`). Labels then point at the wrong input, `aria-labelledby` reads the wrong text, and `getElementById` returns only the first one. In React, generate unique IDs with the `useId()` hook instead of hard-coding them in reusable components.

> **Tip:** In the Elements panel, right-click a node and choose **Break on → subtree modifications** to pause JavaScript at the exact line that changes that part of the DOM. It is the fastest way to answer "what keeps changing this element?".

> **In one line:** Browsers hide HTML errors, so validate with a checker, inspect the real DOM and accessibility tree in DevTools, and run Lighthouse before you ship.

> **Looking ahead:** The **European Accessibility Act** began to apply in June 2025 to many products and services sold to people in the EU, including online shops, banking and e-books, and other countries are tightening similar rules. Expect accessibility checks to become a normal part of the build, in the same way that linting and tests already are: automated tools such as axe running in CI, and teams blocking a merge when a page loses its labels or contrast. Expect clients, including those outside Europe, to ask for WCAG AA in contracts more often. What to learn now: run html-validate, axe and Lighthouse on your own projects, and learn to fix what they report, because this skill is likely to move from "nice to have" to a hiring requirement.

## 11.20 Putting it all together: the Pillpoint medicine search page

We will now write one complete page that uses almost everything in this chapter: a Pillpoint page that shows which nearby pharmacies have a medicine in stock. It is plain HTML with a little JavaScript, so you can open it without any framework. Afterwards we will see how the same structure appears in Next.js.

### The project

```bash
mkdir -p ~/code/pillpoint-static/{images,og} && cd ~/code/pillpoint-static
touch index.html styles.css app.js
npm init -y
npm install -D html-validate serve
npx serve .                      # open the printed http://localhost:3000 address
```

```text
pillpoint-static/
├── index.html        the page: structure and meaning
├── styles.css        the look (Chapter 12)
├── app.js            small enhancements, loaded with defer
├── images/           pharmacy photos in several sizes and formats
├── og/               the 1200 × 630 Open Graph preview image
├── package.json      dev tools: html-validate and serve
└── node_modules/     installed dev tools (never committed)
```

### `index.html`

```html
<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>Panadol 500 mg in stock near Gujrat | Pillpoint</title>
  <meta name="description"
        content="Pharmacies near Gujrat with Panadol 500 mg in stock: prices, distance
                 and opening hours, updated daily." />
  <link rel="canonical" href="https://pillpoint.pk/medicines/panadol-500mg" />

  <meta property="og:type" content="website" />
  <meta property="og:title" content="Panadol 500 mg in stock near Gujrat" />
  <meta property="og:description" content="Prices, distance and opening hours." />
  <meta property="og:url" content="https://pillpoint.pk/medicines/panadol-500mg" />
  <meta property="og:image" content="https://pillpoint.pk/og/panadol-500mg.png" />
  <meta name="twitter:card" content="summary_large_image" />

  <link rel="icon" href="/favicon.ico" sizes="32x32" />
  <meta name="theme-color" content="#0b0907" />

  <link rel="stylesheet" href="styles.css" />
  <script src="app.js" defer></script>

  <script type="application/ld+json">
  {
    "@context": "https://schema.org",
    "@type": "WebSite",
    "name": "Pillpoint",
    "url": "https://pillpoint.pk"
  }
  </script>
</head>
<body>
  <a class="skip-link" href="#main">Skip to main content</a>

  <header class="site-header">
    <a href="/" class="logo">
      <img src="images/logo.svg" alt="Pillpoint home" width="120" height="32" />
    </a>
    <nav aria-label="Main">
      <ul>
        <li><a href="/" aria-current="page">Search</a></li>
        <li><a href="/pharmacies">Pharmacies</a></li>
        <li><a href="/about">About</a></li>
      </ul>
    </nav>
  </header>

  <main id="main" tabindex="-1">
    <h1>Panadol 500 mg near Gujrat</h1>

    <search>
      <form action="/medicines" method="get" id="search-form">
        <label for="q">Medicine name</label>
        <input id="q" name="q" type="search" required minlength="2"
               list="medicine-suggestions" autocomplete="off" enterkeyhint="search"
               value="Panadol 500 mg" aria-describedby="q-hint" />
        <datalist id="medicine-suggestions">
          <option value="Panadol 500 mg"></option>
          <option value="Brufen 400 mg"></option>
          <option value="Augmentin 625 mg"></option>
        </datalist>
        <p id="q-hint" class="hint">Type at least 2 letters.</p>

        <fieldset>
          <legend>Show pharmacies that are</legend>
          <label><input type="radio" name="open" value="any" checked /> Any time</label>
          <label><input type="radio" name="open" value="now" /> Open now</label>
          <label><input type="radio" name="open" value="24h" /> Open 24 hours</label>
        </fieldset>

        <label for="radius">Search radius (km)</label>
        <input id="radius" name="radius" type="range" min="1" max="25" value="5" />
        <output id="radius-out" for="radius">5</output> km

        <button type="submit">Search</button>
      </form>
    </search>

    <section aria-labelledby="results-title">
      <h2 id="results-title">Pharmacies with stock</h2>
      <p id="results-status" role="status">2 pharmacies found within 5 km.</p>

      <ul class="results">
        <li>
          <article aria-labelledby="ph-1">
            <picture>
              <source type="image/avif"
                      srcset="images/al-shifa-400.avif 400w, images/al-shifa-800.avif 800w"
                      sizes="(min-width: 768px) 300px, 100vw" />
              <img src="images/al-shifa-800.jpg"
                   srcset="images/al-shifa-400.jpg 400w, images/al-shifa-800.jpg 800w"
                   sizes="(min-width: 768px) 300px, 100vw"
                   alt="The front of Al-Shifa Pharmacy on GT Road"
                   width="800" height="533" loading="lazy" decoding="async" />
            </picture>
            <h3 id="ph-1">Al-Shifa Pharmacy</h3>
            <dl>
              <dt>Distance</dt><dd>1.2 km</dd>
              <dt>Price</dt><dd>Rs 45 per strip</dd>
              <dt>Hours</dt><dd>Open until <time datetime="23:00">11 pm</time></dd>
            </dl>
            <p>
              <a href="tel:+923001234567">Call Al-Shifa Pharmacy</a>
              <a href="/pharmacies/al-shifa">View details for Al-Shifa Pharmacy</a>
            </p>
          </article>
        </li>
        <li>
          <article aria-labelledby="ph-2">
            <h3 id="ph-2">City Medicos</h3>
            <dl>
              <dt>Distance</dt><dd>2.8 km</dd>
              <dt>Price</dt><dd>Rs 42 per strip</dd>
              <dt>Hours</dt><dd>Open 24 hours</dd>
            </dl>
            <p>
              <a href="tel:+923007654321">Call City Medicos</a>
              <a href="/pharmacies/city-medicos">View details for City Medicos</a>
            </p>
          </article>
        </li>
      </ul>
    </section>

    <section aria-labelledby="compare-title">
      <h2 id="compare-title">Compare prices</h2>
      <div class="table-scroll">
        <table>
          <caption>Panadol 500 mg prices, updated today</caption>
          <thead>
            <tr>
              <th scope="col">Pharmacy</th>
              <th scope="col">Distance</th>
              <th scope="col">Price (Rs)</th>
            </tr>
          </thead>
          <tbody>
            <tr><th scope="row">Al-Shifa Pharmacy</th><td>1.2 km</td><td>45</td></tr>
            <tr><th scope="row">City Medicos</th><td>2.8 km</td><td>42</td></tr>
          </tbody>
        </table>
      </div>
    </section>

    <section aria-labelledby="faq-title">
      <h2 id="faq-title">Questions</h2>
      <details name="faq">
        <summary>How fresh is the stock information?</summary>
        <p>Each pharmacy updates its stock at least once a day.</p>
      </details>
      <details name="faq">
        <summary>Can I reserve a medicine?</summary>
        <p>Not yet. Call the pharmacy to ask them to keep it for you.</p>
      </details>
    </section>
  </main>

  <aside aria-label="Safety tip" class="tip">
    <p><strong>Always check the expiry date</strong> before you leave the pharmacy.</p>
  </aside>

  <footer class="site-footer">
    <p><small>&copy; 2026 Pillpoint. Prices are set by each pharmacy.</small></p>
    <p><a href="mailto:hello@pillpoint.pk">hello@pillpoint.pk</a></p>
  </footer>
</body>
</html>
```

### `app.js`: small, progressive enhancements

```javascript
// app.js: loaded with defer, so the DOM is ready when this runs.
// The page already works without it; this only improves it.

const radius = document.getElementById("radius");
const radiusOut = document.getElementById("radius-out");

// Keep the visible number in sync with the slider
radius.addEventListener("input", () => {
  radiusOut.value = radius.value;
});

// Show a friendly validation message next to the field, not only in a bubble
const form = document.getElementById("search-form");
const query = document.getElementById("q");
const hint = document.getElementById("q-hint");

form.addEventListener("submit", (event) => {
  if (!query.checkValidity()) {
    event.preventDefault();
    query.setAttribute("aria-invalid", "true");
    hint.textContent = "Please type at least 2 letters of the medicine name.";
    query.focus();
  }
});

query.addEventListener("input", () => {
  if (query.checkValidity()) {
    query.removeAttribute("aria-invalid");
    hint.textContent = "Type at least 2 letters.";
  }
});
```

### Validating it

Create a configuration file so `html-validate` uses its recommended rules. The recommended preset also enforces a few style preferences: an uppercase `DOCTYPE`, void elements written without `/>`, and non-breaking spaces inside phone-link text. This book writes `<!doctype html>` and `<img ... />` (the style Prettier and JSX use), and our phone links contain words, not numbers, so we switch those three style rules to match:

```json
{
  "extends": ["html-validate:recommended"],
  "rules": {
    "doctype-style": "off",
    "void-style": ["error", { "style": "selfclosing" }],
    "tel-non-breaking": "off"
  }
}
```

Save it as `.htmlvalidate.json`, then run:

```bash
npx html-validate index.html
# No output and exit code 0 means no errors were found
echo $?
```

> **Common mistake:** Putting the slider's `output` element **inside** its `label`, as in `<label for="radius">Within <output>5</output> km</label>`. It looks harmless, but `output` is itself a labelable element, so the label is now attached to two controls, and `html-validate` reports `multiple-labeled-controls`. Place the `output` after the input instead, as in the page above. No browser would ever warn you about this; validators catch it.

Add it to `package.json` so you and your CI pipeline (Chapter 34) run it the same way:

```json
{
  "scripts": {
    "start": "serve .",
    "lint:html": "html-validate \"**/*.html\""
  }
}
```

### Walking through the decisions

| Decision | Section | Why |
|---|---|---|
| `doctype`, `lang`, `charset` and `viewport` first | 11.2 | Standards mode, correct pronunciation, correct encoding, real mobile width |
| Unique `title`, `description`, `canonical` and Open Graph tags | 11.14 | Good search results and rich WhatsApp previews for this exact page |
| `script` with `defer` in the `head` | 11.17 | Download starts early; runs after parsing, so `getElementById` finds the elements |
| Skip link and `main` with `tabindex="-1"` | 11.15 | Keyboard users jump past the header; focus lands on `main` |
| `header`, `nav` with `aria-label`, `main`, `section`, `article`, `aside`, `footer` | 11.6 | Landmarks for screen readers and a clear outline for search engines |
| `aria-current="page"` on the active link | 11.15 | Screen readers say "current page" |
| One `h1`; `h2` per section; `h3` per pharmacy | 11.5 | A correct outline to navigate by headings |
| GET form inside `search` | 11.12 | Searches belong in the URL: shareable, bookmarkable, cacheable |
| Real `label`s, `fieldset` + `legend` for radios, `output` for the slider | 11.12 | Every control has a name; grouped questions are clear |
| `type="search"`, `enterkeyhint`, `datalist`, `minlength`, `required` | 11.12 | The right keyboard, suggestions, and built-in validation |
| `role="status"` on the results count | 11.15 | Updates are announced without moving focus |
| Results as a `ul` of `article`s | 11.6, 11.10 | "List, 2 items"; each pharmacy is self-contained |
| `picture` with AVIF, `srcset`, `sizes`, `width`/`height`, `loading="lazy"` | 11.9 | Small files, no layout shift, no wasted downloads |
| `dl` for distance, price and hours | 11.10 | Name/value pairs |
| Specific link text ("Call Al-Shifa Pharmacy") and `tel:` links | 11.7 | Links make sense out of context and work with one tap |
| A real `table` with `caption` and `scope`, in a scroll wrapper | 11.11 | Data with rows and columns; readable on phones |
| `details name="faq"` | 11.8 | A keyboard-accessible accordion with no JavaScript |
| JavaScript only enhances | 11.12, 11.17 | The page, form and FAQ work even if the script fails to load |

> **Key idea:** This approach is called **progressive enhancement**: start with HTML that works for everyone, add CSS for appearance, and add JavaScript to improve the experience, so that a failure in a higher layer never breaks the lower ones. React and Next.js do not replace this idea; Server Components and Server Actions in Next.js are built around it (Chapter 17).

### The same page in Next.js

In the Pillpoint Next.js app (Chapter 17), the same structure is split into components. The HTML rules do not change; only the syntax does.

```text
pillpoint-web/src/
├── app/
│   ├── layout.tsx                       html, body, skip link, header, footer
│   └── medicines/[slug]/page.tsx        main, h1, metadata for this medicine
└── components/
    ├── SearchForm.tsx                   the search element and form
    ├── PharmacyList.tsx                 the ul of results and the status line
    └── PharmacyCard.tsx                 one article with next/image
```

```tsx
// src/components/PharmacyCard.tsx
import Image from "next/image";

export type Pharmacy = {
  slug: string;
  name: string;
  phone: string;
  distanceKm: number;
  pricePkr: number;
  photo?: { src: string; alt: string };
};

export function PharmacyCard({ pharmacy }: { pharmacy: Pharmacy }) {
  const headingId = `ph-${pharmacy.slug}`;
  return (
    <article aria-labelledby={headingId} className="pharmacy-card">
      {pharmacy.photo && (
        <Image
          src={pharmacy.photo.src}
          alt={pharmacy.photo.alt}
          width={800}
          height={533}
          sizes="(min-width: 768px) 300px, 100vw"   // next/image builds the srcset for you
        />
      )}
      <h3 id={headingId}>{pharmacy.name}</h3>
      <dl>
        <dt>Distance</dt>
        <dd>{pharmacy.distanceKm.toFixed(1)} km</dd>
        <dt>Price</dt>
        <dd>Rs {pharmacy.pricePkr} per strip</dd>
      </dl>
      <p>
        <a href={`tel:${pharmacy.phone}`}>Call {pharmacy.name}</a>
      </p>
    </article>
  );
}
```

`PharmacyList.tsx` renders the `section`, the `role="status"` count and a `ul` whose `li` elements each wrap a `PharmacyCard`, exactly like `DonorList` in section 11.18. `next/image` writes the `srcset`, serves WebP or AVIF, lazy-loads by default and keeps `width` and `height` to prevent layout shift. The page's `generateMetadata` function produces the `title`, `description`, canonical and Open Graph tags you wrote by hand above. The data comes from the NestJS API (Chapter 23), which queries PostgreSQL for pharmacies with stock near the user's location.

## HTML cheat sheet

| Goal | HTML |
|---|---|
| Start a document | `<!doctype html>` · `<html lang="en">` · `<meta charset="utf-8" />` · viewport meta |
| Page structure | `header` · `nav` · `main` (one) · `section` (with heading) · `article` · `aside` · `footer` |
| Outline | One `h1`; `h2`–`h6` in order, never chosen by size |
| Meaningful text | `strong` (importance) · `em` (stress) · `time datetime` · `abbr title` · `code` · `kbd` |
| A link | `<a href="/path">Descriptive text</a>`; external new tab: `target="_blank" rel="noopener noreferrer"` |
| An action | `<button type="button">`; inside forms, `type="submit"` is the default |
| An image | `<img src alt width height>`; below the fold: `loading="lazy"`; hero: `fetchpriority="high"` |
| Responsive image | `srcset="a-400.jpg 400w, a-800.jpg 800w" sizes="(min-width: 768px) 50vw, 100vw"` |
| Modern formats | `picture` with `source type="image/avif"`, then `image/webp`, then `img` |
| A labelled input | `<label for="x">Name</label><input id="x" name="x" autocomplete="name">` |
| Group radios | `fieldset` + `legend` |
| Validation | `required` · `minlength` · `maxlength` · `min` · `max` · `step` · `pattern` · `type` |
| Digits but not a number | `type="text" inputmode="numeric" pattern="[0-9]{6}"` |
| File upload | `method="post" enctype="multipart/form-data"` + `input type="file" accept` |
| Accordion / modal | `details` + `summary` · `dialog` + `showModal()` |
| Video | `video controls poster width height` + `source` + `track kind="captions"` |
| Embed | `iframe title loading="lazy"`; untrusted content: `sandbox` |
| SEO basics | `title` · `meta description` · `link rel="canonical"` · `meta robots` · Open Graph |
| Scripts | `defer` (your code) · `async` (independent) · `type="module"` |
| Icon-only button | `<button aria-label="Close"><svg aria-hidden="true">...</svg></button>` |
| Announce a change | `role="status"` or `aria-live="polite"` (must exist before the change) |
| Validate | `npx html-validate "**/*.html"` · validator.w3.org/nu · Lighthouse |

## Chapter summary

- **HTML** is a declarative markup language that labels content with its meaning. It began with Tim Berners-Lee at CERN around 1990 and today is the WHATWG **HTML Living Standard**.
- Every document starts with `<!doctype html>` (standards mode), an `html` element with `lang`, a `head` with `charset`, `viewport` and `title`, and a `body`.
- An **element** is an opening tag, content and a closing tag; **void elements** have no closing tag; **attributes** add information; **boolean attributes** are true when present.
- The browser builds the **DOM**, a live tree of nodes, and silently **repairs** invalid HTML, which can produce a different tree from the one you wrote and cause React hydration errors.
- Choose text elements by meaning: one `h1`, headings in order, `strong` and `em` for importance and stress, `time` for dates, `lang` and `dir` for Urdu.
- **Semantic HTML** (`header`, `nav`, `main`, `section`, `article`, `aside`, `footer`) gives landmarks, SEO and built-in behaviour. Use `div` and `span` only when nothing else fits.
- **Links** navigate and **buttons** act. Buttons in forms default to `type="submit"`. Never fake buttons with `div`s.
- **Images** need correct `alt` (empty for decoration), `width` and `height` to prevent layout shift, `srcset`/`sizes` or `picture` for the right file, modern formats, and lazy loading only below the fold.
- Use **lists** for groups of items and **tables** (with `caption`, `th` and `scope`) only for tabular data.
- **Forms** need `name` on every field, a connected `label` for every control, the right input type and `inputmode`, `autocomplete`, `fieldset`/`legend` for groups, and built-in validation for convenience, with server-side validation for security.
- `video` and `audio` need controls and captions; every `iframe` needs a `title`; `sandbox` restricts untrusted content.
- The **head** controls SEO and sharing: unique `title` and description, `canonical`, `robots`, **Open Graph**, icons and **JSON-LD** structured data.
- **Accessibility** follows POUR and WCAG 2.2 AA. Semantic HTML, keyboard access, visible focus and skip links come first; **ARIA** only fills gaps, and the first rule of ARIA is not to use it when HTML can do the job.
- The browser parses HTML incrementally into the DOM, builds the CSSOM, then the render tree, then does **layout, paint and composite**. CSS is render-blocking; classic scripts are parser-blocking.
- Use **`defer`** or **modules** for your scripts, **`async`** for independent third-party scripts, and resource hints (`preconnect`, `preload`, `prefetch`) sparingly. **LCP, CLS and INP** measure the result.
- **JSX** uses DOM property names (`className`, `htmlFor`, camelCase), closes every tag, escapes text by default and still must follow HTML's nesting rules.

## Key terms

| Term | Simple meaning |
|---|---|
| HTML | The markup language that describes the structure and meaning of web content |
| WHATWG | The group that maintains the HTML Living Standard |
| Doctype | The first line that puts the browser in standards mode |
| Quirks mode | A compatibility mode that imitates old browser bugs when the doctype is missing |
| Element / tag | The object in the page / the text in angle brackets that creates it |
| Attribute | Extra information in an opening tag, such as `href` or `alt` |
| Void element | An element with no content and no closing tag, such as `img` or `input` |
| Boolean attribute | An attribute that is true when present, whatever its value |
| DOM | The live tree of objects the browser builds from HTML |
| Node | One item in the DOM tree: an element, text or comment |
| Semantic HTML | Using elements whose meaning matches the content |
| Landmark | A major page region (banner, navigation, main) that screen readers can jump to |
| Accessible name | What assistive technology calls an element, such as a button's label |
| Accessibility tree | The browser's tree of roles, names and states for assistive technology |
| ARIA | Attributes that change what assistive technology reports, without adding behaviour |
| Screen reader | Software that reads the page aloud and lets users navigate by keyboard |
| WCAG | The international guidelines for web accessibility; level AA is the common target |
| Alt text | The text alternative for an image |
| `srcset` / `sizes` | A list of image files and widths / how wide the image will be displayed |
| Lazy loading | Delaying a download until it is needed |
| Canonical URL | The one preferred address for a page's content |
| Open Graph | Meta tags that control link previews in social and chat apps |
| Structured data / JSON-LD | Machine-readable descriptions of page content, using schema.org |
| Critical rendering path | The steps from HTML and CSS to the first painted pixels |
| Render-blocking / parser-blocking | Delays painting until loaded / stops HTML parsing until run |
| `defer` / `async` | Run a script after parsing, in order / as soon as it downloads |
| Resource hint | A `link` that asks the browser to connect or download early |
| Core Web Vitals | LCP, CLS and INP: Google's measures of loading, stability and responsiveness |
| Progressive enhancement | Build a working HTML base, then improve it with CSS and JavaScript |
| JSX | React's HTML-like JavaScript syntax |
| Hydration | React attaching to server-rendered HTML in the browser |

## Exercises

1. Create `index.html` with only the minimum valid document (doctype, `html lang`, `head` with `charset`, `viewport` and `title`, and a `body` with an `h1`). Open it with `npx serve .`. Then remove the doctype and run `document.compatMode` in the DevTools console before and after. What values do you see?
2. Write `<p>Donors: <div>Ayesha</div></p>` in a page and inspect the Elements panel. Draw the DOM tree the browser built and explain each difference from what you wrote.
3. Rewrite this "div soup" with semantic elements, keeping the same content: `<div class="top"><div class="menu">...links...</div></div><div class="content"><div class="post"><div class="title">Donate today</div>...</div></div><div class="bottom">©</div>`.
4. Write correct `alt` text (or `alt=""`) for: a BloodBridge logo that links to the home page, a decorative background wave, a photo of a donor at a camp, and a bar chart of donations per month that also has a data table below it.
5. Create a responsive hero image using `picture` with AVIF and WebP sources and a JPEG fallback, with `srcset` widths of 640, 1280 and 1920, a correct `sizes` for an image that is always full width, and the right loading attributes for an image at the top of the page.
6. Build a table of four pharmacies with columns for name, distance, price and stock. Use `caption`, `thead`, `tbody`, and `th` with `scope` for both column and row headings. Check what DevTools' Accessibility pane says for one data cell.
7. Build the BloodBridge donor registration form: full name, email, phone, CNIC (13 digits), blood group (`select`), last donation date (no future dates), weight (50 to 200), a radio group "Donor / Recipient" in a `fieldset`, and a terms checkbox. Use correct types, `inputmode`, `autocomplete`, labels and validation attributes. Submit it empty and with bad values to see the browser's messages.
8. Add JavaScript to the form from exercise 7 that uses `setCustomValidity` to reject a last donation date less than 90 days ago, with the message "You can donate again 90 days after your last donation."
9. Using only the keyboard, complete the form from exercise 7. Write down every place where focus was invisible or the order was confusing, and fix them.
10. Write a complete `head` for your portfolio's `/cv` page: unique title and description, canonical, Open Graph tags with a 1200 × 630 image, `twitter:card`, favicon and theme colour. Paste the page URL into a link-preview checker (or send it to yourself on WhatsApp after deploying) and see how it looks.
11. Build a mobile menu button that shows and hides a `nav`, with `aria-expanded`, `aria-controls` and a visible text label. Test it with a screen reader (Orca, NVDA or VoiceOver) and write down what it announces in each state.
12. Create a page with three scripts: one classic, one `defer` and one `async`, each logging its name and `document.readyState`. Add a `DOMContentLoaded` listener. Predict the output order, run it several times with DevTools network throttling on "Slow 4G", and explain what changes.
13. Convert the Pillpoint results section from section 11.20 into a React component `PharmacyResults` in a Next.js project. Make sure there is no hydration warning, IDs are generated with `useId` where a component may appear twice, and `eslint-plugin-jsx-a11y` reports no problems.
14. Run Lighthouse (accessibility and SEO categories) on the page from section 11.20 and on one of your own projects. Fix every issue it reports, then add `html-validate` to the project as an npm script.

## Interview questions

> **Interview:** What is semantic HTML and why does it matter?

Semantic HTML means choosing elements that describe the meaning and role of content, such as `nav` for navigation, `main` for the main content, `article` for a self-contained item, `button` for an action and `h1`–`h6` for the outline, instead of generic `div`s and `span`s. It matters for three reasons. First, accessibility: browsers expose these elements to assistive technology as landmarks, headings and controls with built-in keyboard behaviour, so screen-reader and keyboard users can navigate. Second, SEO: search engines use the structure to understand the main content. Third, maintainability and less code: native elements bring behaviour for free, such as form submission, focus handling and disclosure widgets, which you would otherwise have to rebuild in JavaScript.

> **Interview:** What is the difference between `defer` and `async` on a script tag?

Both download the script in parallel without blocking HTML parsing. A `defer` script runs only after the whole document has been parsed, just before `DOMContentLoaded`, and multiple deferred scripts run in the order they appear in the document, so it suits application code that needs the DOM or depends on other scripts. An `async` script runs as soon as it finishes downloading, which may be before parsing ends and in any order relative to other async scripts, so it suits independent third-party code like analytics. Module scripts are deferred by default. A classic script without either attribute blocks parsing while it downloads and runs.

> **Interview:** What is the DOM, and how is it different from the HTML source?

The DOM is the in-memory tree of node objects that the browser builds by parsing HTML; JavaScript, CSS and the accessibility tree all work with it. The source is the text the server sent. They differ because the parser repairs invalid markup, for example closing a `p` when it meets a `div`, and because JavaScript can add, remove and change nodes after loading. View Source shows the original text; the DevTools Elements panel shows the current DOM. In server-rendered React this difference is the cause of hydration mismatches when the HTML is invalid.

> **Interview:** When should you use a link and when a button?

Use a link, an `a` element with an `href`, when activating it navigates to a URL: another page, a fragment on the same page or a downloadable file. Use a `button` when it performs an action on the current page, such as submitting a form, opening a dialog or toggling a menu. They behave differently: links can be opened in new tabs and bookmarked and activate with Enter, while buttons activate with Enter and Space, can be disabled and can submit forms. Screen readers announce them as different roles, so using the wrong one misleads users. Appearance is a CSS decision and does not change which element is correct.

> **Interview:** How do you make images performant and accessible?

For accessibility, every image has an `alt` attribute that conveys its purpose, which is empty for purely decorative images so assistive technology skips them, and describes the action for images inside links or buttons. For performance, I set `width` and `height` so the browser reserves space and avoids layout shift; I serve appropriately sized files with `srcset` and `sizes`, or `picture` for art direction; I use modern formats such as AVIF or WebP with fallbacks; I lazy-load images below the fold with `loading="lazy"`; and I never lazy-load the LCP hero image, giving it `fetchpriority="high"` or preloading it instead. In Next.js, `next/image` automates most of this.

> **Interview:** What is ARIA, and when should you use it?

ARIA is a set of attributes, such as `role`, `aria-label`, `aria-expanded` and `aria-live`, that change what the accessibility tree reports about an element: its role, name, state and relationships. It does not add any behaviour, keyboard support or focusability. The first rule of ARIA is to use a native HTML element or attribute whenever one exists with the needed semantics and behaviour. ARIA is appropriate for custom widgets with no native equivalent, such as tabs or comboboxes, for communicating state such as `aria-expanded` on a menu button, for naming icon-only controls, and for live regions that announce dynamic updates. Incorrect ARIA makes pages less accessible than no ARIA.

> **Interview:** Explain the critical rendering path.

It is the sequence of steps the browser performs to turn HTML, CSS and JavaScript into the first pixels on screen. The browser parses HTML into the DOM and CSS into the CSSOM, combines them into a render tree of visible nodes with computed styles, runs layout to compute each box's size and position, paints the boxes into layers, and composites the layers into a frame. CSS is render-blocking, because the browser will not paint without it, and classic scripts are parser-blocking, because they may modify the document. Optimising it means sending less critical CSS early, deferring scripts, avoiding late-discovered resources and reserving space for media.

> **Interview:** Why is client-side form validation not enough?

Client-side validation exists to give users fast, helpful feedback, but it runs on a device the user controls. Anyone can remove attributes like `required` in DevTools, edit hidden inputs, disable JavaScript, or send a request directly with a tool like `curl` or Postman and never touch the form. The server must therefore validate every input again, for example with DTOs and `ValidationPipe` in NestJS, Pydantic models in FastAPI or Zod in a Next.js Server Action, and must also enforce authorisation, since validation alone does not prove the user is allowed to perform the action.

> **Interview:** What are the main differences between HTML and JSX?

JSX is a JavaScript syntax extension that compiles to function calls which create React elements, so it follows JavaScript rules. Attributes use DOM property names: `className` instead of `class`, `htmlFor` instead of `for`, and camelCase names such as `tabIndex` and `onClick`, except `aria-*` and `data-*`, which stay hyphenated. Every element must be closed, any element may be self-closing, `style` takes an object, event handlers take functions, expressions go in braces, and a component returns a single root or a Fragment. Form values are handled through `value` or `defaultValue` props. JSX escapes inserted text by default, which protects against XSS. However, it does not enforce HTML nesting rules, so invalid nesting still causes hydration errors in server-rendered apps.

> **Interview:** What do Open Graph tags and the canonical link do?

Open Graph tags are `meta` tags with `property="og:..."` that tell social networks and messaging apps what title, description, image and URL to show when a link is shared, so previews on WhatsApp, LinkedIn or Facebook look correct instead of being guessed. The canonical link, `link rel="canonical"`, tells search engines which URL is the preferred version of a page when the same content is reachable through several URLs, for example with tracking parameters or with and without a trailing slash, so ranking signals are combined on one URL and duplicates are not shown.
