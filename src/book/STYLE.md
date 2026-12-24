# Style guide for "Kernel to Cortex" by Syeda Willaye Haider

This guide is shared by both volumes: Volume 1, *Full-Stack Engineering* (`src/book/`), and Volume 2, *AI Engineering* (`src/ai-book/`). Volume 2 adds a few rules of its own in `src/ai-book/STYLE.md`.

Read this whole file, then read the three finished reference chapters before writing anything:

- `src/book/p1-01-how-a-computer-works.md`
- `src/book/p1-02-internet-and-the-web.md`
- `src/book/p1-03-terminal-and-linux.md`

Your chapter must match their depth, tone, structure and formatting exactly. They are the quality bar.

## Audience and goal

- The reader is a junior full-stack developer (BS Computer Science) whose stack is Flutter/Dart, NestJS/Node.js/TypeScript, PostgreSQL/Prisma, Socket.IO, Next.js/React/Tailwind, Python/FastAPI and the OpenAI API.
- She will also use this book to create her own teaching content, so every concept must be explained simply first, then taken to an expert/professional level.
- Go from the smallest basic idea to the most advanced idea in each chapter ("zero to pro"). Include small details and big-picture details.

## Language and tone

- Plain, clear British-leaning English (e.g. "organise", "behaviour" are fine; be consistent within a chapter). Short sentences. One idea per sentence.
- Explain every new term the first time it appears. Never assume knowledge that has not been introduced.
- No filler, no hype, no "In this ever-evolving landscape", no "delve", "leverage", "robust", "seamless", "crucial", "pivotal".
- Avoid em-dash chains. Use commas, colons and full stops.
- Address the reader as "you".

## File format (Markdown, rendered by our own builder)

