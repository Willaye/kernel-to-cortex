# Chapter 10: Professional Engineering Practices

Knowing a language and a framework makes you a programmer. What makes you a professional engineer is everything around the code: how you find the cause of a bug in ten minutes instead of two days, how you prove your code works before a user finds out it does not, how you write code a teammate can change safely next year, how you review other people's work, how you estimate, and how you keep a client happy when the plan changes. Employers and clients notice these habits at least as much as technical skill.

These practices are not extras for big companies. A solo freelancer needs them even more, because nobody else will catch her mistakes. A bug that a test would have caught in one second can cost a client relationship. A README written in twenty minutes can save a week when the project returns six months later.

This chapter collects the habits that separate junior from senior developers. We start with the two daily skills you will use most, reading documentation and debugging, then cover testing in depth across your whole stack, clean code, reviews, documentation, estimation, ways of working, freelancing, accessibility, performance, and finally your career and portfolio.

**What you will learn in this chapter**

- How to read documentation quickly and find answers you can trust
- A step-by-step debugging method: reproduce, isolate, hypothesise, verify
- Using debuggers: VS Code for Node, Python and Flutter, Chrome DevTools, Flutter DevTools
- Logging levels and what belongs at each level
- The testing pyramid: unit, integration and end-to-end tests
- Testing in your stack: Vitest/Jest, Playwright, `flutter_test`, `integration_test` and pytest
- Test-driven development, mocks, stubs, fakes and code coverage
- Clean code: naming, functions, comments, DRY, KISS and YAGNI
- Code review etiquette, refactoring and technical debt
- A basic Git workflow for daily work
- Writing READMEs and API docs with Swagger/OpenAPI
- Estimating work, and the basics of Agile, Scrum and Kanban
- Working with clients as a freelancer
- Accessibility and performance basics
- Career paths, how to keep learning, and how to build a portfolio

> **Analogy:** Throughout this chapter we will use one picture: **a good car workshop**. A professional mechanic does not guess. She listens to the customer, reproduces the noise on a test drive, uses diagnostic tools to narrow it down, fixes one thing at a time and checks the fix. She follows the manufacturer's manual (documentation), runs a checklist before returning the car (tests), keeps a service record (README and changelog), asks a colleague to inspect safety work (code review), and gives an honest quote before starting (estimation). Every practice in this chapter has a place in that workshop.

## 10.1 What "professional" means

Being professional is a set of habits, not a job title. Here is how the same situation looks in the hands of a beginner and a professional.

| Situation | Beginner habit | Professional habit |
|---|---|---|
| An error appears | Changes random lines until it goes away | Reads the error, reproduces it, finds the cause, then fixes it |
| A new library | Copies the first snippet from a blog | Reads the official "Getting started", checks the version |
| Finishing a feature | "It works on my machine" | Has tests, ran lint and build, tried edge cases |
| Code style | Whatever feels right today | Follows the project's conventions, formatter and linter |
| A pull request | 3,000 lines, title "changes" | Small, focused, with a description and screenshots |
| A deadline | Says "yes" to everything | Gives a range, explains risks, warns early when it slips |
| Not knowing something | Hides it | Says "I don't know yet, I'll find out by tomorrow" |

> **Key idea:** Professionalism is mostly about **reducing surprises** for other people: users, teammates, clients and your future self. Tests, docs, estimates and clear communication all serve that one goal.

## 10.2 Reading documentation

You will spend more time reading than writing: docs, error messages, other people's code. Reading documentation well is a skill you can practise.

### The four kinds of documentation

Good documentation sites separate four kinds of pages, a structure described by Daniele Procida as the **Diátaxis** framework. Knowing which one you need saves a lot of time.

| Kind | Answers | Example | When you read it |
|---|---|---|---|
| **Tutorial** | "Teach me from zero" | Next.js "Learn" course, Flutter codelabs | Your first day with a tool |
| **How-to guide** | "How do I do this one task?" | "Upload files with NestJS", "Add dark mode" | You have a specific goal |
| **Reference** | "What exactly does this take and return?" | Prisma Client API reference, Dart API docs | You need precise details |
| **Explanation** | "Why does it work this way?" | React "Thinking in React", PostgreSQL MVCC chapter | You want deep understanding |

> **Difference:** **tutorial vs reference.** A **tutorial** walks you through a path someone else chose, in order, and is meant to be read once. A **reference** lists every option, parameter and return type and is meant to be **searched**, not read cover to cover. Beginners often get stuck reading references like tutorials, or keep doing tutorials when they need the reference.

### A method for finding answers

1. **Check your version first.** Run `npm ls next`, `flutter --version`, `pip show fastapi`. Many "it doesn't work" problems come from following docs for a different major version (Tailwind v3 vs v4, Riverpod 2 vs 3, Pydantic v1 vs v2). Most doc sites have a version selector.
2. **Start at the official source.** Official docs, then the project's GitHub README and **changelog** or **release notes**, then its GitHub issues. Blogs and videos come after, because they are often out of date.
3. **Read the whole section, not the first code block.** The warning that explains your bug is often in the paragraph after the snippet.
4. **Look at the types.** In TypeScript and Dart, hovering over a function in VS Code shows its full signature and doc comment. Ctrl+click (or F12) opens the definition. The type definitions are the most precise documentation there is.
5. **Search the issues.** Paste the exact error text in quotes into the project's GitHub issues search. Someone has usually hit it already, and the maintainers' answer tells you whether it is a bug or a misuse.
6. **Read the source.** For a small library, opening `node_modules/<package>/` or the Dart package source and reading the function is often faster than any search.
7. **Make a tiny experiment.** Ten lines in a scratch file answer most "what happens if...?" questions faster than reading.

> **Tip:** Keep a personal **"today I learned"** file. When you finally find the answer to a confusing problem, write two lines: the symptom and the fix. Within a year it becomes your most useful reference, and it is excellent raw material for teaching content.

> **Common mistake:** Trusting an AI assistant's answer about a fast-moving tool without checking it. AI tools are very useful for explanations and drafts, but they are often trained on older versions and can invent options that do not exist. Treat their output like a blog post from an unknown author: check it against the official docs and test it before relying on it (Chapter 61).

> **In one line:** Check your version, go to the official source, pick the right kind of page, and confirm with a tiny experiment.

## 10.3 Debugging methodically

> **The problem it solved:** Engineers spoke of "bugs" in machines long before computers, and in 1947 operators of the Harvard Mark II computer found an actual moth stuck in a relay and taped it into their logbook as the "first actual case of bug being found". The story is often told by Grace Hopper. Since then, the main lesson about debugging has stayed the same: guessing is slow. A **method** turns debugging from luck into a repeatable process.

A **bug** is a difference between what the program should do and what it actually does. **Debugging** is finding the cause of that difference and removing it.

### The four steps

```text
 1. REPRODUCE   Make the bug happen on demand, with exact steps.
       │
       ▼
 2. ISOLATE     Shrink the area: which layer, which file, which line?
       │
       ▼
 3. HYPOTHESISE Form ONE specific, testable guess about the cause.
       │
       ▼
 4. VERIFY      Test the guess. Wrong? Back to 3 with what you learned.
       │        Right? Fix it, add a test, confirm the bug is gone.
       ▼
    DONE (and the test stops it from coming back)
```

**1. Reproduce.** A bug you cannot reproduce, you cannot confirm you fixed. Write down exact steps: which user, which data, which device, which screen. "Sometimes the donor list is empty" becomes "the donor list is empty when the user's location permission was denied and they search for AB−". Many bugs disappear at this step, because writing exact steps reveals the cause.

**2. Isolate.** Use the request lifecycle from section 9.5 to cut the search space in half again and again:

- Is the data wrong in the database? Query it directly in `psql` or Prisma Studio.
- Is the API response wrong? Call it with `curl` or the Swagger page, bypassing the app.
- Is the app receiving the right data but showing it wrongly? Check the network tab or a log of the parsed model.

Each answer removes half the system from suspicion. This is **binary search** applied to debugging.

**3. Hypothesise.** Make a guess specific enough to be proved wrong: "the query filters by `blood_group = 'AB-'`, but the column stores the Unicode minus sign `−`". Vague guesses ("something with the database") cannot be tested.

**4. Verify.** Test the guess with the smallest possible action: a log line, a breakpoint, a query. Change **one thing at a time**. If you change three things and the bug disappears, you do not know which change fixed it, or whether one of them added a new bug.

> **Analogy:** The mechanic hears a rattle. She does not replace the exhaust, the brakes and the suspension at once. She reproduces the rattle on a test drive, notices it only happens over bumps (isolate), suspects a loose heat shield (hypothesis), presses on it while a colleague bounces the car (verify), and only then tightens it.

### Read the error message, all of it

Most error messages tell you exactly what is wrong; developers just do not read them. Chapter 4 (section 4.20) showed how to read a stack trace. The professional habits:

- Read the **first line** (the error type and message) and the **first frame in your own code** (skip framework frames in `node_modules`).
- Search for the **exact** message text, in quotes, with the library name.
- Notice what the message says about **types and values**: `Cannot read properties of undefined (reading 'name')` means the thing **before** `.name` is `undefined`, not that `name` is missing.

### Techniques for hard bugs

| Technique | How | Best for |
|---|---|---|
| **Print / log debugging** | Add logs at key points to see values and order | Quick checks, async flows, production |
| **Debugger** | Pause on a breakpoint, inspect everything | Complex state, "how did we get here?" |
| **Binary search in code** | Comment out or bypass half the logic | Finding which part causes it |
| **`git bisect`** | Let Git binary-search the commit history | "It worked last week" |
| **Minimal reproduction** | Rebuild the bug in a tiny new project | Library bugs, asking for help |
| **Rubber duck debugging** | Explain the code line by line aloud | Logic errors you have stared at too long |
| **Diff with a working case** | Compare a failing input with a working one | Data-dependent bugs |

`git bisect` deserves a special mention because few juniors know it. If a bug exists today but did not exist in a release from two weeks ago, Git can find the exact commit that introduced it:

```bash
git bisect start
git bisect bad                 # the current commit has the bug
git bisect good v1.4.0         # this older tag did not
# Git checks out a commit in the middle. Test it, then tell Git:
git bisect good                # or: git bisect bad
# ...repeat; after about log2(N) steps Git prints the first bad commit
git bisect reset               # return to where you started

# Fully automatic, if a command can detect the bug (exit code 0 = good):
git bisect run npm test -- src/donors
```

With 200 commits to search, bisect needs about 8 tests instead of 200.

> **Analogy:** **Rubber duck debugging** comes from the book *The Pragmatic Programmer* (1999), which tells of a programmer who explained his code, line by line, to a rubber duck on his desk. Saying each step aloud forces you to notice the step where what the code does differs from what you believe it does. A patient colleague works too, and so does writing the question for a forum: half the time you solve it before you press "post".

### A worked example

> **Real-world example:** Pillpoint users in Karachi report "search results are empty after 7 p.m." **Reproduce:** searching "Panadol" at 19:30 with a Karachi location returns nothing; at 18:30 it works. **Isolate:** the API response is empty, so the app is fine; running the SQL directly also returns nothing, so the bug is in the query. **Hypothesise:** the query filters pharmacies by `opens_at <= now() AND closes_at > now()`, and `now()` is compared in UTC: 19:30 in Pakistan is 14:30 UTC, but the opening times are stored as local times. **Verify:** running the query with `now() AT TIME ZONE 'Asia/Karachi'` returns the expected pharmacies. **Fix:** store times with the pharmacy's time zone and compare in that zone, then add a test with a fixed clock at 19:30 Pakistan time. Total time: twenty minutes, without changing a line of code until the cause was certain.

> **Common mistake:** "Fixing" the symptom instead of the cause. Adding `?? []` to hide a `null` list, wrapping code in `try/catch` that swallows the error, or adding `await sleep(500)` to "fix" a race condition makes the error go away and keeps the bug. Always ask "**why** was it null?" before deciding what to do about it.

> **Tip:** When you are stuck for more than 30–60 minutes, change something about your approach: take a short walk, explain it to a duck, write a minimal reproduction, or ask someone. When asking, include what you expected, what happened, the exact error, what you already tried, and the smallest code that shows it. People answer good questions quickly.

> **In one line:** Reproduce the bug, cut the search space in half until it is small, test one specific guess at a time, and finish with a test that keeps the bug from returning.

> **Looking ahead:** AI assistants can already read an error message and a stack trace and suggest a likely cause, and editor tools are starting to run code, read the output and try fixes on their own. Expect a growing part of your debugging time to go into checking an assistant's explanation rather than forming the first guess yourself. That makes the method in this section more valuable, because a confident wrong answer from a tool wastes as much time as a wrong guess of your own. What to learn now: practise reproducing bugs reliably and proving a cause with a small experiment, and treat any suggested fix, human or AI, as a hypothesis until a test confirms it.

## 10.4 Debugger tools

`console.log` is fine for quick checks. A **debugger** is better when you need to see everything at one moment: every variable, the call stack, and the effect of each line as it runs.

### Debugger vocabulary

| Term | Meaning |
|---|---|
| **Breakpoint** | A marked line where the program pauses (click left of the line number in VS Code) |
| **Conditional breakpoint** | Pauses only when an expression is true, e.g. `donor.id === "d42"` |
| **Logpoint** | Prints a message without pausing and without editing code |
| **Step over** (F10) | Run the current line, including any function it calls, then pause |
| **Step into** (F11) | Go inside the function called on this line |
| **Step out** (Shift+F11) | Finish the current function and pause in its caller |
| **Continue** (F5) | Run until the next breakpoint |
| **Watch** | An expression re-evaluated at every pause |
| **Call stack** | The chain of function calls that led to this line |
| **Debug console** | Run any expression in the paused program's context |

### VS Code: `launch.json`

VS Code stores debug configurations in `.vscode/launch.json` in your project. You can commit it so the whole team shares the same setups. Here are configurations for each part of your stack:

```json
{
  "version": "0.2.0",
  "configurations": [
    {
      "name": "NestJS: attach to start:debug",
      "type": "node",
      "request": "attach",
      "port": 9229,
      "restart": true,
      "skipFiles": ["<node_internals>/**"]
    },
    {
      "name": "Node: current TypeScript file",
      "type": "node",
      "request": "launch",
      "runtimeExecutable": "npx",
      "runtimeArgs": ["tsx", "${file}"],
      "skipFiles": ["<node_internals>/**"]
    },
    {
      "name": "FastAPI: uvicorn",
      "type": "debugpy",
      "request": "launch",
      "module": "uvicorn",
      "args": ["app.main:app", "--reload", "--port", "8000"],
      "jinja": true
    },
    {
      "name": "Flutter: debug",
      "type": "dart",
      "request": "launch",
      "program": "lib/main.dart"
    }
  ]
}
```

What each field means:

- `type`: which debugger to use: `node` (built into VS Code), `debugpy` (from the Python extension), `dart` (from the Dart/Flutter extension).
- `request`: `launch` starts the program under the debugger; `attach` connects to a program that is already running with debugging enabled.
- `port: 9229`: the default port of the Node.js inspector.
- `restart: true`: reconnect automatically when watch mode restarts the server.
- `skipFiles`: do not step into Node's own internal code.
- `${file}`: a VS Code variable meaning "the file open in the editor".

For NestJS, start the app with the debug script the CLI generated, then press F5 on the attach configuration:

```bash
npm run start:debug        # runs: nest start --debug --watch  (inspector on port 9229)
node --inspect dist/main.js            # the same for any Node program
node --inspect-brk dist/main.js        # also pause on the first line
```

> **Tip:** VS Code's **JavaScript Debug Terminal** (Command Palette: "Debug: JavaScript Debug Terminal") attaches the debugger automatically to any Node process started from it. Run `npm run dev` or `npm test` in that terminal and your breakpoints just work, with no `launch.json` at all.

### Chrome DevTools

Press F12 (or Ctrl+Shift+I) in Chrome. For a web developer, these panels matter most:

| Panel | Use it to |
|---|---|
| **Elements** | Inspect and live-edit HTML and CSS; see the box model and computed styles |
| **Console** | See errors and logs; run JavaScript in the page |
| **Sources** | Set breakpoints in your code (source maps show your original TypeScript) |
| **Network** | See every request: URL, status, headers, body, timing; filter by Fetch/XHR; throttle to "Slow 4G" |
| **Application** | Inspect cookies, localStorage, IndexedDB, service workers |
| **Performance** | Record a session and see what made it slow or janky |
| **Lighthouse** | Audit performance, accessibility, SEO and best practices |

You can also debug a Node.js process in Chrome: start it with `node --inspect`, open `chrome://inspect`, and click "inspect" under your process. This is also where you take **heap snapshots** to find memory leaks (Chapter 1).

### Flutter DevTools

Flutter DevTools opens from VS Code (the "Open DevTools" button while debugging) or with `dart devtools`. Its main tools:

- **Widget inspector:** select a widget on the device and see its place in the tree, its size and constraints. The fastest way to fix layout overflow errors (Chapter 19).
- **Performance:** frame timings. Bars above 16 ms (for 60 frames per second) are dropped frames, shown as jank.
- **CPU profiler and memory:** what code takes time; what objects stay alive.
- **Network:** HTTP requests made by the app, with headers and bodies.
- **Logging:** everything from `debugPrint` and `dart:developer`'s `log`.

> **Difference:** **`print` debugging vs a debugger.** A **log** shows a few values you chose in advance, over the whole run, and works anywhere, including production and async flows with many steps. A **debugger** pauses at one moment and shows **everything**, letting you explore without knowing beforehand what to look for, but it only works where you can attach it and it stops time, which can change timing-sensitive behaviour. Use logs to find roughly where; use the debugger to understand exactly why.

> **In one line:** Breakpoints, stepping and watches let you see the whole state of a paused program, and VS Code, Chrome DevTools and Flutter DevTools give you that power across your stack.

## 10.5 Logging levels

Section 9.12 explained structured logs with request IDs. Every logging library also gives each message a **level**, so you can choose how much detail to keep in each environment.

| Level | Meaning | Example | Shown in production? |
|---|---|---|---|
| **fatal** | The app cannot continue and is about to exit | "Cannot connect to database at start-up" | Yes, and alert |
| **error** | An operation failed and needs attention | "FCM send failed after 5 retries for request 8812" | Yes, often alert |
| **warn** | Something unexpected, but the app coped | "Maps API slow (4.2 s), used cached result" | Yes |
| **info** | Normal, important business events | "Request 8812 created by hospital 31" | Yes |
| **debug** | Detail useful while developing | "Radius query returned 37 rows in 6 ms" | Usually no |
| **trace** | Extremely detailed, step by step | Every function entry and exit | No |

You set the minimum level through configuration, for example `LOG_LEVEL=debug` locally and `LOG_LEVEL=info` in production. Messages below the level are skipped cheaply.

```typescript
// Node.js with pino (NestJS has its own Logger and can use pino via nestjs-pino)
import pino from "pino";
const log = pino({ level: process.env.LOG_LEVEL ?? "info" });
log.debug({ rows: 37, ms: 6 }, "radius query");     // hidden when level is "info"
log.warn({ ms: 4200 }, "maps API slow, using cache");
log.error({ requestId: "8812", err: new Error("FCM down") }, "push failed");
```

```python
# Python: the standard logging module
import logging

logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s %(name)s %(message)s")
log = logging.getLogger("scamshield")
log.debug("prompt tokens=%d", 412)            # hidden at INFO
log.info("scan finished verdict=%s", "scam")
log.exception("OpenAI call failed")           # inside except: logs ERROR plus the traceback
```

```dart
// Dart/Flutter: dart:developer's log shows up in DevTools with a name and level
import 'dart:developer' as developer;

void loadDonors() {
  developer.log('Loading donors near 32.57,74.07', name: 'donors');
  try {
    throw const FormatException('bad JSON');
  } catch (e, stack) {
    developer.log('Parse failed', name: 'donors', error: e, stackTrace: stack, level: 1000);
  }
}
```

In Flutter, `debugPrint` is fine for quick output; for releases, report errors to Crashlytics or Sentry instead of printing them (Chapter 21).

> **Common mistake:** Logging everything at `info` or `error`. If every validation failure is an "error", real errors drown, alerts fire constantly and people start ignoring them. A user typing a wrong password is `info` (or `warn` if it repeats); a database that refuses connections is `error`. Choose the level by asking "does someone need to act on this?"

> **Difference:** **`console.log` vs a logger.** `console.log` writes plain text with no level, no timestamp and no structure, and cannot be turned off per environment. A **logger** (pino, NestJS `Logger`, Python `logging`) adds levels, timestamps, structured fields and redaction, and can send output to files or log services. Use `console.log` for quick local experiments; use a logger in any code that ships.

> **In one line:** Log levels let one codebase be chatty on your laptop and quiet but informative in production; choose each level by whether someone must act on it.

## 10.6 Why we test, and the testing pyramid

> **The problem it solved:** For decades, testing meant people clicking through an application before a release, often for days. It was slow, expensive and missed things, so releases were rare and frightening. In the 1990s, **Kent Beck** and others in the **Extreme Programming** movement made automated tests a daily habit for programmers, and Beck co-created **JUnit** with Erich Gamma, the model for almost every test framework since (Jest, Vitest, pytest and `package:test` all follow its ideas). Automated tests turned "is it still working?" from a week of clicking into a command that runs in seconds.

An **automated test** is code that runs your code with known inputs and checks the result. Tests give you three things:

- **Confidence to change.** You can refactor or upgrade a library and know within seconds whether something broke.
- **Fewer regressions.** A **regression** is a bug in something that used to work. A test written when a bug is fixed stops it from returning.
- **Living documentation.** A test called `"rejects donors inside the 90-day cooldown"` explains a business rule better than a comment, and it cannot go out of date without failing.

### Three kinds of tests

| Kind | What it tests | Speed | Example |
|---|---|---|---|
| **Unit test** | One function or class, alone, with no database or network | Milliseconds | `checkEligibility()` returns "cooldown" for a donation 80 days ago |
| **Integration test** | Several parts together: API + database, service + repository | Tens to hundreds of ms | `POST /donors` saves a row in a real test database |
| **End-to-end (E2E) test** | The whole system through the real UI, like a user | Seconds | Open the site, log in, create a request, see it in the list |

### The testing pyramid

The **testing pyramid**, popularised by Mike Cohn in *Succeeding with Agile* (2009), says: have **many** unit tests, **fewer** integration tests and **few** end-to-end tests.

```text
                 /\
                /  \        E2E: few, slow, realistic
               / E2E\       Playwright, integration_test
              /──────\
             /        \     Integration: some, medium speed
            /Integration\   supertest + test DB, TestClient
           /────────────\
          /              \  Unit: many, fast, precise
         /      Unit      \ Vitest/Jest, flutter_test, pytest
        /──────────────────\
```

The reason is cost. Unit tests are fast, precise (a failure points to one function) and stable. E2E tests are slow, can be **flaky** (fail randomly because of timing or network), and a failure can mean anything. But only E2E tests prove the whole system works together, so you still need a few for the most important user journeys.

> **Difference:** **unit vs integration vs E2E tests.** A **unit** test checks one piece in isolation and tells you **exactly what** broke. An **integration** test checks that pieces work **together** (your SQL really runs on PostgreSQL, your DTO really validates the HTTP body). An **E2E** test checks a **user journey** through the real interface. Each catches bugs the others miss: a perfect unit-tested service can still fail because the migration was never applied.

> **Note:** Some teams prefer a **testing trophy** shape, described by Kent C. Dodds for frontend work: static checks (TypeScript, ESLint) at the base, then a few unit tests, **most** effort on integration tests, and a few E2E tests on top. The reasoning is that integration tests give the most confidence per test for UI code. Both shapes agree on the main point: many fast tests, few slow ones.

### What to test

- **Business rules** (eligibility, pricing, permissions): always, with unit tests, including boundary values.
- **Bugs you fixed:** always, with a test that failed before the fix.
- **Authorisation:** a test that user A **cannot** read user B's data (section 9.6).
- **Critical journeys:** sign up, log in, the main action (create a blood request, scan a message), with a few E2E tests.
- **Not worth testing:** framework code, trivial getters, third-party libraries themselves.

> **In one line:** Automated tests let you change code without fear; write many fast unit tests, some integration tests and a few end-to-end tests for the journeys that matter most.

## 10.7 Testing across your stack

Every test, in every framework, has the same three parts, called **Arrange, Act, Assert** (AAA): set up the inputs, run the code, check the result.

| Stack | Unit / integration | End-to-end | Run command |
|---|---|---|---|
| Next.js, React, plain TS | **Vitest** (or Jest) + React Testing Library | **Playwright** | `npx vitest`, `npx playwright test` |
| NestJS | **Jest** (the default from `nest new`) + `@nestjs/testing` | Jest + **supertest** | `npm test`, `npm run test:e2e` |
| Flutter | **flutter_test** (unit and widget tests) | **integration_test** | `flutter test`, `flutter test integration_test` |
| FastAPI | **pytest** + `TestClient` | pytest + Playwright, or the mobile E2E | `pytest` |

### Vitest: unit tests for business rules

Vitest is a fast test runner with a Jest-compatible API, and it reads TypeScript without extra setup. Your portfolio site already uses it (`npm test`).

```bash
npm i -D vitest
npx vitest            # watch mode: re-runs tests when files change
npx vitest run        # run once (used in CI)
```

Here is the eligibility rule from Chapter 4, with a full test file:

```typescript
// src/eligibility.ts
export const COOLDOWN_DAYS = 90;
const MS_PER_DAY = 86_400_000;

export type Donor = { age: number; weightKg: number; lastDonation: Date | null };

export type Eligibility =
  | { kind: "eligible" }
  | { kind: "cooldown"; daysLeft: number }
  | { kind: "ineligible"; reason: "age" | "weight" };

export function checkEligibility(donor: Donor, today: Date = new Date()): Eligibility {
  if (donor.age < 18 || donor.age > 65) return { kind: "ineligible", reason: "age" };
  if (donor.weightKg < 50) return { kind: "ineligible", reason: "weight" };
  if (donor.lastDonation === null) return { kind: "eligible" };

  const days = Math.floor((today.getTime() - donor.lastDonation.getTime()) / MS_PER_DAY);
  return days >= COOLDOWN_DAYS
    ? { kind: "eligible" }
    : { kind: "cooldown", daysLeft: COOLDOWN_DAYS - days };
}
```

```typescript
// src/eligibility.test.ts
import { describe, it, expect } from "vitest";
import { checkEligibility, type Donor } from "./eligibility";

// A small helper ("test data builder") keeps each test focused on what matters
const donor = (overrides: Partial<Donor> = {}): Donor => ({
  age: 30,
  weightKg: 60,
  lastDonation: null,
  ...overrides,
});

const today = new Date("2026-11-07T00:00:00Z");     // a fixed date: tests must not depend on "now"
const daysAgo = (n: number) => new Date(today.getTime() - n * 86_400_000);

describe("checkEligibility", () => {
  it("accepts a healthy adult who has never donated", () => {
    expect(checkEligibility(donor(), today)).toEqual({ kind: "eligible" });
  });

  it("rejects donors younger than 18", () => {
    expect(checkEligibility(donor({ age: 17 }), today)).toEqual({
      kind: "ineligible",
      reason: "age",
    });
  });

  it("rejects donors under 50 kg", () => {
    const result = checkEligibility(donor({ weightKg: 49 }), today);
    expect(result).toEqual({ kind: "ineligible", reason: "weight" });
  });

  it("reports days left inside the 90-day cooldown", () => {
    const result = checkEligibility(donor({ lastDonation: daysAgo(80) }), today);
    expect(result).toEqual({ kind: "cooldown", daysLeft: 10 });
  });

  // Boundary values: exactly at the limits is where off-by-one bugs live
  it.each([
    { age: 18, expected: "eligible" },
    { age: 65, expected: "eligible" },
    { age: 66, expected: "ineligible" },
  ])("age $age is $expected", ({ age, expected }) => {
    expect(checkEligibility(donor({ age }), today).kind).toBe(expected);
  });

  it("allows donation on exactly day 90", () => {
    expect(checkEligibility(donor({ lastDonation: daysAgo(90) }), today).kind).toBe("eligible");
  });
});
```

```text
 ✓ src/eligibility.test.ts (8 tests) 12ms
 Test Files  1 passed (1)
      Tests  8 passed (8)
```