- One file per chapter. The FIRST line must be exactly: `# Chapter N: Title` (N = the chapter number you were given). There must be NO other `#` (level-1) heading in the file.
- Sections are `## N.1 Section title`, `## N.2 ...` etc. Sub-sections use `###` (no numbers). `####` is allowed sparingly.
- The final sections, in this order and with exactly these names (no numbers): `## Chapter summary`, `## Key terms`, `## Exercises`, `## Interview questions`. Optional extra before them: a cheat-sheet section such as `## <Topic> cheat sheet`.
- Code blocks must always have a language tag. Allowed tags: `typescript`, `tsx`, `javascript`, `jsx`, `dart`, `python`, `sql`, `bash`, `json`, `yaml`, `ini`, `html`, `css`, `dockerfile`, `nginx`, `text`. Use `text` for Prisma schema files, diagrams, directory trees, HTTP messages and any ASCII art.
- Diagrams and directory trees go in ```` ```text ```` blocks. Keep every line of a `text` block at most **80 characters** wide (they are not wrapped). Prefer vertical diagrams to wide ones.
- Code lines in other blocks should stay under ~95 characters where possible.
- Tables: GitHub-flavoured Markdown. Escape a literal pipe inside a table cell as `\|`.
- Do not use HTML tags. Do not use images. Do not use footnotes.

## Boxes (callouts)

A box is a blockquote whose first words are a bold label followed by a colon. Use ONLY these labels, spelled exactly like this:

| Label | Use it for |
|---|---|
| `> **The problem it solved:**` | History: what was going wrong before this technology/idea existed, who created it and when, and why. Use real names and years only when you are sure they are correct. |
| `> **Analogy:**` | An everyday comparison that makes the idea easy to picture and to teach. |
| `> **Difference:**` | Start with the two (or more) things in bold, e.g. `> **Difference:** **useState vs useRef.** ...` Then explain clearly how they differ and when to use each. |
| `> **Real-world example:**` | The idea applied to a real app. Prefer the reader's own projects: **NOX** (nationwide live monitoring app: Flutter + NestJS + PostgreSQL + Socket.IO, GPS tracking, alerts, remote lock/unlock), **BloodBridge** (blood donor matching: Flutter + NestJS + PostgreSQL + Firebase FCM, 10 km radius, 90-day cooldown), **Pillpoint** (pharmacy stock search web app: Next.js + NestJS + PostgreSQL + Google Maps), **ScamShield AI** (scam message detector: Flutter + Python/FastAPI + OpenAI API, Urdu/English), and her **portfolio site** (Next.js 15, React 19, Tailwind v4, Zod). |
| `> **Key idea:**` | The single most important point of a section. |
| `> **Common mistake:**` | A mistake many developers make, why it happens and the fix. |
| `> **Warning:**` | Something dangerous: data loss, security holes, money. |
| `> **Tip:**` | A practical shortcut or professional habit. |
| `> **Try it:**` | A small experiment the reader runs herself. |
| `> **Note:**` | A side remark. |
| `> **Remember:**` | Something to memorise. |
| `> **In one line:**` | The whole concept in one sentence, ready to quote when teaching. Use one after each major concept. |
| `> **From the past:**` | A real event from history that shows the concept in action: an outage, a security breach, a famous bug, a product launch or a design decision. Name the company, roughly when it happened, what went wrong or right, and the lesson. Only use events you are sure happened as described; if unsure of a detail, leave it out. |
| `> **Looking ahead:**` | Where this technology is likely heading in the next few years. Base it on trends that are already visible (new releases, proposals, adoption). Present it clearly as a prediction ("expect", "likely"), never as fact, and say what the reader should learn now to be ready. |
| `> **Interview:**` | ONLY in the "Interview questions" section: the box holds the question; the model answer follows as a normal paragraph right after the box. |

A box is a single paragraph (no lists or code inside a box). Put code right after the box instead.

## What every chapter must contain

1. An opening of 2–3 paragraphs: why this topic matters in real work.
2. `**What you will learn in this chapter**` followed by a bullet list.
3. Optionally one running **Analogy** box near the start that is reused throughout the chapter.
4. For every major technology/concept:
   - **The problem it solved** box (history and motivation).
   - Clear explanation from basic to advanced, with **many runnable code examples** using the reader's stack. Show comments in code that explain each line that is not obvious.
   - **How it connects**: which files it lives in, how those files import/configure each other, how it talks to the other layers (frontend ⇄ API ⇄ database), the exact terminal commands to create, install, run, build, test and deploy it.
   - Project file structure as a `text` tree, and what each file/folder is for, when relevant.
   - Config files (`package.json`, `tsconfig.json`, `pubspec.yaml`, `.env`, `docker-compose.yml`, etc.) explained field by field when relevant.
   - **Difference** boxes for everything commonly confused (aim for 8+ per chapter).
   - **Common mistake** boxes (aim for 5+ per chapter).
   - **Real-world example** boxes (aim for 3+ per chapter, using the reader's projects).
   - **In one line** boxes after major concepts.
   - **From the past** boxes (aim for 2+ per chapter): real historical events.
   - **Looking ahead** boxes (aim for 1–2 per chapter): future direction of the technology.
5. Comparison tables where useful.
6. A "putting it all together" section near the end that builds or walks through something realistic end to end.
7. `## Chapter summary` (bullets), `## Key terms` (two-column table: Term | Simple meaning), `## Exercises` (10–14 numbered, practical, increasing difficulty), `## Interview questions` (7–10 questions, each as an `> **Interview:**` box followed by a strong model answer paragraph).

## Length

Each chapter should be roughly **900–1,300 lines of Markdown** (about 25–40 printed pages). Depth matters more than length, but do not write short chapters.

## Accuracy

- Be correct. Only state dates, names, version numbers and statistics you are confident about. If you are unsure of an exact year, describe the history without the year.
- For fast-moving tools (Next.js, NestJS, Flutter, Prisma, Tailwind, OpenAI API, LangChain, etc.), use current stable APIs and syntax. If you have a web search tool, check anything version-specific. Prefer commands like `npx create-next-app@latest` over pinning versions. Do not invent API methods or flags.
- Code must be correct and runnable as written (imports included).
- Cross-reference other chapters by number and title when helpful, e.g. "(Chapter 31, Prisma ORM)". Use the chapter plan in `PLAN.md`. A chapter in the other volume is written with the volume first: "(Volume 2, Chapter 7, Embeddings, Vector Databases and RAG)".