Notice the habits: test names read as sentences describing behaviour; each test checks one thing; the date is fixed so the test gives the same answer every day; boundary values (17, 18, 65, 66, day 89, day 90) are tested deliberately.

> **Common mistake:** Tests that depend on the current date, the current time zone, random numbers, the network or the order other tests run in. They pass today and fail next month, or pass on your laptop and fail in CI. Pass the date in (as `today` above), use fake timers (section 10.9), and make every test set up its own data.

### NestJS: unit tests with Jest and the testing module

`nest new` sets up Jest. Each generated `*.spec.ts` uses `Test.createTestingModule` to build a small dependency-injection container in which you replace real providers with fakes:

```typescript
// src/donors/donors.service.spec.ts
import { Test } from "@nestjs/testing";
import { DonorsService } from "./donors.service";
import { DonorsRepository } from "./donors.repository";

describe("DonorsService", () => {
  let service: DonorsService;
  const repo = { findWithinRadius: jest.fn() };      // a fake with only what we need

  beforeEach(async () => {
    const moduleRef = await Test.createTestingModule({
      providers: [
        DonorsService,
        { provide: DonorsRepository, useValue: repo }, // inject the fake instead of Prisma
      ],
    }).compile();
    service = moduleRef.get(DonorsService);
    jest.clearAllMocks();
  });

  it("searches within 10 km with a 90-day cutoff", async () => {
    repo.findWithinRadius.mockResolvedValue([{ id: "d1" }]);

    const result = await service.findEligibleNearby(32.57, 74.07, "O-");

    expect(result).toEqual([{ id: "d1" }]);
    expect(repo.findWithinRadius).toHaveBeenCalledWith(
      expect.objectContaining({ radiusKm: 10, bloodGroup: "O-", cutoff: expect.any(Date) }),
    );
  });
});
```

### NestJS: integration (e2e) tests with supertest

The `test/` folder from `nest new` contains `app.e2e-spec.ts`, which starts the real application in memory and sends real HTTP requests with **supertest**. Run them against a separate **test database**, reset before each run (Chapter 24 shows the full setup with Docker).

```typescript
// test/donors.e2e-spec.ts
import { Test } from "@nestjs/testing";
import { INestApplication, ValidationPipe } from "@nestjs/common";
import request from "supertest";
import { AppModule } from "../src/app.module";

describe("Donors API (e2e)", () => {
  let app: INestApplication;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = moduleRef.createNestApplication();
    app.useGlobalPipes(new ValidationPipe({ whitelist: true })); // same setup as main.ts
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  it("rejects a search without a token", () => {
    return request(app.getHttpServer()).get("/donors/nearby?lat=32.5&lng=74.0").expect(401);
  });

  it("rejects an invalid latitude", async () => {
    const token = await loginAsTestUser(app);              // a helper in test/utils.ts
    await request(app.getHttpServer())
      .get("/donors/nearby?lat=999&lng=74.0&bloodGroup=O-")
      .set("Authorization", `Bearer ${token}`)
      .expect(400);
  });
});
```

### Playwright: end-to-end tests for the web

**Playwright** (from Microsoft) drives real Chromium, Firefox and WebKit browsers. It waits automatically for elements to appear, which removes most flaky `sleep` calls. Your portfolio uses it for smoke tests (`npm run test:e2e`).

```bash
npm init playwright@latest      # creates playwright.config.ts and an example test
npx playwright test             # run all E2E tests (headless)
npx playwright test --ui        # interactive mode: watch each step
npx playwright codegen localhost:3000   # record clicks and generate test code
```

```typescript
// tests/e2e/contact.spec.ts
import { test, expect } from "@playwright/test";

test("contact form blocks an empty message and builds a WhatsApp link", async ({ page }) => {
  await page.goto("/");

  // Find elements the way a user does: by role and accessible name
  const send = page.getByRole("link", { name: /send on whatsapp/i });
  await send.click();
  await expect(page.getByRole("status")).toHaveText("Add your name and a short message first");

  await page.getByLabel("Name").fill("Ayesha");             // matches the label "Name *"
  await page.getByLabel("Message").fill("I need a clinic website");

  await expect(send).toHaveAttribute("href", /wa\.me\/\d+\?text=/);
});
```

Selecting by **role** and **label** (`getByRole`, `getByLabel`) instead of CSS classes has two benefits: tests do not break when you restyle the page, and a test that cannot find "the button named Send" often reveals an accessibility problem (section 10.19).

### Flutter: unit and widget tests

`flutter create` includes `flutter_test` and a `test/` folder. **Unit tests** check plain Dart code; **widget tests** build a widget in a fake environment, without a device, and interact with it.

```dart
// lib/donors/cooldown.dart
const cooldownDays = 90;

/// Days left before a donor may donate again; 0 means "can donate now".
int daysUntilEligible(DateTime? lastDonation, DateTime today) {
  if (lastDonation == null) return 0;
  final days = today.difference(lastDonation).inDays;
  return days >= cooldownDays ? 0 : cooldownDays - days;
}
```

```dart
// test/cooldown_test.dart
import 'package:flutter_test/flutter_test.dart';
import 'package:bloodbridge/donors/cooldown.dart';

void main() {
  final today = DateTime(2026, 11, 7);

  group('daysUntilEligible', () {
    test('is 0 for a donor who never donated', () {
      expect(daysUntilEligible(null, today), 0);
    });

    test('counts down inside the cooldown', () {
      final last = today.subtract(const Duration(days: 80));
      expect(daysUntilEligible(last, today), 10);
    });

    test('is 0 on exactly day 90', () {
      final last = today.subtract(const Duration(days: 90));
      expect(daysUntilEligible(last, today), 0);
    });
  });
}
```

```dart
// lib/donors/eligibility_badge.dart
import 'package:flutter/material.dart';
import 'cooldown.dart';

class EligibilityBadge extends StatelessWidget {
  const EligibilityBadge({super.key, required this.lastDonation, required this.today});

  final DateTime? lastDonation;
  final DateTime today;

  @override
  Widget build(BuildContext context) {
    final left = daysUntilEligible(lastDonation, today);
    return Semantics(
      label: left == 0 ? 'Eligible to donate' : 'Eligible in $left days', // for screen readers
      child: Chip(
        avatar: Icon(left == 0 ? Icons.check_circle : Icons.schedule),
        label: Text(left == 0 ? 'Can donate' : 'In $left days'),
      ),
    );
  }
}
```

```dart
// test/eligibility_badge_test.dart
import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:bloodbridge/donors/eligibility_badge.dart';

void main() {
  final today = DateTime(2026, 11, 7);

  // Widgets need a MaterialApp around them for themes, text direction, etc.
  Widget wrap(Widget child) => MaterialApp(home: Scaffold(body: child));

  testWidgets('shows "Can donate" when the cooldown is over', (tester) async {
    await tester.pumpWidget(wrap(EligibilityBadge(lastDonation: null, today: today)));

    expect(find.text('Can donate'), findsOneWidget);
    expect(find.byIcon(Icons.check_circle), findsOneWidget);
  });

  testWidgets('shows the days left inside the cooldown', (tester) async {
    final last = today.subtract(const Duration(days: 85));
    await tester.pumpWidget(wrap(EligibilityBadge(lastDonation: last, today: today)));

    expect(find.text('In 5 days'), findsOneWidget);
    expect(find.bySemanticsLabel('Eligible in 5 days'), findsOneWidget);
  });
}
```

```bash
flutter test                         # all tests in test/
flutter test test/cooldown_test.dart # one file
```

```text
00:04 +5: All tests passed!
```

`pumpWidget` builds the widget; `tester.tap(find.text('Save'))` followed by `await tester.pump()` simulates a tap and a rebuild. For full journeys on a real device or emulator, the `integration_test` package (Chapter 21) runs the same `find`/`tap` style against the whole app: `flutter test integration_test`.

### pytest: FastAPI

**pytest** finds files named `test_*.py` and functions named `test_*`, and uses plain `assert`. FastAPI's `TestClient` calls your app in-process, without starting a server.

```python
# app/main.py
from fastapi import FastAPI
from pydantic import BaseModel, Field

app = FastAPI(title="ScamShield API")

SUSPICIOUS = ("otp", "prize", "lottery", "urgent", "bank account", "inaam")


class ScanRequest(BaseModel):
    text: str = Field(min_length=1, max_length=2000)


class ScanResult(BaseModel):
    verdict: str          # "scam" or "safe"
    matched: list[str]


def rule_based_check(text: str) -> ScanResult:
    """A cheap first filter that runs before any AI call."""
    lowered = text.lower()
    matched = [word for word in SUSPICIOUS if word in lowered]
    return ScanResult(verdict="scam" if matched else "safe", matched=matched)


@app.post("/scan", response_model=ScanResult)
def scan(body: ScanRequest) -> ScanResult:
    return rule_based_check(body.text)
```

```python
# tests/test_scan.py
import pytest
from fastapi.testclient import TestClient

from app.main import app, rule_based_check

client = TestClient(app)   # calls the app in-process; no server needed


# Unit tests: the pure function, many cases in one table
@pytest.mark.parametrize(
    "text, expected",
    [
        ("Congratulations! You won a PRIZE, send your OTP", "scam"),
        ("Aap ka inaam nikla hai", "scam"),
        ("Meeting moved to 3 pm", "safe"),
    ],
)
def test_rule_based_check(text: str, expected: str) -> None:
    assert rule_based_check(text).verdict == expected


# Integration tests: the HTTP layer, validation and serialisation together
def test_scan_endpoint_returns_verdict() -> None:
    response = client.post("/scan", json={"text": "Urgent: verify your bank account"})
    assert response.status_code == 200
    assert response.json()["verdict"] == "scam"
    assert "bank account" in response.json()["matched"]


def test_scan_rejects_empty_text() -> None:
    response = client.post("/scan", json={"text": ""})
    assert response.status_code == 422      # FastAPI's validation error status
```

```bash
pip install pytest httpx      # TestClient needs httpx
pytest -q                     # run all tests quietly
pytest -k scan -x             # only tests matching "scan"; stop at the first failure
```

```text
5 passed in 0.9s
```

> **Tip:** Put a `test` script in every project and run it before every push: `"test": "vitest run"` in `package.json`, a `Makefile` target or simply `pytest` for Python, `flutter test` for Flutter. In Chapter 34, GitHub Actions runs the same commands on every pull request, so broken code cannot be merged.

> **In one line:** Every stack has the same tools in different clothes: a fast unit runner, a way to test the HTTP or widget layer, and a browser or device driver for end-to-end journeys.

## 10.8 Test-driven development

**Test-driven development (TDD)** means writing the test **before** the code. Kent Beck described it in *Test-Driven Development: By Example* (2002). It works in a short loop called **red, green, refactor**:

```text
   ┌──────────────► RED ────────────────┐
   │   write ONE small failing test     │
   │   (run it: watch it fail)          ▼
REFACTOR                              GREEN
   clean up the code and tests,       write the simplest code
   all tests stay green  ◄─────────── that makes the test pass
```

### A worked example: masking phone numbers

BloodBridge shows a donor's phone number to a hospital only after the donor accepts. Before that, the list should show a **masked** number such as `0300•••4567`. Let us build `maskPhone` with TDD in Vitest.

**Red 1.** Write the simplest test and watch it fail (the function does not exist yet):

```typescript
// src/phone.test.ts
import { describe, it, expect } from "vitest";
import { maskPhone } from "./phone";

describe("maskPhone", () => {
  it("hides the middle digits of a local number", () => {
    expect(maskPhone("03001234567")).toBe("0300•••4567");
  });
});
```

**Green 1.** Write just enough code to pass. It is fine for this to look too simple:

```typescript
// src/phone.ts
export function maskPhone(raw: string): string {
  return `${raw.slice(0, 4)}•••${raw.slice(-4)}`;
}
```

**Red 2.** Add the next behaviour as a test. Users also type `+923001234567`, and the first version fails it (it returns `+923•••4567`):

```typescript
  it("accepts the international +92 form", () => {
    expect(maskPhone("+923001234567")).toBe("0300•••4567");
  });

  it("ignores spaces and dashes", () => {
    expect(maskPhone("0300-123 4567")).toBe("0300•••4567");
  });

  it("rejects anything that is not a mobile number", () => {
    expect(() => maskPhone("12345")).toThrow("Not a Pakistani mobile number");
  });
```

**Green 2 and refactor.** Now a real implementation is needed. With four tests protecting us, we can write it with confidence and clean it up:

```typescript
// src/phone.ts
const PK_MOBILE = /^(?:\+92|0)(3\d{2})(\d{7})$/;   // +923001234567 or 03001234567

export function maskPhone(raw: string): string {
  const digits = raw.replace(/[\s-]/g, "");      // accept "0300-123 4567"
  const match = PK_MOBILE.exec(digits);
  if (!match) throw new Error("Not a Pakistani mobile number");
  const [, network, rest] = match;
  return `0${network}•••${rest.slice(-4)}`;
}
```

```text
 ✓ src/phone.test.ts (4 tests) 41ms
      Tests  4 passed (4)
```

### Why TDD helps, and when to use it

- You think about **behaviour and edge cases first**, before you are attached to an implementation.
- Every line of code exists because a test needed it, so coverage is naturally high.
- Code written to be tested first is easier to test: small functions, dependencies passed in.
- Watching the test **fail first** proves the test can fail. A test that has never failed might be testing nothing.

TDD works best for pure logic with clear rules: validators, calculations, parsers, business rules, and bug fixes (write the failing test that reproduces the bug, then fix it). It is less useful for exploratory UI work or when you do not yet know what you are building; there, write tests once the design settles.

> **Difference:** **TDD vs "tests after".** In **TDD**, the test comes first and drives the design of the code in small steps. In **test-after**, you write the code, then add tests to protect it. Test-after is still far better than no tests, but it is easy to write tests that only confirm what the code already does (including its bugs) and to skip the awkward cases. Many professionals use TDD for business rules and bug fixes and test-after for the rest.

> **In one line:** TDD is red, green, refactor: write one failing test, make it pass simply, then clean up with the tests as a safety net.

> **Looking ahead:** AI assistants are already good at writing tests, and many teams now ask them to generate tests for new code. The risk is that generated tests often check what the code does today instead of what it should do, so they pass even when the code is wrong. Expect TDD-style habits to become more useful, with the developer writing the test that states the intended behaviour and the assistant writing code until it passes. Expect reviewers to look harder at whether a test could ever fail. What to learn now: practise writing small, specific failing tests that describe behaviour, and check each new test by breaking the code once and watching it go red.

## 10.9 Mocks, stubs, fakes and spies

Unit tests should not send real push notifications, charge real cards or call OpenAI. You replace those dependencies with **test doubles**, a term from Gerard Meszaros's book *xUnit Test Patterns* (2007), named after stunt doubles in films.

| Double | What it does | Example |
|---|---|---|
| **Dummy** | Passed in only to fill a parameter; never used | `null` logger in a test that never logs |
| **Stub** | Returns fixed answers | A repository whose `findEligibleNear` always returns 3 donors |
| **Fake** | A working but simpler implementation | An in-memory repository using a `Map` instead of PostgreSQL |
| **Spy** | Records how it was called (often wraps the real thing) | `vi.spyOn(logger, "warn")` |
| **Mock** | Pre-programmed with expectations; the test checks the calls | "`push.send` must be called twice with these tokens" |

> **Difference:** **stub vs mock.** A **stub** provides **inputs** to the code under test ("when asked for donors, return these"); you then assert on the **result**. A **mock** checks **outputs as interactions** ("`send` must have been called with `tok-1`"); you assert on the **calls**. In practice, `vi.fn()` and `jest.fn()` can act as both, which is why people say "mock" for everything. The distinction matters when deciding what your test is really checking.

### Designing code so it can be tested

The secret of easy mocking is **dependency injection** (Chapter 5): a class receives its dependencies instead of creating them. Then a test can pass in doubles.

```typescript
// src/notify.ts
export interface PushSender {
  send(token: string, message: string): Promise<void>;
}

export interface DonorRepo {
  findEligibleNear(requestId: string): Promise<{ id: string; fcmToken: string | null }[]>;
}

export class NotifyService {
  // Dependencies come in through the constructor: real ones in the app, doubles in tests
  constructor(private readonly repo: DonorRepo, private readonly push: PushSender) {}

  async notifyDonors(requestId: string): Promise<number> {
    const donors = await this.repo.findEligibleNear(requestId);
    const reachable = donors.filter((d) => d.fcmToken !== null);  // skip donors without a token
    for (const d of reachable) {
      await this.push.send(d.fcmToken!, "Urgent: blood needed near you");
    }
    return reachable.length;
  }
}
```

```typescript
// src/notify.test.ts
import { describe, it, expect, vi } from "vitest";
import { NotifyService, type DonorRepo, type PushSender } from "./notify";

describe("NotifyService", () => {
  it("sends one push per donor that has a device token", async () => {
    // Arrange: a stub repository with fixed data, and a mock sender that records calls
    const repo: DonorRepo = {
      findEligibleNear: vi.fn().mockResolvedValue([
        { id: "d1", fcmToken: "tok-1" },
        { id: "d2", fcmToken: null },
        { id: "d3", fcmToken: "tok-3" },
      ]),
    };
    const push: PushSender = { send: vi.fn().mockResolvedValue(undefined) };
    const service = new NotifyService(repo, push);

    // Act
    const count = await service.notifyDonors("req-42");

    // Assert: check the result AND the interaction
    expect(count).toBe(2);
    expect(push.send).toHaveBeenCalledTimes(2);
    expect(push.send).toHaveBeenCalledWith("tok-1", expect.stringContaining("Urgent"));
    expect(repo.findEligibleNear).toHaveBeenCalledWith("req-42");
  });

  it("propagates errors from the push provider", async () => {
    const repo: DonorRepo = { findEligibleNear: async () => [{ id: "d1", fcmToken: "t" }] };
    const push: PushSender = { send: vi.fn().mockRejectedValue(new Error("FCM down")) };
    await expect(new NotifyService(repo, push).notifyDonors("r")).rejects.toThrow("FCM down");
  });
});
```

The same idea in other stacks: in NestJS you inject doubles with `{ provide: X, useValue: fake }` (section 10.7); in Flutter, the `mocktail` package creates mocks (`class MockDio extends Mock implements Dio {}`) and Riverpod lets you **override** providers in tests; in pytest, the built-in `monkeypatch` fixture and `unittest.mock` replace functions, and FastAPI's `app.dependency_overrides` swaps a `Depends` dependency.

### Controlling time

Code that waits (timers, retries, reminders) would make tests slow. **Fake timers** let a test move time forward instantly:

```typescript
// src/reminder.ts
export function scheduleReminder(callback: () => void, hours: number) {
  return setTimeout(callback, hours * 3_600_000);
}
```

```typescript
// src/reminder.test.ts
import { it, expect, vi, afterEach } from "vitest";
import { scheduleReminder } from "./reminder";

afterEach(() => { vi.useRealTimers(); });

it("fires the reminder after 48 hours, not before", () => {
  vi.useFakeTimers();                          // take control of setTimeout and Date
  const callback = vi.fn();
  scheduleReminder(callback, 48);

  vi.advanceTimersByTime(47 * 3_600_000);      // jump 47 hours in a millisecond
  expect(callback).not.toHaveBeenCalled();

  vi.advanceTimersByTime(1 * 3_600_000);       // one more hour
  expect(callback).toHaveBeenCalledOnce();
});
```

> **Real-world example:** While preparing this example, the first version used a reminder **90 days** away, matching BloodBridge's cooldown. The test failed: the callback fired immediately. The cause is real and surprising: `setTimeout` stores its delay as a 32-bit signed integer, so any delay above 2,147,483,647 ms (about 24.8 days) overflows, Node prints a `TimeoutOverflowWarning` and runs the callback after 1 ms. In production, every donor would have received their "you can donate again" reminder the moment they donated. A ten-line test found it in one second. The right design for long delays is a delayed job in a queue (BullMQ's `delay` option) or a daily scheduled job that checks dates (section 9.9), and the test would then check that design.

> **Common mistake:** **Over-mocking.** If a test mocks the repository, the logger, the config, the clock and three helper functions, it ends up testing that your code calls your mocks in a certain order, and it breaks on every refactor while catching no real bugs. Mock at the **edges** of your system (network, database, time, randomness), keep pure logic unmocked, and cover the real database with a few integration tests.

> **In one line:** Test doubles replace slow or dangerous dependencies; inject dependencies so they can be replaced, mock only at the edges, and use fake timers to control time.

## 10.10 Code coverage

**Code coverage** measures which parts of your code ran during the tests.

```bash
npm i -D @vitest/coverage-v8 && npx vitest run --coverage
npx jest --coverage                    # NestJS: npm run test:cov
flutter test --coverage                # writes coverage/lcov.info
pip install pytest-cov && pytest --cov=app
```

```text
 % Coverage report from v8
----------------|---------|----------|---------|---------|----------------
File            | % Stmts | % Branch | % Funcs | % Lines | Uncovered Lines
----------------|---------|----------|---------|---------|----------------
All files       |     100 |      100 |     100 |     100 |
 eligibility.ts |     100 |      100 |     100 |     100 |
 notify.ts      |     100 |      100 |     100 |     100 |
 phone.ts       |     100 |      100 |     100 |     100 |
----------------|---------|----------|---------|---------|----------------
```

| Metric | Measures |
|---|---|
| **Statements / lines** | Which lines ran at least once |
| **Branches** | Whether **both** sides of every `if`, `?:`, `??` and `&&` ran |
| **Functions** | Which functions were called at least once |

Branch coverage is the most useful number: a line `return days >= 90 ? eligible : cooldown` counts as "covered" by line coverage even if only one side was ever tested.

> **Difference:** **code coverage vs test quality.** Coverage tells you what code **ran**, not whether the tests **checked** anything. A test that calls every function and asserts nothing gives 100% coverage and zero protection. Use coverage to find **untested areas** (red lines in the HTML report are a to-do list), not as a score to maximise. Many teams aim for around 70–90% on business logic and do not chase the last few percent.

> **Common mistake:** Setting a hard 100% coverage target for a whole project. Developers then write meaningless tests for trivial code to hit the number, and the suite becomes slow and fragile. A better rule: every business rule and every fixed bug has a test, and coverage must not go **down** in a pull request.

> **In one line:** Coverage shows which code your tests never touched; it is a map of gaps, not a measure of quality.

> **From the past:** In February 2014 **Apple** fixed a bug in the code that checks secure TLS connections on iPhones and Macs, which became known as **"goto fail"**. In one function, the line `goto fail;` appeared twice in a row after an `if` statement without braces. The second copy always ran, so the function jumped past the final signature check and reported success. An attacker on the same Wi-Fi network could pretend to be any secure website. A single test that fed in a bad signature and expected a rejection would have caught it, and a coverage report would have shown that the last check never ran. The lesson: use braces on every `if`, and test the paths that must fail, not only the ones that succeed.

## 10.11 Clean code

Code is read far more often than it is written: by teammates, by reviewers, and by you six months from now. **Clean code** is code that is easy to read, understand and change. Robert C. Martin's book *Clean Code* (2008) popularised the term; the ideas are much older.

### Naming

Good names are the cheapest, most powerful improvement you can make.

| Unclear | Clear | Why |
|---|---|---|
| `d`, `data`, `info`, `temp` | `donor`, `nearbyDonors`, `cooldownEndsAt` | Says what it is |
| `getData()` | `findEligibleDonorsNear()` | Says what it does |
| `flag`, `check` | `isEligible`, `hasAcceptedRequest` | Booleans read as yes/no questions |
| `list2`, `newList` | `reachableDonors` | Describes the difference |
| `90` in the middle of code | `COOLDOWN_DAYS` | A **magic number** given a name |
| `handle()` | `onAcceptRequestPressed()` | Says which event |

Follow each language's conventions (Chapter 4): `camelCase` for variables and functions in TypeScript and Dart, `snake_case` in Python and SQL, `PascalCase` for classes and types, `UPPER_SNAKE_CASE` for constants in TypeScript and Python.

> **From the past:** In the 1970s and 1980s **Charles Simonyi**, a Hungarian-born programmer at Xerox PARC and later Microsoft, promoted a naming style that became known as **Hungarian notation**. In his version, a short prefix told the reader what kind of value a variable held, such as a row number or a column number, so mixing the two looked wrong on the page. Many teams later copied only the form and used prefixes for the data type, as in `dwFlags` or `lpszName`, which the compiler already knew and which told the reader nothing new. In 2005 **Joel Spolsky** explained the difference in an essay called "Making Wrong Code Look Wrong", and Microsoft's own .NET design guidelines later told developers not to use Hungarian notation. The lesson for you: a name should say what a value means, as `cooldownEndsAt` or `unsafeHtml` do, instead of repeating its type.

### Functions

- **Small and focused.** A function should do one thing. If you need "and" to describe it ("validates **and** saves **and** notifies"), it probably wants to be three functions.
- **Few parameters.** More than three is a sign to pass an object (TypeScript) or use named parameters (Dart, Python).
- **Early returns** (guard clauses) instead of deep nesting.
- **No hidden side effects.** A function called `getDonor` must not also update `lastSeenAt`.

Here is a before-and-after. Both versions do exactly the same thing:

```typescript
// BEFORE: deep nesting, magic numbers, unclear names, mixed concerns
async function process(u: any, r: any) {
  if (u) {
    if (u.role === "donor") {
      if (r.status === "open") {
        const d = (Date.now() - new Date(u.last).getTime()) / 86400000;
        if (d > 90 || !u.last) {
          await db.accept.create({ data: { u: u.id, r: r.id } });
          await fcm.send(r.hospitalToken, "accepted");
          return true;
        }
      }
    }
  }
  return false;
}
```

```typescript
// AFTER: guard clauses, named rules, clear names, one job per function
const COOLDOWN_DAYS = 90;
const MS_PER_DAY = 86_400_000;

function isPastCooldown(lastDonation: Date | null, now = new Date()): boolean {
  if (lastDonation === null) return true;
  return (now.getTime() - lastDonation.getTime()) / MS_PER_DAY >= COOLDOWN_DAYS;
}

async function acceptRequest(donor: Donor, request: BloodRequest): Promise<boolean> {
  if (donor.role !== "donor") return false;
  if (request.status !== "open") return false;
  if (!isPastCooldown(donor.lastDonation)) return false;

  await acceptances.create(donor.id, request.id);
  await notifyHospital(request.id, "A donor accepted your request");
  return true;
}
```

Notice that writing the "after" version also revealed a bug in the "before" version: it used `d > 90`, so a donor on exactly day 90 was refused, while the rule says day 90 is allowed. Clean code makes bugs easier to see.

### Comments

- Good code explains **what** and **how** through names and structure. Comments explain **why**: a business reason, a workaround, a surprising decision.
- Delete commented-out code; Git remembers it.
- Keep doc comments on public functions (`/** ... */` in TypeScript, `///` in Dart, docstrings in Python); editors show them on hover.

```typescript
// Bad: repeats the code
// add one to count
count++;

// Good: explains a reason the code cannot show
// FCM rejects batches larger than 500 tokens, so we send in chunks.
const BATCH_SIZE = 500;
```

### DRY, KISS and YAGNI