## Writing the file

- Write your chapter to the exact path given in your task. Create it with the file-writing tool. If the file is very long, you may write it in several appends, but the end result must be one complete file.
- Do not modify any other file. Do not run the PDF build.
- When finished, reply with: the file path(s), the line count of each file (run `wc -l`), and a one-paragraph summary of what each chapter covers.

## Additions for later chapters (Volume 1 Chapters 36 and later, and all of Volume 2)

### Simple vocabulary

- Write in everyday English that a reader with intermediate English understands. Prefer common words: "use" not "utilise", "start" not "commence", "help" not "facilitate", "show" not "demonstrate".
- Keep technical terms, because the reader must learn them, but explain each one in plain words the first time it appears.
- Short sentences. If a sentence needs a second comma clause, split it.

### Examples from many kinds of apps

Every new chapter must have **at least 5 `Real-world example` boxes**, and at least 3 of them must come from these general domains (not only the reader's own projects):

- an online store like **Daraz** (catalogue, cart, orders, payments, search)
- a ride-hailing app like **Careem** or **Uber** (live location, matching, pricing)
- a payments or banking app like **JazzCash**, **Easypaisa** or a bank (transactions, fraud, ledgers)
- a **hospital** system (appointments, patient records, lab results, privacy)
- a **school or university LMS** (students, courses, results, online classes)
- a food delivery app like **foodpanda** (orders, riders, restaurants, notifications)

Describe how such an app *could* use the idea. Never claim that a named company uses a specific tool or design unless it has said so publicly. Write "an online store like Daraz could ..." rather than "Daraz uses ...".

### Required counts in every new chapter

- 5 `From the past` boxes (events not used anywhere else in the book)
- 5 `Looking ahead` boxes
- 5 or more `Real-world example` boxes (see above)
- the usual Difference, Common mistake and In one line boxes

### Revision Notes chapters (Volume 1, Part IX)

These are short revision chapters, about 500 to 800 lines. They do not re-teach from zero. Structure:

- Opening paragraph: what the notes cover and which full chapters to read for detail.
- One `##` section per topic. In each: 3 to 6 short bullet points, a short code example, a `Remember` or `Common mistake` box, and a line "Full detail: Chapter N, section N.M".
- Many tables (syntax, comparisons).
- The 5 + 5 + 5 boxes still apply, but keep them short (3 to 5 sentences).
- End with a one-page cheat sheet, then the usual Chapter summary, Key terms, Exercises (8 to 10) and Interview questions (10 to 15, because revision is for interviews).

### Language and framework chapters (Volume 1, Part X)

These chapters may also use the code tags `java`, `kotlin`, `swift`, `csharp`, `go`, `rust`, `cpp`, `php`, `xml`, `toml`, `graphql`, `groovy`, `cmake`, `makefile` and `scss`. Use `html` for Vue, Svelte, Astro and Blade templates.

Full chapters, about 1,200 to 1,600 lines, basic to advanced:

1. The problem it solved and a short history
2. Installing, the toolchain and the first program
3. Syntax and types, control flow, functions, collections
4. OOP or the language's model (structs, traits, protocols)
5. Errors, null safety, memory model where relevant
6. Concurrency (threads, async, goroutines, coroutines, actors)
7. Packages, project structure, build tool, testing
8. The main modern framework(s), with a small REST API or app
9. Comparison with TypeScript, Python and Dart (the reader's languages)
10. Putting it all together: a small project from one of the general domains
11. Cheat sheet and the usual ending sections

### Appendices

Appendix files start with `# Appendix A: Title` (no other `#` heading). They have no Exercises or Interview sections and no box-count requirements.