| Principle | Meaning | Taken too far |
|---|---|---|
| **DRY** (Don't Repeat Yourself), from *The Pragmatic Programmer* (1999) | Every piece of **knowledge** (a rule, a constant) should have one home | Merging code that only **looks** alike into one confusing function with many flags |
| **KISS** (Keep It Simple) | Prefer the simplest solution that works | Never introducing structure even when the code clearly needs it |
| **YAGNI** (You Aren't Gonna Need It), from Extreme Programming | Do not build features or abstractions until they are needed | Ignoring requirements that are already certain |

> **Difference:** **DRY vs duplication that is fine.** DRY is about **knowledge**, not text. The 90-day cooldown rule must live in one place, because if it changes, every copy must change. But two functions that happen to have similar code for **different reasons** (formatting a donor's name and a hospital's name) may change separately later; forcing them into one shared helper couples them. A common rule of thumb: tolerate duplication twice, and extract on the third time, once you understand what is really shared.

> **Common mistake:** Building a "flexible" framework before the second use case exists: a generic notification engine with plug-ins, when the app sends one kind of push message. It costs days, adds complexity, and usually guesses the future wrongly. YAGNI says: write the simple version now; refactor when a real second case arrives, with tests protecting you.

> **Tip:** Let tools enforce the boring parts. Prettier (or `dart format`, or `ruff format` in Python) formats code automatically; ESLint, `dart analyze` and Ruff catch common mistakes. With formatting automated, code reviews can focus on what matters (Chapter 8 shows the configuration).

> **In one line:** Clean code has honest names, small functions with early returns, comments that explain why, one home for each rule, and no machinery the project does not need yet.

## 10.12 Code review

A **code review** is when another developer reads your changes before they are merged, usually in a **pull request** (PR) on GitHub. Reviews catch bugs, spread knowledge across the team, and keep the codebase consistent. Even solo developers benefit from reviewing their own PR the next morning, and from asking a friend to review important work.

### As the author

- **Keep PRs small.** Under about 400 changed lines, one topic each. Large PRs get skimmed and approved without real review; small PRs get careful reviews quickly.
- **Review your own PR first.** Read the diff on GitHub before asking anyone else. You will find debug logs, typos and forgotten files.
- **Write a description.** What changed, why, how to test it, and screenshots or a screen recording for UI changes.
- **Make CI green first.** Lint, type-check, tests and build should pass before you request a review.
- **Respond to every comment**, even with "done" or a short explanation. Disagree politely with reasons; the goal is the best code, not winning.

```text
## What
Adds masked phone numbers to the donor list for hospital staff.

## Why
Staff should not see a donor's number until the donor accepts (BB-142).

## How to test
1. Log in as hospital@test.pk
2. Open any open request → donor list shows 0300•••4567
3. Accept as the donor (donor@test.pk) → full number appears

## Notes
- New util maskPhone() with unit tests (src/phone.ts)
- No migration needed
```

### As the reviewer

Look at the important things first, in roughly this order:

1. **Correctness:** does it do what the ticket asks? Edge cases, error handling, null values?
2. **Security:** input validation, authorisation and ownership checks, secrets, SQL built from strings (section 9.15).
3. **Design:** is the logic in the right layer? Is it consistent with the rest of the codebase?
4. **Tests:** are the important behaviours tested? Would the tests catch a regression?
5. **Readability:** names, function size, comments.
6. **Style nits:** last, and only if the formatter does not already handle them.

> **From the past:** In 1976 **Michael Fagan**, an engineer at IBM, published a paper describing **code inspections**: formal meetings where a small team read a design or a piece of code together, each with a set role such as moderator or reader, and logged every defect they found. IBM teams found that catching defects this way, before testing, was far cheaper than fixing them later. Full inspections took a lot of time, so later teams adopted lighter forms. Today's pull request review is a descendant of Fagan's idea, done online and on smaller changes. The lesson: review exists because people reading code find problems that tests miss, so give it real attention and keep each change small enough to read properly.

### Tone

Review the **code**, not the person. Ask questions instead of giving orders, explain the reason, and label how important each comment is. Many teams use prefixes, inspired by the Conventional Comments idea:

| Instead of | Write |
|---|---|
| "This is wrong." | "**issue:** this returns all donors when `bloodGroup` is missing. Should we require it in the DTO?" |
| "Rename this." | "**nit:** `d` → `donor` would make this easier to read (not blocking)." |
| "Why did you do it like this?" | "**question:** I expected this in the service rather than the controller. Is there a reason?" |
| (silence about good work) | "**praise:** nice test for the day-90 boundary." |

> **Difference:** **blocking vs non-blocking comments.** A **blocking** comment must be fixed before merging: a bug, a security hole, missing tests for a business rule. A **non-blocking** comment (a "nit" or suggestion) is optional; the author may decide. Marking which is which prevents long arguments over small preferences and keeps reviews fast.

> **Common mistake:** Approving a PR you did not really read ("LGTM", looks good to me) because it is large or because the author is senior. Rubber-stamp reviews give false confidence. If a PR is too big to review properly, say so and ask for it to be split.

> **In one line:** Authors send small, self-reviewed, well-described PRs; reviewers check correctness and security first, and both speak kindly about the code, not the person.

> **Looking ahead:** AI review tools on GitHub and other platforms already comment on pull requests within minutes, pointing out likely bugs, missing tests and security problems. Expect them to become a normal first pass on most teams, much as linters did. They are likely to take over many style and simple correctness comments, leaving human reviewers to judge design, business rules and whether the change is the right change at all. AI tools also mean more code is written faster, so the amount that needs review grows. What to learn now: practise reviewing for intent and risk, and learn to judge an automated comment instead of accepting or ignoring every one.

## 10.13 Refactoring and technical debt

### Refactoring

**Refactoring** means changing the structure of code **without changing what it does**. Martin Fowler's book *Refactoring* (1999, second edition 2018) catalogued dozens of named refactorings and made one rule central: refactor in **small steps**, running the tests after each one.

> **Difference:** **refactoring vs rewriting.** **Refactoring** improves existing code in small, safe, behaviour-preserving steps; the app keeps working the whole time and every step can be merged. **Rewriting** throws the code away and starts again; it feels faster, but the old code contained years of fixed edge cases that the rewrite must rediscover, and nothing ships until it is finished. Prefer refactoring; rewrite only small, well-understood parts.

Common refactorings you will use weekly:

| Refactoring | When | Example |
|---|---|---|
| **Rename** | A name is unclear | `d` → `donor` (F2 in VS Code renames everywhere safely) |
| **Extract function** | A block does one identifiable job | Pull the cooldown calculation into `isPastCooldown()` |
| **Extract constant** | A magic number or string | `90` → `COOLDOWN_DAYS` |
| **Inline** | A function or variable adds nothing | Remove a one-line wrapper used once |
| **Replace nested ifs with guard clauses** | Deep nesting | The `acceptRequest` example in section 10.11 |
| **Move to the right layer** | Logic in the wrong place | SQL in a controller → repository |
| **Introduce parameter object** | Many parameters | `(lat, lng, radius, group, cutoff)` → `RadiusQuery` |

The safe process:

1. Make sure tests cover the behaviour you are about to touch. If not, write them first (these are sometimes called **characterisation tests**: they record what the code does now).
2. Make one small change.
3. Run the tests.
4. Commit.
5. Repeat.

> **Tip:** Keep refactoring and behaviour changes in **separate commits**, ideally separate PRs. "Refactor: extract DonorsRepository" followed by "Feature: filter by city" is easy to review. One PR that both moves 30 files and changes the logic is almost impossible to review, and if something breaks, you cannot tell which part caused it.

### Technical debt

**Technical debt** is a metaphor coined by **Ward Cunningham** in 1992: taking a shortcut in code is like borrowing money. You ship faster today, but you pay **interest** later, as every future change in that area takes longer, until you pay the debt back by cleaning it up.

> **Analogy:** The mechanic patches a tyre with tape to get the customer home tonight. That is a sensible loan. If she never replaces the tyre, every trip costs a little more risk, and one day it fails on the motorway.

Martin Fowler describes four kinds, depending on whether the debt was **deliberate** and whether it was **prudent**:

| | Reckless | Prudent |
|---|---|---|
| **Deliberate** | "We don't have time for design." | "We must ship for the demo on Friday; we'll fix the upload flow next sprint." |
| **Inadvertent** | "What's layering?" | "Now that it's built, we see how it should have been designed." |

Prudent, deliberate debt is a legitimate business decision. The others are the ones to avoid. Managing debt well looks like this:

- **Write it down.** Create an issue or a `TODO(BB-151): ...` comment with a ticket number, not a vague `// fix later`.
- **Explain it in business terms.** Clients and managers do not care about "messy code"; they care that "every new report takes 3 days instead of 1 because of how reports are built". That sentence gets time allocated.
- **Pay it down continuously.** Many teams reserve a share of each sprint (often around 10–20%) for debt, and follow the **boy scout rule**: leave the code a little cleaner than you found it.
- **Pay first where you work most.** Debt in code nobody touches costs no interest; debt in the file everyone edits every week is expensive.

> **Real-world example:** For the first BloodBridge demo, notifications were sent directly inside the `POST /requests` handler. That was prudent, deliberate debt: one hospital, a handful of donors, a deadline. When the pilot grew to three hospitals and requests started timing out, the debt's interest became visible. Moving the sending into a BullMQ worker (section 9.9) took one day, because the logic was already in its own service with tests.

> **In one line:** Refactor in small tested steps without changing behaviour, and treat technical debt as a loan: take it deliberately, write it down, and pay it back where it costs the most.

## 10.14 A daily Git workflow

Chapter 32 explains Git in depth. Here is the minimum professional workflow you should follow from today, often called **GitHub flow**: `main` is always deployable, and all work happens on short-lived branches merged through pull requests.

```bash
# 1. Start from an up-to-date main
git switch main
git pull

# 2. Create a branch for ONE piece of work
git switch -c feat/masked-phone-numbers

# 3. Work in small commits with clear messages
git add src/phone.ts src/phone.test.ts
git commit -m "feat(donors): mask phone numbers until a donor accepts"

# 4. Before pushing: format, lint, type-check, test
npm run lint && npm run typecheck && npm test

# 5. Push the branch and open a pull request on GitHub
git push -u origin feat/masked-phone-numbers

# 6. After review and green CI: merge on GitHub, then clean up locally
git switch main && git pull && git branch -d feat/masked-phone-numbers
```

**Commit messages** follow a simple shape, often the **Conventional Commits** format: `type(scope): summary in the imperative mood`, with types such as `feat`, `fix`, `refactor`, `test`, `docs` and `chore`. A good summary completes the sentence "If applied, this commit will ...".

| Weak message | Strong message |
|---|---|
| `update` | `fix(auth): refresh token before retrying 401 responses` |
| `changes` | `feat(requests): add urgency level to blood requests` |
| `fixed bug` | `fix(search): compare pharmacy hours in Asia/Karachi time` |

> **Common mistake:** Working for two weeks on one branch and then opening a huge pull request. Long-lived branches drift away from `main`, produce painful merge conflicts and are almost impossible to review. Merge small pieces often, hiding unfinished features behind a **feature flag** (a configuration switch that keeps the new code turned off) if necessary.

> **In one line:** Branch from an up-to-date `main`, make small well-described commits, check everything locally, and merge through a reviewed pull request.

## 10.15 Writing documentation: READMEs and API docs

### The README

The **README** is the front door of a project. A good one lets a new developer (or you, in a year) go from `git clone` to a running app in under fifteen minutes.

```text
# BloodBridge API

NestJS API for matching blood donors with hospitals within 10 km.

## Requirements
- Node.js 22 (see .nvmrc), Docker, a Firebase project for FCM

## Getting started
1. cp .env.example .env            # then fill in the values
2. docker compose up -d            # PostgreSQL + Redis
3. npm ci
4. npx prisma migrate dev
5. npm run start:dev               # http://localhost:3000/docs

## Scripts
| Command            | What it does                         |
| npm run start:dev  | API with hot reload                  |
| npm test           | unit tests                           |
| npm run test:e2e   | API tests against the test database  |

## Architecture
(the system diagram from section 9.2, and where each module lives)

## Deployment
Railway, auto-deploys main. Migrations run in the release step.

## Troubleshooting
- EADDRINUSE: another process uses port 3000 (lsof -i :3000)
```

The essential sections: what it is, requirements, getting started (exact commands), scripts, configuration (pointing to `.env.example`), architecture, deployment, troubleshooting. Your portfolio's README follows this pattern.

> **Tip:** Test your README. Clone the repository into a new folder, follow the README literally, and fix every step that fails or is missing. Do this again whenever setup changes.

### Architecture decision records

An **ADR** (architecture decision record) is a short Markdown file that records **one** important decision: the context, the options considered, the decision, and its consequences. A folder `docs/adr/` with files like `0003-use-bullmq-for-notifications.md` answers the question every new developer asks: "why on earth was it done this way?"

```text
# 3. Use BullMQ for donor notifications

Status: accepted (2026-03-12)

Context: sending pushes inside POST /requests made the request take
up to 20 s and caused duplicate notifications on timeouts.

Options: (a) BullMQ on our existing Redis, (b) AWS SQS, (c) keep inline.

Decision: (a). We already run Redis; BullMQ has retries, delays and
a NestJS module.

Consequences: workers run as a separate process; jobs must be
idempotent; we monitor the failed-jobs count.
```

> **From the past:** In November 2011 the software architect **Michael Nygard** published a short blog post called "Documenting Architecture Decisions". He pointed out that new team members often find a strange choice in a codebase and face two bad options: accept it blindly or change it without knowing why it was made. His answer was the **architecture decision record**: a short numbered text file kept in the repository, with a title, the context, the decision, its status and its consequences. The format was simple enough that teams actually wrote them, and it spread widely. The ADR template above builds on his structure. The lesson: the most useful documentation is often short, kept next to the code, and records why, not only what.

### API documentation with OpenAPI

> **The problem it solved:** API documentation used to be hand-written Word documents or wiki pages that went out of date with the first change. In 2011 Tony Tam at Wordnik created **Swagger**, a machine-readable description of a REST API plus a web page that let anyone try the endpoints. In 2015 the specification was donated to the Linux Foundation and renamed the **OpenAPI Specification**; "Swagger" now usually means the tools (Swagger UI, Swagger Editor). Because the description is generated from the code, it stays up to date, and tools can generate client code from it.

In NestJS, the `@nestjs/swagger` package builds the OpenAPI document from your controllers and DTOs:

```typescript
// main.ts   (npm i @nestjs/swagger)
import { NestFactory } from "@nestjs/core";
import { DocumentBuilder, SwaggerModule } from "@nestjs/swagger";
import { AppModule } from "./app.module";

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  const config = new DocumentBuilder()
    .setTitle("BloodBridge API")
    .setDescription("Donor matching for hospitals")
    .setVersion("1.0")
    .addBearerAuth()                      // adds an "Authorize" button for JWTs
    .build();
  const document = SwaggerModule.createDocument(app, config);
  SwaggerModule.setup("docs", app, document); // UI at /docs, JSON at /docs-json

  await app.listen(process.env.PORT ?? 3000);
}
bootstrap();
```

```typescript
// src/donors/dto/search-donors.dto.ts
import { ApiProperty } from "@nestjs/swagger";
import { Type } from "class-transformer";
import { IsIn, IsLatitude, IsLongitude } from "class-validator";

export class SearchDonorsDto {
  @ApiProperty({ example: 32.5742, description: "Latitude of the hospital" })
  @Type(() => Number) @IsLatitude()
  lat!: number;

  @ApiProperty({ example: 74.0789 })
  @Type(() => Number) @IsLongitude()
  lng!: number;

  @ApiProperty({ enum: ["O+", "O-", "A+", "A-", "B+", "B-", "AB+", "AB-"] })
  @IsIn(["O+", "O-", "A+", "A-", "B+", "B-", "AB+", "AB-"])
  bloodGroup!: string;
}
```

FastAPI does this automatically: every app has interactive docs at `/docs` (Swagger UI) and `/redoc`, and the raw specification at `/openapi.json`, generated from your path operations and Pydantic models (Chapter 26).

> **Difference:** **README vs API docs vs code comments.** The **README** explains the project as a whole: what it is and how to run it. **API docs** (OpenAPI) describe the contract with clients: endpoints, inputs, outputs, errors. **Code comments** explain a specific surprising line to the next developer. Each has a different reader; a project needs all three, each short and current.

> **Real-world example:** When the BloodBridge Flutter developer and the NestJS developer are different people (or the same person on different days), the `/docs` page becomes the contract. The Flutter side reads the response schema there instead of guessing, and tools such as `openapi-generator` can even generate the Dart models from `/docs-json`, so a renamed field shows up as a compile error instead of a runtime crash.

> **In one line:** A README gets people running, ADRs explain why, OpenAPI docs generated from the code define the API contract, and comments explain only the surprising lines.

## 10.16 Estimation

Clients and managers will ask "how long will this take?" every week. Estimating is hard for everyone, because software work contains unknowns. The aim is not a perfect number; it is a **useful, honest** one.

> **Note:** Developers have long joked about the "ninety-ninety rule", attributed to Tom Cargill of Bell Labs: "The first 90 percent of the code accounts for the first 90 percent of the development time. The remaining 10 percent of the code accounts for the other 90 percent of the development time." The joke survives because the last part (edge cases, testing, deployment, polish) is the part beginners forget to estimate.

### A practical method

1. **Break the work down** into tasks of at most one day. "Donor search" is not estimable; "search endpoint with PostGIS query", "DTO and validation", "Flutter search screen", "list item widget", "empty and error states", "tests", "deploy" are.
2. **Estimate each task as a range**, using three numbers: optimistic (O), most likely (M) and pessimistic (P). A common weighted average, from the PERT technique, is **(O + 4M + P) / 6**.
3. **Add the forgotten work:** tests, code review, fixing review comments, deployment, documentation, meetings, and communication with the client.
4. **Name the risks and unknowns.** "I have not used Google Maps clustering before: add half a day to investigate."
5. **Give a range, not a single date:** "6 to 8 working days, most likely 7."
6. **Re-estimate as you learn** and tell people early when the estimate changes.

| Task | O | M | P | (O+4M+P)/6 |
|---|---|---|---|---|
| Search endpoint + PostGIS query | 0.5 | 1 | 2 | 1.1 |
| DTO, validation, tests | 0.5 | 0.5 | 1 | 0.6 |
| Flutter search screen + states | 1 | 1.5 | 3 | 1.7 |
| Map with markers | 0.5 | 1 | 3 | 1.3 |
| Review, fixes, deploy, docs | 0.5 | 1 | 1.5 | 1.0 |
| **Total (days)** | 3 | 5 | 10.5 | **5.6** |

So you might tell the client "5 to 7 working days", and explain that the map is the riskiest part.

> **Difference:** **estimate vs commitment vs target.** An **estimate** is your best prediction ("probably 5–7 days"). A **target** is what the business wants ("we'd like it by the 15th"). A **commitment** is a promise ("I will deliver by the 15th"). Problems start when a target is silently treated as an estimate, or an estimate is heard as a commitment. Say clearly which one you are giving.

> **Common mistake:** Estimating only the happy-path coding time. "The API is two hours" forgets validation, error handling, tests, the Flutter side, review, deployment and the bug found during deployment. Beginners' estimates are often too small by a factor of two to three for exactly this reason.

> **Tip:** Many teams estimate in **story points**: relative sizes (1, 2, 3, 5, 8, 13) that compare tasks with each other rather than predicting hours. Over a few sprints, the team learns how many points it completes per sprint (its **velocity**), and plans with that. As a freelancer you will mostly estimate in days, but keep a record of estimate vs actual for every task. Your own history is the best estimation tool you will ever have.

> **In one line:** Break work into small tasks, estimate ranges, include the invisible work, name the risks, and update people early when the numbers change.

> **From the past:** In 1975 **Fred Brooks** published *The Mythical Man-Month*, based on his years managing IBM's OS/360 operating system, one of the largest software projects of the 1960s. The project ran late, and adding more programmers did not help. Brooks explained why: new people need time to learn the system, and every extra person adds more lines of communication. He summed it up as **Brooks's law**: "adding manpower to a late software project makes it later." He also warned against treating people and months as interchangeable units in an estimate. The lesson for a freelancer or small team: when a project slips, cutting scope or moving the date usually works better than adding hands at the last minute.

## 10.17 Agile, Scrum and Kanban

> **The problem it solved:** Large software projects in the 1970s to 1990s often followed a **waterfall** process: gather all requirements, then design everything, then build everything, then test, then deliver, sometimes years later. By delivery, the requirements had changed and many projects failed or were cancelled. In February 2001, seventeen developers met in Snowbird, Utah, and wrote the **Manifesto for Agile Software Development**. It values "individuals and interactions over processes and tools, working software over comprehensive documentation, customer collaboration over contract negotiation, and responding to change over following a plan". Scrum (presented by Ken Schwaber and Jeff Sutherland in 1995) and Kanban (adapted for software from Toyota's production system) are the two most common ways teams put these values into practice.

### Scrum

Scrum organises work into fixed-length **sprints**, usually two weeks, each ending with working, demonstrable software.

| Part | What it is |
|---|---|
| **Product owner** | Decides what is most valuable; owns the product backlog |
| **Scrum master** | Helps the team follow the process and removes obstacles |
| **Developers** | Everyone who builds the product |
| **Product backlog** | Ordered list of everything that might be built |
| **Sprint planning** | Choose what the team will deliver this sprint |
| **Daily scrum (stand-up)** | 15 minutes: progress, plan for today, blockers |
| **Sprint review** | Demo working software to stakeholders; gather feedback |
| **Retrospective** | Discuss how the team worked; agree one or two improvements |

A good stand-up update is short and specific:

```text
Yesterday: finished the PostGIS radius query and its tests (BB-140).
Today:     Flutter search screen and empty/error states (BB-141).
Blockers:  need the staging FCM key from Ali to test notifications.
```

### Kanban

Kanban has no sprints. Work flows continuously across a **board** of columns, and the key rule is a **WIP limit** (work in progress): a maximum number of items allowed in a column at once.

```text
┌──────────┬───────────────┬──────────────┬──────────┬──────────┐
│ Backlog  │ In progress   │ In review    │ Testing  │ Done     │
│          │ (WIP limit 3) │ (WIP limit 2)│          │          │
├──────────┼───────────────┼──────────────┼──────────┼──────────┤
│ BB-150   │ BB-141 search │ BB-140 query │ BB-138   │ BB-135   │
│ BB-151   │ BB-145 badge  │              │          │ BB-136   │
│ BB-152   │               │              │          │ BB-137   │
└──────────┴───────────────┴──────────────┴──────────┴──────────┘
```

WIP limits stop people starting new work before finishing old work. When "In review" is full, developers review instead of starting something new, so work actually reaches "Done".

> **Difference:** **Scrum vs Kanban.** **Scrum** works in fixed sprints with planned commitments, defined roles and regular ceremonies; it suits teams building a product with a steady rhythm of releases. **Kanban** is a continuous flow with WIP limits and no fixed iterations; it suits support work, maintenance, and solo freelancers whose priorities change daily. Many teams mix them ("Scrumban"). A Trello, GitHub Projects or Jira board with WIP limits is often all a freelancer needs.

> **Difference:** **Agile vs waterfall.** **Waterfall** completes each phase (requirements, design, build, test) for the whole project before the next begins, and delivers once at the end. **Agile** delivers small working increments frequently and adjusts the plan based on feedback. Waterfall can suit work with fixed, well-understood requirements (some government or hardware projects); most software benefits from Agile because requirements change as users see the product.

> **In one line:** Agile means delivering working software in small steps and adapting to feedback; Scrum does it in fixed sprints with set roles, Kanban as a continuous flow with WIP limits.

## 10.18 Working with clients as a freelancer

Freelancing adds a second job to engineering: running a small business. Most freelance projects that go wrong fail because of unclear scope, communication or payment terms, not because of code.

### The life of a project

```text
 1. Discovery call    understand the business problem, users, budget,
       │              deadline; decide whether you are a good fit
       ▼
 2. Proposal          scope, deliverables, timeline, price, terms
       │
       ▼
 3. Agreement         signed contract or written acceptance; deposit
       │
       ▼
 4. Build in          milestones, each demoed on a staging link;
    milestones        weekly updates; change requests handled formally
       │
       ▼
 5. Launch            deploy, domains, store listings, monitoring
       │
       ▼
 6. Handover          code, credentials, docs, training, final invoice
       │
       ▼
 7. Support           an agreed warranty period, then a maintenance plan
```

### Discovery: ask before you quote

Clients describe solutions ("I need an app like Uber"); your job is to find the problem behind them. Useful questions:

- What problem does this solve, and for whom? How is it done today?
- What does success look like in three months? How will you measure it?
- Who are the users? Which devices? Which languages (Urdu, English)?
- What must be in the first version, and what can wait?
- Is there a deadline driven by something real (a launch event, a funding round)?
- What budget range have you planned for?
- Who decides, and who will give feedback?

### The proposal

A good proposal protects both sides by making expectations explicit:

```text
Project:      Pillpoint pharmacy search, version 1
Problem:      patients cannot find which nearby pharmacy has a medicine
In scope:     web app (Next.js) with medicine search, map of pharmacies
              within 5 km, pharmacy dashboard to update stock, admin
              panel; English and Urdu; deployment and domain setup
Out of scope: mobile apps, online payments, delivery tracking
Milestones:   1. Design + search prototype (week 2)       30%
              2. Pharmacy dashboard + admin (week 5)       40%
              3. Launch + handover (week 7)                30%
Includes:     2 rounds of revisions per milestone, 30 days bug fixing
              after launch
Client gives: content, logos, pharmacy list, feedback within 3 days
Change requests: estimated and approved in writing before work starts
Price:        PKR ..., 30% deposit before starting
Ownership:    code and IP transfer to client on final payment
```

> **Difference:** **fixed price vs hourly vs milestone pricing.** **Fixed price** gives the client certainty and rewards you for working efficiently, but the scope must be very clear, or you carry all the risk. **Hourly** (or daily) pricing is fair when scope is uncertain, but clients worry about open-ended costs, and you need to track time honestly. **Milestone** pricing is a fixed price split into stages, each paid on delivery; it is a good default for freelance projects because it balances risk and gives regular cash flow. Ongoing work (maintenance, small changes) suits a monthly **retainer**.

> **Common mistake:** **Scope creep**: agreeing to "one small extra thing" again and again until the project is twice as big at the same price and the deadline slips. The fix is not to refuse every change; it is a **change request** process: "Happy to add WhatsApp login. It is outside the agreed scope; it will take about 2 days and cost X. Shall I add it to milestone 3, or plan it for version 2?" Written, priced, and approved before work starts.

### Communication habits

- **Send a short weekly update** without being asked: done, next, blockers, decisions needed. Silence makes clients nervous.
- **Share progress early on a staging link.** Feedback on week 2 is cheap; feedback on week 7 is expensive.
- **Give bad news early,** with a plan: "The map clustering is harder than expected. I can deliver a simpler version by Friday or the full version next Wednesday. Which do you prefer?"
- **Confirm decisions in writing.** After a call, send a three-line summary of what was agreed.
- **Translate technical terms.** "The database needs an index" becomes "searches will be ten times faster for the same hosting cost".
- **Set boundaries.** Agree working hours and response times; a 2 a.m. WhatsApp message is not an emergency unless the contract says so.

### Handover

At the end of a project, the client should be able to continue **without you**:

- The code in **their** GitHub organisation, with a README that works.
- All accounts (hosting, domain, Firebase, Google Maps, app stores) **owned by the client**, with you invited as a member. Never host a client's production app on your personal account.
- A credentials list delivered securely (a password manager share, never plain email or WhatsApp).
- Short user documentation or a recorded walkthrough for their staff.
- A clear end of the warranty period, and an offer of a maintenance plan.

> **Warning:** Do not start work without a written agreement and, for new clients, a deposit. Do not deliver final source code or transfer ownership before the final payment is received. Keep invoices and agreements; a simple, clear contract (scope, payments, ownership, confidentiality, termination) prevents most disputes, and a lawyer's review of your template is a small one-time cost.

> **Real-world example:** A clinic asks for "a website like the portfolio, plus online appointments". Discovery reveals the real problem: the receptionist spends two hours a day answering WhatsApp messages about timings. Version 1 becomes a fast Next.js site with timings, doctors and a WhatsApp pre-filled booking message (the same pattern as the portfolio's contact form), delivered in two weeks. Full online booking with reminders becomes a priced version 2. The client gets value quickly, and you get a second project.

> **In one line:** Discover the real problem, put scope, milestones and payments in writing, handle changes formally, communicate early and often, and hand over a project the client fully owns.

## 10.19 Accessibility basics

**Accessibility** (often written **a11y**: "a", 11 letters, "y") means people with disabilities can use your product: people who are blind or have low vision, are deaf, have motor impairments, cognitive differences, or temporary limitations such as a broken arm or bright sunlight on a screen. The World Health Organization estimates that around 1.3 billion people, about 1 in 6, live with a significant disability.

> **The problem it solved:** As the web became essential, many sites were unusable with screen readers or keyboards. In 1999 the W3C (World Wide Web Consortium) published the **Web Content Accessibility Guidelines (WCAG) 1.0**. WCAG 2.0 (2008) introduced the four principles still used today, and **WCAG 2.2** (2023) is the current version. Many countries' laws, and many large clients' contracts, require WCAG 2.1 or 2.2 at level **AA**.

WCAG's four principles, often remembered as **POUR**:

| Principle | Meaning | Example |
|---|---|---|
| **Perceivable** | Users can see or hear the content in some form | Alt text on images, captions on videos, enough colour contrast |
| **Operable** | Users can use every control | Everything works with a keyboard; tap targets are large enough |
| **Understandable** | Content and behaviour are clear | Labels on inputs, clear error messages, consistent navigation |
| **Robust** | Works with assistive technology | Semantic HTML, correct ARIA, valid structure |

### The checks that catch most problems

**Web (Next.js, React):**

- Use **semantic HTML**: `<button>` for actions, `<a href>` for navigation, `<nav>`, `<main>`, headings in order (Chapter 11). A `<div onClick>` is invisible to keyboards and screen readers.
- Every image has `alt` text describing it, or `alt=""` if purely decorative.
- Every input has a `<label>` (or `aria-label`). Placeholders are not labels.
- Text contrast at least **4.5:1** against its background (3:1 for large text). Check in Chrome DevTools' colour picker.
- Everything works with **Tab**, **Shift+Tab**, **Enter** and **Space**, and the focus outline is **visible**.
- Do not use colour alone to convey meaning ("fields in red are wrong"); add text or an icon.
- Respect `prefers-reduced-motion` for animations (your portfolio does this for the particle hero).

```tsx
// Inaccessible: no role, no keyboard, no name
<div className="icon-btn" onClick={onDelete}><TrashIcon /></div>

// Accessible: a real button with an accessible name
<button type="button" onClick={onDelete} aria-label="Delete request">
  <TrashIcon aria-hidden="true" />
</button>
```

**Flutter:**

- Material widgets (buttons, text fields, list tiles) include semantics automatically.
- Give icon-only buttons a `tooltip` (which also becomes the screen-reader label) and wrap custom visuals in `Semantics(label: ...)`, as in the `EligibilityBadge` in section 10.7.
- Support large text: test with the system font size at its largest; avoid fixed heights that clip text.
- Keep tap targets at least 48×48 logical pixels (Material's guideline).

```dart
IconButton(
  icon: const Icon(Icons.call),
  tooltip: 'Call donor',          // read aloud by TalkBack and VoiceOver
  onPressed: onCall,
)
```

### Testing accessibility

- **Automated:** Lighthouse's accessibility audit in Chrome DevTools, the axe DevTools extension, and `@axe-core/playwright` inside your E2E tests. These catch roughly a third to a half of issues, such as missing labels and low contrast.
- **Manual:** unplug the mouse and use the site with the keyboard only; turn on a screen reader (NVDA on Windows, VoiceOver on macOS and iOS, **TalkBack** on Android) and complete the main journey with your eyes closed.
- **Flutter:** the `flutter_test` package includes accessibility guideline checks such as `androidTapTargetGuideline`, `textContrastGuideline` and `labeledTapTargetGuideline`, used with `expectLater(tester, meetsGuideline(...))`.

> **Common mistake:** Treating accessibility as a final polish step. Retrofitting a finished app (rebuilding custom controls, fixing every colour) is expensive. Building with semantic elements, labels and sufficient contrast from the start costs almost nothing, and it also improves SEO and makes E2E tests easier to write, because `getByRole("button", { name: "Delete request" })` only works when the button is accessible.

> **In one line:** Accessible products are perceivable, operable, understandable and robust; use semantic elements, labels, contrast and keyboard support from day one, and test with real assistive tools.

> **Looking ahead:** Accessibility is turning from a good practice into a legal requirement in more places. The European Accessibility Act has applied since June 2025 to many digital products sold in the EU, including online shops, banking and e-books, and accessibility lawsuits are already common in the United States. Expect more clients, including small ones, to put WCAG 2.2 AA into contracts and to ask for proof such as an audit report. Expect automated checks in CI to become a normal part of web and mobile projects. What to learn now: build with semantic HTML and Flutter's `Semantics` from the start, run an automated checker on every project, and test one full journey with a keyboard and a screen reader.

## 10.20 Performance basics

The first rule of performance is: **measure before you optimise**. Donald Knuth wrote in 1974 that "premature optimization is the root of all evil" (the full sentence says this is true about 97% of the time). Developers' guesses about what is slow are usually wrong, and section 9.5 showed why: the network and the database dominate, not loops.

### What to measure

| Layer | Key numbers | Good target | Tool |
|---|---|---|---|
| **Web page** | LCP (Largest Contentful Paint): main content visible | ≤ 2.5 s | Lighthouse, PageSpeed Insights, Vercel Speed Insights |
| | INP (Interaction to Next Paint): response to taps and clicks | ≤ 200 ms | Chrome DevTools, real-user data |
| | CLS (Cumulative Layout Shift): content jumping around | ≤ 0.1 | Lighthouse |
| **API** | p95 and p99 latency per endpoint, error rate | p95 well under 300 ms for simple reads | Logs, metrics, APM |
| **Database** | Slow queries, rows scanned | Indexed lookups in single-digit ms | `EXPLAIN ANALYZE`, `pg_stat_statements` |
| **Flutter** | Frame build and raster time | Under 16 ms per frame for 60 fps | Flutter DevTools, `flutter run --profile` |
| **Bundle / app size** | JS sent to the browser; APK/AAB size | Your portfolio's budget: 150 KB first-load JS | `next build` output, `flutter build apk --analyze-size` |

LCP, INP and CLS are Google's **Core Web Vitals**; INP replaced the older FID metric in 2024. They affect search ranking as well as user experience.

### The usual wins

| Problem | Typical fix |
|---|---|
| Large images | Correct size, modern formats (WebP, AVIF), `next/image`, lazy loading |
| Too much JavaScript | Server Components, code splitting (`next/dynamic`), removing heavy libraries |
| Layout shift | Reserve space for images, ads and fonts (`next/font`, width and height) |
| Many API calls per screen | One endpoint returning what the screen needs; caching with TanStack Query or Riverpod |
| Slow queries | Indexes, avoiding N+1 queries, selecting fewer columns (Chapters 29 and 31) |
| Repeated expensive work | Caching (section 9.10) |
| Janky Flutter lists | `ListView.builder`, `const` widgets, fewer rebuilds, heavy work in isolates |
| Server far from users | Hosting in a nearby region, a CDN for static files |

> **Difference:** **latency vs throughput.** **Latency** is how long **one** request takes (measured in milliseconds). **Throughput** is how **many** requests the system completes per second. Caching usually improves both; adding servers improves throughput but not the latency of each request; batching (section 9.17) improves throughput but can add a little latency. Know which one your users or your problem needs.

> **Common mistake:** Measuring performance in the wrong mode or on the wrong machine. Next.js `dev` mode and Flutter debug mode are deliberately slower than production builds, and your fast laptop on office Wi-Fi is not a typical user's phone on mobile data. Measure production builds (`next build && next start`, `flutter run --profile`) with network throttling and a mid-range Android device.

> **In one line:** Measure production builds on realistic devices, find the real bottleneck (usually network, images, JavaScript or the database), fix that, and measure again.

## 10.21 A developer's career path

Titles differ between companies, but the levels describe a common progression. The difference between them is mostly **scope**: how large a problem you can own without supervision, and how much you raise the people around you.

| Level | Typical scope | What people expect |
|---|---|---|
| **Intern / trainee** | Small, well-defined tasks with close guidance | Learns quickly, asks good questions |
| **Junior engineer** | Features with clear requirements; code reviewed closely | Delivers working, tested code; follows conventions; asks for help at the right time |
| **Mid-level engineer** | Whole features end to end, independently | Makes sound technical choices; estimates reliably; reviews others' code |
| **Senior engineer** | Large features or systems; ambiguous problems | Designs systems (Chapter 9), anticipates failure, mentors, improves team practices |
| **Staff / principal engineer** | Problems across several teams or the whole company | Sets technical direction, solves the hardest cross-cutting problems |
| **Engineering manager / tech lead** | A team's people and delivery | Hiring, growth, priorities, communication (a different skill set, not a promotion of the same one) |

> **Difference:** **senior engineer vs engineering manager.** A **senior engineer** (and the staff/principal track above it) grows through technical depth and influence: designing systems, setting standards, mentoring. An **engineering manager** grows through people: hiring, coaching, planning and removing obstacles, and usually writes much less code. Many companies have two parallel ladders so that excellent engineers do not have to become managers to progress. Choose by what kind of work gives you energy.

### T-shaped skills

A useful career shape is the **T**: broad, working knowledge across the whole stack (the horizontal bar), plus **deep** expertise in one or two areas (the vertical bar). This book gives you the horizontal bar. Your projects suggest natural vertical bars:

- **Real-time and mobile systems** (NOX: Flutter, Socket.IO, GPS, background location).
- **Location-based backends** (BloodBridge and Pillpoint: PostGIS, geospatial queries, notifications).
- **AI engineering** (ScamShield AI: LLM APIs, prompt design, RAG and evaluation, Volume 2).

### Paths for a full-stack developer

| Path | What you do | Good fit if you enjoy |
|---|---|---|
| Product company employee | Build and grow one product with a team | Depth, mentorship, stable growth |
| Agency or software house | Many client projects, shorter cycles | Variety, speed, many technologies |
| Freelancer / consultant | Your own clients and business | Independence, sales, direct client work |
| Remote work for international companies | A product team abroad, working from home | Strong written communication, overlap with other time zones |
| Founder | Build your own product | Risk, ownership, wearing every hat |
| Specialist (mobile, backend, AI, DevOps) | Go deep in one area | Mastery of one domain |

Many careers combine these over time: for example, a few years in a product team to learn from senior engineers, then freelancing or a product of your own.

> **In one line:** Career levels grow by scope and influence, not by years; build broad full-stack skills and one or two deep specialities that match the work you enjoy.

> **Looking ahead:** AI tools now handle a lot of the routine coding that junior developers used to learn on, and many companies are already rethinking how many entry-level roles they hire for. Expect employers to look harder for people who can own a feature end to end: understand the requirement, check generated code, test it, deploy it and explain the trade-offs. Expect "AI engineer", meaning someone who builds products on top of models, to keep growing as a path for full-stack developers, which is the path Volume 2 of this series follows. What to learn now: build the habits in this chapter, because judgement, testing, review and clear communication are the parts of the job that tools do not replace.

## 10.22 Keeping learning and building a portfolio

### How to keep learning

Tools change every year; fundamentals change slowly. The chapters of Part I (computers, networks, the terminal, languages, data structures, architecture) will stay useful for decades, while specific framework APIs may change every year. Spend your learning time accordingly.

A learning loop that works:

1. **Learn just enough** from official docs or a good course to start.
2. **Build something real** with it, small but complete: deployed, tested, with a README.
3. **Hit problems and solve them.** This is where most learning happens.
4. **Explain it** to someone else: a blog post, a short video, a talk, a teaching session. Teaching exposes the gaps in your understanding faster than anything else, and since you also create teaching content, every chapter you learn becomes material.
5. **Review** a week later. Spaced repetition (revisiting ideas after increasing gaps) fixes knowledge in long-term memory.

Habits that compound:

- Read the **release notes** of the main tools you use (Next.js, Flutter, NestJS, Prisma, the OpenAI API) when a major version comes out.
- Read good code: the source of libraries you use, and well-known open-source projects in your stack.
- Contribute to open source, even small documentation fixes; it teaches you code review, Git workflow and communication with strangers.
- Follow a few high-quality sources rather than many noisy ones. Official blogs and changelogs beat social media threads.
- Keep the "today I learned" file from section 10.2.

> **Common mistake:** **Tutorial hell**: finishing course after course without building anything independently. Following a tutorial feels like progress, but the skill that employers pay for (turning a vague problem into working software and getting unstuck alone) only grows when you build without a script. After each tutorial, build something **different** with the same tool.

### Building a portfolio

A portfolio shows what you can do better than any CV line. Clients and employers look for **evidence**: real, working, explained projects.

What each portfolio project should have:

- **A live link** (a deployed website, a downloadable APK, a Play Store listing, or at least a screen recording).
- **Source code** on GitHub with a good README (section 10.15).
- **A case study:** the problem, who it was for, your role, the architecture diagram, the hardest technical challenge and how you solved it, the result, and what you would do differently.
- **Professional signals:** tests, CI, a clean commit history, accessibility, performance numbers.

```text
Case study outline: BloodBridge

1. Problem      Hospitals waste hours phoning donors in emergencies.
2. Solution     Flutter app + NestJS API that notifies eligible donors
                within 10 km in seconds.
3. My role      Full-stack: architecture, API, database, mobile app.
4. Architecture (diagram from Chapter 9) and why each piece exists.
5. Challenges   PostGIS radius search; 90-day cooldown rules;
                duplicate notifications on retries → idempotent jobs.
6. Results      Notifications sent in under 5 s for 300 donors;
                tested on low-end Android phones.
7. Learnings    What I would change with more time.
8. Links        Live demo, APK, GitHub, screen recording.
```

> **Real-world example:** Your portfolio site (Next.js 15, React 19, Tailwind v4, Zod-validated content) is itself a portfolio project: it shows a performance budget (about 132 KB first-load JS against a 150 KB budget), accessibility work (visible focus rings, `prefers-reduced-motion`), unit and E2E tests, typed content in one file, and a printable CV page. Writing a short case study about how it was built ("a hand-written Canvas 2D particle engine that pauses off-screen and lowers its particle count when frames get expensive") turns the site from a brochure into evidence of senior-level care.

> **Tip:** Three excellent, deep, well-explained projects are worth more than fifteen half-finished tutorials. Pick projects that solve a real problem for real people, ideally local ones (healthcare, pharmacies, scams in Urdu), because they show judgement and make memorable interview stories.

> **In one line:** Learn fundamentals deeply and tools just in time, build and explain real projects, and present a few of them as live, tested, well-documented case studies.

## 10.23 Putting it all together: shipping one feature professionally

Here is one small feature from ticket to production, using every practice in this chapter. The ticket: **"BB-142: Hospital staff should see masked donor phone numbers until the donor accepts."**

1. **Understand.** Read the ticket and ask the product owner one question: "Should admins also see masked numbers?" (Answer: no, admins see full numbers.) Write the answer in the ticket.
2. **Estimate.** Break it down: utility function, API change, Flutter list item, tests, review, deploy. Estimate 1.5 to 2 days and say so at stand-up (sections 10.16 and 10.17).
3. **Branch.** `git switch -c feat/masked-phone-numbers` from an up-to-date `main` (section 10.14).
4. **Read the docs.** Check how the existing response DTO is mapped and whether `class-transformer`'s `@Expose`/`@Transform` is already used in the project (section 10.2).
5. **TDD the rule.** Write `maskPhone` tests first, then the function (section 10.8). Then a service test: staff see a masked number before acceptance and the full number after; admins always see it in full (section 10.9).
6. **Implement in the right layer.** The masking decision goes in the service's entity-to-DTO mapping, never in the Flutter app, because the full number must never leave the server for unauthorised users (sections 9.1 and 9.4).
7. **Flutter.** Update the donor list tile; add a widget test that it shows `0300•••4567`, and a `Semantics` label that reads "phone number hidden until the donor accepts" (sections 10.7 and 10.19).
8. **Debug a surprise.** The e2e test fails: numbers stored as `+92...` are not masked. Reproduce with one test case, isolate it to the regular expression, fix it, keep the test (section 10.3).
9. **Clean up.** Rename `fmt()` to `toDonorResponse()`, extract the role check into a small function, delete a leftover `console.log` (sections 10.11 and 10.13).
10. **Check locally.** `npm run lint && npm run typecheck && npm test && npm run test:e2e`, `flutter analyze && flutter test`. Coverage shows the new branch for admins is tested (section 10.10).
11. **Document.** Add the masking rule to the Swagger description of `GET /requests/:id/donors` (section 10.15).
12. **Pull request.** Small, self-reviewed, with the description template and two screenshots. CI runs the same checks (section 10.12).
13. **Review.** The reviewer leaves one **issue** (the CSV export endpoint still returns full numbers) and two **nits**. Fix the issue with a test; reply to every comment.
14. **Deploy.** Merge; the pipeline deploys to staging; you check the feature on staging with test accounts, then promote to production. Watch the logs and error tracker for 15 minutes (section 9.12).
15. **Close the loop.** Update the ticket, tell the product owner it is live, and note the actual time (2 days) next to the estimate for future reference.

> **Key idea:** None of these steps is hard. Doing all of them, every time, without being asked, is what makes people trust your work, and trust is what turns a junior developer into the person who gets the important projects.

## Engineering habits cheat sheet

| Situation | Habit |
|---|---|
| New tool or library | Check the version; official docs; tiny experiment |
| A bug | Reproduce → isolate → hypothesise → verify; then add a test |
| "It worked last week" | `git bisect` |
| Need to see everything at one moment | Debugger with breakpoints (F5 in VS Code) |
| Writing logs | Structured, levelled, request IDs, no secrets |
| A business rule | Unit tests with boundary values, ideally TDD |
| External services in tests | Inject dependencies; mock at the edges |
| Code with timers | Fake timers |
| Coverage report | Use it to find gaps, not as a score |
| Unclear code | Rename, extract, guard clauses, named constants |
| Opening a PR | Small, self-reviewed, described, CI green |
| Reviewing a PR | Correctness and security first; label nits |
| A shortcut under deadline | Write it down as debt with a ticket |
| Starting a project | README, `.env.example`, ADRs for big decisions |
| "How long will it take?" | Break down, ranges, include hidden work, name risks |
| A new client | Discovery, written scope, milestones, deposit |
| Building UI | Semantic elements, labels, contrast, keyboard |
| "It's slow" | Measure a production build first |

## Chapter summary

- Professional engineering is a set of habits that **reduce surprises** for users, teammates, clients and your future self.
- Read documentation by checking your **version** first, going to the **official source**, and choosing the right kind of page: tutorial, how-to, reference or explanation.
- **Debug methodically:** reproduce, isolate (cut the system in half repeatedly), form one testable hypothesis, verify it, then add a test. Read the whole error message. Use `git bisect` for regressions.
- **Debuggers** (VS Code with `launch.json`, Chrome DevTools, Flutter DevTools) show the whole state of a paused program. Logs show selected values over time.
- **Log levels** (fatal, error, warn, info, debug, trace) let production stay quiet but informative.
- The **testing pyramid**: many fast **unit** tests, some **integration** tests, few **end-to-end** tests. Use Vitest/Jest, supertest, Playwright, `flutter_test`, `integration_test` and pytest.
- **TDD** follows red, green, refactor. **Test doubles** (stubs, fakes, mocks, spies) replace slow or dangerous dependencies; inject dependencies and mock only at the edges. **Fake timers** control time.
- **Coverage** shows untested code; it does not measure test quality.
- **Clean code:** clear names, small functions, guard clauses, named constants, comments that explain why, DRY for knowledge, KISS and YAGNI.
- **Code review:** small, described, self-reviewed PRs; reviewers check correctness and security first and comment kindly, marking what is blocking.
- **Refactor** in small tested steps; treat **technical debt** as a deliberate, recorded loan.
- Use a simple **Git workflow**: short branches, clear commits, pull requests, `main` always deployable.
- Write a working **README**, record big decisions in **ADRs**, and generate **OpenAPI** docs from code.
- **Estimate** with breakdowns and ranges, include invisible work, and distinguish estimates, targets and commitments.
- **Agile** delivers small increments and adapts; **Scrum** uses sprints and roles; **Kanban** uses flow and WIP limits.
- **Freelancing:** discovery, written scope and milestones, formal change requests, regular updates, deposits, and a handover the client fully owns.
- **Accessibility** follows WCAG's POUR principles; **performance** starts with measuring production builds (Core Web Vitals, p95 latency, frame times).
- Careers grow by **scope and influence**; keep learning by building and teaching, and show your skill through a few deep, live, documented **portfolio** projects.

## Key terms

| Term | Simple meaning |
|---|---|
| Reference documentation | Precise details of every function, option and type |
| Reproduce | Make a bug happen on demand with exact steps |
| Hypothesis | One specific, testable guess about a bug's cause |
| `git bisect` | Git's binary search for the commit that introduced a bug |
| Rubber duck debugging | Explaining code aloud, line by line, to find the flaw |
| Breakpoint | A line where the debugger pauses the program |
| Step over / into / out | Run a line / enter a function / finish the function |
| Log level | How important a log message is (error, warn, info, debug) |
| Unit test | Tests one piece of code in isolation |
| Integration test | Tests several parts working together |
| End-to-end test | Tests a full user journey through the real interface |
| Testing pyramid | Many unit, fewer integration, few E2E tests |
| Flaky test | A test that passes or fails randomly |
| Regression | A bug in something that used to work |
| Arrange, Act, Assert | The three parts of every test |
| TDD | Writing the failing test before the code: red, green, refactor |
| Test double | A stand-in for a real dependency in tests |
| Stub / mock | A double that returns fixed answers / one that checks calls |
| Fake timers | Test tools that control `setTimeout` and the clock |
| Code coverage | Which lines and branches ran during tests |
| Magic number | An unnamed literal value in code |
| Guard clause | An early return that handles a special case first |
| DRY / KISS / YAGNI | One home per rule / keep it simple / don't build it yet |
| Pull request | A proposed change, reviewed before merging |
| Nit | A minor, non-blocking review comment |
| Refactoring | Changing structure without changing behaviour |
| Technical debt | The future cost of shortcuts taken now |
| Conventional Commits | A commit format: `type(scope): summary` |
| Feature flag | A switch that turns a feature on or off without deploying |
| ADR | A short record of one architecture decision |
| OpenAPI / Swagger | A machine-readable API description / tools that use it |
| Story points / velocity | Relative task sizes / points a team completes per sprint |
| Sprint | A fixed period (often two weeks) of planned work in Scrum |
| WIP limit | Maximum number of items allowed in a Kanban column |
| Scope creep | Requirements growing without agreed changes to time or price |
| Retainer | A monthly fee for ongoing work or support |
| WCAG / POUR | Accessibility guidelines / perceivable, operable, understandable, robust |
| Core Web Vitals | LCP, INP and CLS: Google's user-experience metrics |
| T-shaped skills | Broad knowledge plus deep expertise in one area |

## Exercises

1. Pick a library you use (Prisma, Riverpod or Tailwind). Find its tutorial, a how-to guide, the reference page for one function, and an explanation page. Write one sentence on what each taught you.
2. Create a `.vscode/launch.json` in a NestJS or Node project. Set a conditional breakpoint that pauses only for one specific ID, and use the debug console to inspect a variable.
3. Introduce a deliberate bug in a small project across ten commits, then find it with `git bisect run` and a test command.
4. Rewrite five `console.log` calls in one of your projects with a logger at the correct levels, and redact one sensitive field.
5. Write Vitest tests for a function `canAcceptRequest(donor, request, today)` covering every rule and the boundary values (day 89, day 90, age 18, age 65).
6. Using TDD, write `formatPKR(paisa: number): string` that returns strings such as `"Rs 1,250.50"`. Show each red, green and refactor step in separate commits.
7. Write a `NotifyService` test with Jest or Vitest where the push sender fails for the second donor. Decide and test the correct behaviour: stop, skip, or retry?
8. Write a Flutter widget test for a donor card that shows the name, blood group and a "Call" button with a tooltip. Add a semantics label check.
9. Write pytest tests for a FastAPI endpoint `POST /scan` covering a valid scam message, a safe message, empty input and input over the maximum length.
10. Run coverage on one project. Find one uncovered branch that matters, and write the missing test.
11. Take a 40-line function from one of your projects and refactor it in at least four small committed steps (rename, extract constant, guard clauses, extract function), running tests after each.
12. Write a README for one of your projects using the template in section 10.15. Then clone the repository into a new folder and follow your README exactly; fix every step that fails.
13. Estimate a "pharmacy stock upload from CSV" feature for Pillpoint using the three-point method. List the tasks, the risks and the range you would give the client.
14. Write a one-page proposal for a fictional client (a clinic that needs an appointment-booking web app), with scope, out-of-scope items, milestones, payment terms and a change-request clause.

## Interview questions

> **Interview:** How do you approach debugging a problem you have never seen before?

First I reproduce it reliably and write down the exact steps, inputs and environment. Then I isolate it by cutting the system in half: is the data wrong in the database, in the API response, or only in the UI? I read the full error and stack trace, starting with the first frame in our own code. I form one specific hypothesis, test it with the smallest possible check such as a log line, breakpoint or query, and change one thing at a time. For regressions I use `git bisect`. Once I find the cause, I write a test that fails, fix the code so it passes, and confirm the original steps no longer reproduce the bug.

> **Interview:** Explain the testing pyramid.

It is a guideline for balancing automated tests: many unit tests at the base because they are fast, precise and stable; fewer integration tests in the middle that check components working together, such as the API with a real database; and a small number of end-to-end tests at the top that exercise critical user journeys through the real interface. Higher levels give more realistic confidence but are slower, more expensive to maintain and more prone to flakiness, so you use them sparingly for the journeys that matter most.

> **Interview:** What is the difference between a mock and a stub?

A stub supplies predetermined answers to the code under test, such as a repository that always returns three donors, and the test then asserts on the result. A mock is configured to record or expect interactions, and the test asserts on those interactions, for example that the push sender was called twice with particular tokens. Libraries like Jest and Vitest use `fn()` for both, but the distinction clarifies whether a test checks state or behaviour. I mock at system edges, such as the network, database, time and randomness, and avoid mocking internal logic.

> **Interview:** Is 100% code coverage a good goal?

Not as a hard target. Coverage measures which code ran during tests, not whether the tests verify correct behaviour; a test without meaningful assertions still adds coverage. Chasing 100% leads to brittle tests of trivial code. I treat coverage as a tool for finding untested areas, focus on high branch coverage for business logic, require tests for every fixed bug, and make sure coverage does not drop in a pull request.

> **Interview:** What do you look for when reviewing a pull request?

First, correctness: does it do what the ticket asks, including edge cases, null handling and errors. Second, security: input validation, authorisation and ownership checks, no secrets, no queries built from strings. Third, design: is the logic in the right layer and consistent with the codebase. Then tests, whether important behaviour is covered, and readability. Formatting should be left to tools. I phrase comments as questions or suggestions with reasons, mark which are blocking, and mention good work too.

> **Interview:** What is technical debt, and how do you manage it?

Technical debt is the future cost of shortcuts or outdated design: like a loan, it lets you ship faster now but adds interest to every later change in that area. Some debt is a sensible, deliberate decision under a deadline. I manage it by recording it in tickets with context, explaining its cost in business terms so time can be allocated, paying it down continuously with a share of each sprint and by leaving touched code cleaner, and prioritising debt in the parts of the code that change most often.

> **Interview:** How do you estimate a task?

I break it into tasks of a day or less, estimate each as a range with optimistic, likely and pessimistic values, and add the work people forget: tests, review, deployment, documentation and communication. I identify risks and unknowns explicitly and sometimes time-box a short investigation first. I give a range rather than a single date, make clear whether I am giving an estimate or a commitment, and update stakeholders early if things change. I also compare my estimates with actual time afterwards to improve.

> **Interview:** What is the difference between Scrum and Kanban?

Scrum organises work into fixed-length sprints with a planned set of items, defined roles such as product owner and scrum master, and regular events: planning, daily stand-ups, review and retrospective. Kanban is a continuous flow of work across a board, with work-in-progress limits per column instead of sprints, and items are pulled as capacity frees up. Scrum suits teams with a steady product cadence; Kanban suits support, maintenance or rapidly changing priorities. Both aim to deliver small increments and improve continuously.

> **Interview:** How do you make a web application accessible?

I build with semantic HTML so buttons, links, headings and landmarks are meaningful to assistive technology; give every image appropriate alt text and every input a label; ensure contrast of at least 4.5:1 for normal text; make every interaction work with the keyboard with a visible focus indicator; avoid conveying meaning by colour alone; and respect reduced-motion preferences. I test with Lighthouse or axe, including axe in Playwright tests, and manually with only a keyboard and with a screen reader, aiming for WCAG 2.2 level AA.

> **Interview:** Tell me how you would hand over a freelance project to a client.

The client should be able to continue without me. Code lives in the client's own repository with a working README, environment example file and architecture notes; all accounts, such as hosting, domain, Firebase, maps and app stores, are owned by the client with me as an invited member; credentials are transferred through a secure channel such as a password manager; staff get short user documentation or a recorded walkthrough; and the warranty period and the options for ongoing maintenance are stated in writing. Ownership of the code transfers on final payment, as agreed in the contract.
