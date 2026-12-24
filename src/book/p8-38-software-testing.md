# Chapter 38: Software Testing from A to Z

Every app you have built in this book has a moment where you click around, see that it works and move on. That check happens once, by hand, on your laptop. A week later you change the delivery fee formula, and the checkout page quietly starts charging Rs 0 for delivery. Nobody clicks the old path again, so nobody notices until the finance team asks why revenue dropped. A **test** is that click-around written down as code, so the computer repeats it on every change, in seconds, forever.

Testing is also the skill that separates a developer who "writes code" from one a team can trust with production. Interviewers ask about the test pyramid, mocks versus fakes and flaky tests because the answers show whether you have worked on a real codebase. Clients care because bugs found by users cost money and reputation. You care because a good test suite lets you refactor a messy service on a Friday afternoon without fear.

This chapter covers testing from the first `expect` to a full suite for a real API. You will learn why each kind of test exists, which tool fits each layer of your stack (Vitest and Jest for TypeScript, React Testing Library for components, Playwright for browsers, supertest and Pact for APIs, pytest for Python, `flutter_test` for mobile, Testcontainers for databases and k6 for load), and the professional habits that keep a suite fast and trustworthy. Chapter 24 (sections 24.20 and 24.21) showed NestJS unit and e2e tests, Chapter 26 (section 26.24) showed pytest with FastAPI and Chapter 34 showed tests in CI. This chapter goes wider and deeper, and ends with a complete test suite for a food delivery order API.

**What you will learn in this chapter**

- Why testing exists, what it can and cannot prove, and what a bug costs at each stage
- The test pyramid, the testing trophy and how to choose a mix of tests
- Every common kind of test: unit, integration, contract, end-to-end, smoke, regression, performance, load, security, accessibility and visual
- Test doubles (dummies, stubs, spies, mocks and fakes) and when each one helps or hurts
- TDD and BDD, with a worked red-green-refactor example
- Vitest and Jest in depth: matchers, async code, module mocks, fake timers, snapshots and coverage
- React Testing Library and Mock Service Worker for components that fetch data
- Playwright end-to-end tests: locators, auto-waiting, fixtures, traces and visual comparisons, and how Cypress differs
- API testing with supertest, Postman and Bruno collections, and contract tests with Pact
- pytest in depth: fixtures, `parametrize`, `monkeypatch`, coverage and async tests with httpx
- Flutter unit, widget, golden and integration tests
- Real database tests with Testcontainers, and load tests with k6
- Property-based testing, mutation testing, test data factories, flaky tests and what coverage really means
- Running tests in CI and testing AI features
- A complete, layered test suite for a food delivery order API

> **Analogy:** Think of a car factory. Workers check every bolt and every spark plug on a bench before it goes near a car: those are **unit tests**. Then the engine is assembled and run on a stand, connected to a real fuel pump: that is an **integration test**. A finished car is taken around the test track by a driver who uses it like a customer: that is an **end-to-end test**. A few cars are driven non-stop for days on a rolling road to see what breaks under strain: that is a **load test**. Each check catches problems the others miss, and the cheap bench checks happen thousands of times a day while the test-track drives happen far less often. We will come back to this factory throughout the chapter.

## 38.1 Why testing exists

### What a test is

A **test** is a small program that runs part of your real program with known inputs and checks that the output is what you expect. If the check fails, the test fails and tells you where. A collection of tests is a **test suite**, and the program that finds and runs them and prints the results is a **test runner**.

Here is the smallest useful test, written with Vitest, the runner you will use most in this chapter:

```typescript
// src/money.ts
export function formatRupees(paisa: number): string {
  // Store money as whole paisa (integers) and only format at the edge.
  return `Rs ${(paisa / 100).toLocaleString('en-US')}`;
}
```

```typescript
// src/money.test.ts
import { describe, it, expect } from 'vitest';
import { formatRupees } from './money';

describe('formatRupees', () => {
  it('formats whole rupees with thousands separators', () => {
    expect(formatRupees(250000)).toBe('Rs 2,500');
  });

  it('formats zero', () => {
    expect(formatRupees(0)).toBe('Rs 0');
  });
});
```

`describe` groups related tests. `it` (or its alias `test`) defines one test with a sentence-like name. `expect(value).toBe(expected)` is an **assertion**: a check that throws an error if it is false. When an assertion throws, the runner marks that test as failed and moves on to the next.

### What testing gives you

Tests are not only about finding bugs. A good suite gives a team five things:

1. **Confidence to change code.** You can refactor or upgrade a library and know within minutes whether something broke.
2. **Faster feedback.** A failing test points at the exact function and input, instead of a vague user report a week later.
3. **Living documentation.** A test named "refuses orders below the Rs 300 minimum" tells a new developer a business rule, and unlike a wiki page it cannot go out of date without failing.
4. **Better design.** Code that is hard to test is usually tangled. Writing tests pushes you towards small functions with clear inputs and outputs.
5. **Protection against old bugs coming back.** When you fix a bug, you add a test that reproduces it. That bug can never return silently.

### The cost of a bug grows with time

A bug caught by a unit test while you type costs seconds. The same bug caught in code review costs minutes, in a staging environment hours, and in production it can cost refunds, lost customers, a security incident or a night of on-call work. Most of testing strategy is about catching each kind of bug at the cheapest stage that can catch it.

```text
 Where the bug is found        Typical cost to fix
 ───────────────────────────   ─────────────────────────────────────
 While typing (unit test)      seconds, one file
 In CI on the pull request     minutes, one developer
 In code review / QA           hours, two or three people
 In staging                    a day, a re-deploy
 In production                 refunds, support tickets, reputation,
                               incident reports, sometimes legal risk
```

### What tests cannot do

The computer scientist **Edsger Dijkstra** wrote in 1969 that testing can show the presence of bugs, but never their absence. A passing suite means "every case we thought of works". It says nothing about the cases nobody thought of. That is why later sections cover tools that think of cases for you (property-based testing and fuzzing) and tools that test your tests (mutation testing).

> **From the past:** On 4 June 1996 the first **Ariane 5** rocket, Flight 501, broke up about 37 seconds after lift-off from Kourou in French Guiana. Its inertial reference system reused software from the smaller Ariane 4. One routine converted a 64-bit floating-point value related to horizontal velocity into a 16-bit signed integer. Ariane 5 flew a faster trajectory than Ariane 4, the value no longer fitted, and the conversion raised an error that shut the unit down. The backup unit ran the same code and had failed the same way a moment earlier. The inquiry board found that the reused system had not been tested with realistic Ariane 5 flight data. The lesson for every developer: code that "already works" must be retested whenever the conditions around it change, and the inputs in your tests must match the real world it now runs in.

> **In one line:** A test is a repeatable, automatic check that a piece of code still does what you promised, and a suite of them lets you change code without fear.

## 38.2 The test pyramid and the testing trophy

### The pyramid

> **The problem it solved:** In the early 2000s many teams tested mostly through the user interface, with large suites of recorded browser scripts or manual test plans. These were slow, broke whenever a button moved and took hours to run, so developers stopped running them. **Mike Cohn** described the **test automation pyramid** in his 2009 book *Succeeding with Agile*: many fast unit tests at the bottom, fewer service tests in the middle, and very few UI tests at the top. **Martin Fowler** later popularised it in a short article. The shape was a reminder that each step up costs more to write, run and maintain.

```text
                      ▲  slower, costlier, more realistic
                     ╱ ╲
                    ╱E2E╲          a handful: critical user journeys
                   ╱─────╲
                  ╱ inte- ╲        dozens to hundreds: API + real DB,
                 ╱ gration ╲       modules working together
                ╱───────────╲
               ╱    unit     ╲     hundreds to thousands: pure logic,
              ╱───────────────╲    one function or class at a time
                      ▼  faster, cheaper, more precise
```

### The trophy

In 2018 **Kent C. Dodds**, a well-known JavaScript teacher, proposed the **testing trophy** for frontend work. He built it on a 2016 tweet by Vercel's founder **Guillermo Rauch**: "Write tests. Not too many. Mostly integration." The trophy has four layers. At the bottom is **static** analysis (TypeScript and ESLint catch typos and type errors for free). Above it sit **unit** tests, then the widest layer, **integration** tests, and at the top a few **end-to-end** tests.

```text
            ┌─────────┐
            │   E2E   │            few
       ┌────┴─────────┴────┐
       │    INTEGRATION    │       most of your effort
       └────┬─────────┬────┘
            │  UNIT   │            some
     ┌──────┴─────────┴──────┐
     │ STATIC (TS, ESLint)   │     always on
     └───────────────────────┘
```

> **Difference:** **Test pyramid vs testing trophy.** Both say "few end-to-end tests". The pyramid puts most tests at the unit level, which suits backends full of business rules: pricing, state machines, validation. The trophy puts most effort into integration tests, because in a React app most bugs live in how components, hooks and data fetching fit together, and testing a component the way a user uses it catches more than testing each hook alone. Use the pyramid for your NestJS and FastAPI services and the trophy for your Next.js and Flutter screens. Neither is a law: the goal is the most confidence per minute of test time.

### Choosing your mix

Ask two questions about each piece of code: "how much logic does it contain?" and "how much does it depend on other systems?"

| Code | Lots of logic? | Talks to other systems? | Best test |
|---|---|---|---|
| Delivery fee formula | Yes | No | Unit |
| Order state machine | Yes | No | Unit |
| SQL query in a repository | Some | Database | Integration with a real database |
| REST endpoint | Some | DB, auth, other services | API integration (supertest) |
| React form with validation | Some | API | Component integration (RTL + MSW) |
| Login, checkout, payment | Little new | Everything | A few E2E tests (Playwright) |
| Contract between two teams | No | Another service | Contract test (Pact) |

> **Real-world example:** A food delivery app like **foodpanda** could arrange its tests like this. Thousands of unit tests cover delivery fees, promo rules, rider pay and the order state machine, and run in under a minute. A few hundred API tests hit each endpoint with a real PostgreSQL database in a container. A dozen Playwright journeys cover "browse a restaurant, add items, pay, track the order". The rider app and the order API check each other with contract tests, so the API team cannot rename a field the rider app depends on. A load test runs before every big promotion such as a cricket-final discount.

> **In one line:** Put most tests where they are cheap and precise, add enough integration tests to prove the parts fit, and keep a few end-to-end tests for the journeys that make money.

## 38.3 The kinds of tests

Testers use many names, and teams often mean slightly different things by them. This table gives the common meaning of each, with the tool you will use for it in this chapter.

| Kind | What it checks | Speed | Tools in this chapter |
|---|---|---|---|
| Unit | One function or class, dependencies replaced | Milliseconds | Vitest, Jest, pytest, `flutter_test` |
| Integration | Several real parts together (code + DB, API + DB) | Seconds | supertest, Testcontainers, httpx |
| Component | One UI component rendered and used | Milliseconds | React Testing Library, widget tests |
| Contract | Two services agree on request and response shapes | Seconds | Pact |
| End-to-end (E2E) | A whole user journey through the real UI | Seconds to minutes | Playwright, Cypress, `integration_test` |
| Smoke | "Is it alive at all?" after a deploy | Seconds | A few HTTP checks, one Playwright test |
| Regression | Old features and fixed bugs still work | Varies | Your whole suite, run on every change |
| Performance | Speed of one operation or page | Varies | Benchmarks, Lighthouse |
| Load / stress / soak | Behaviour under many users, beyond limits, or for hours | Minutes to hours | k6 |
| Security | Common attacks fail, dependencies are safe | Varies | Negative tests, `npm audit`, OWASP ZAP |
| Accessibility | Screen readers and keyboards can use the app | Seconds | axe with Playwright |
| Visual | The page still looks the same, pixel by pixel | Seconds | Playwright screenshots, golden tests |

> **Difference:** **Unit vs integration test.** A unit test checks one piece with everything around it replaced, so it is fast and tells you exactly which function broke, but it cannot see a wrong SQL query or a mismatched field name between layers. An integration test runs real pieces together, such as your repository and a real PostgreSQL, so it catches wiring bugs, but it is slower and a failure can come from several places. A useful rule: if a test touches a network, a database or the file system, it is an integration test.

> **Difference:** **Smoke test vs regression test.** A **smoke test** is tiny and shallow: right after a deploy it checks that the server answers `/health`, the home page loads and a user can log in. It takes seconds and tells you whether to roll back. The name comes from hardware: switch the device on and see if smoke comes out. A **regression test** is any test that protects behaviour that used to work. Your whole suite is a regression suite. The term matters most when you fix a bug: the test that reproduces the bug becomes a regression test.

> **Difference:** **Load vs stress vs soak vs spike test.** All four send many requests. A **load test** uses the traffic you expect at peak, to check you meet your speed targets. A **stress test** keeps increasing traffic past that point to find where and how the system breaks. A **soak test** runs normal load for hours, to find memory leaks and connections that are never released. A **spike test** jumps from quiet to very busy in seconds, like a promo notification sent to a million phones at once.

**Acceptance tests** is another term you will hear. It means tests written from the customer's point of view that decide whether a feature is "done". They are usually end-to-end or API tests, often written in BDD style (section 38.6). **Exploratory testing** is a skilled human using the app to find what scripted tests missed. It does not replace automation, and automation does not replace it.

> **In one line:** Each kind of test answers a different question, from "does this function work?" to "does the whole system survive Friday night?", and a healthy project asks most of them.

## 38.4 What makes a good test

### Arrange, act, assert

Most good tests have three parts, often separated by blank lines:

1. **Arrange**: build the inputs and the world the code needs.
2. **Act**: call the one thing you are testing.
3. **Assert**: check the result.

```typescript
// src/cart.test.ts
import { it, expect } from 'vitest';
import { Cart } from './cart';

it('adds the quantity when the same item is added twice', () => {
  // Arrange
  const cart = new Cart();
  cart.add({ id: 'biryani', price: 45000 }, 1);

  // Act
  cart.add({ id: 'biryani', price: 45000 }, 2);

  // Assert
  expect(cart.lines).toEqual([{ id: 'biryani', price: 45000, quantity: 3 }]);
});
```

The BDD world calls the same three parts **Given, When, Then**.

### The FIRST properties

Good unit tests are:

- **Fast**: milliseconds, so you run them on every save.
- **Isolated** (or independent): each test sets up its own data and can run alone or in any order.
- **Repeatable**: the same result every time, on every machine. No real clock, random numbers or network unless controlled.
- **Self-checking**: the test decides pass or fail itself. Nobody reads a log to decide.
- **Timely**: written with the code, not months later.

### Test behaviour, not implementation

A test should describe what the code promises to its callers, not how it does the work inside. If you rename a private helper or switch a loop for `reduce`, no test should fail, because no behaviour changed. Tests tied to internals break on every refactor and teach the team to ignore failures.

```typescript
// Bad: tied to how the cart stores data inside
expect(cart['_items'].get('biryani')).toBe(3);

// Good: tied to what callers can observe
expect(cart.quantityOf('biryani')).toBe(3);
expect(cart.total()).toBe(135000);
```

### Choose inputs on purpose

Good tests come from good inputs. Use these techniques when choosing them:

- **Equivalence classes.** Inputs that the code treats the same way form a class. Test one value from each class: a valid quantity, zero, a negative number, a huge number.
- **Boundaries.** Bugs gather at edges. If delivery is free from Rs 2,000, test Rs 1,999.99, Rs 2,000 and Rs 2,000.01. If the first 3 km are included, test 3.0 km and 3.01 km.
- **The unhappy path.** Empty lists, `null`, missing fields, duplicate requests, expired tokens, another user's id.
- **Real-world data.** Urdu names, emojis, very long addresses, phone numbers with and without `+92`.

> **Common mistake:** Writing tests that only check the happy path, then calling the feature "tested". Most production bugs come from the edges: an empty cart, a promo code typed in lower case, a request sent twice because the rider's network dropped. The fix is a habit: for every happy-path test, write at least one test for an edge or a failure, and name it after the rule it protects.

### One reason to fail

Each test should check one behaviour, so its name tells you what broke. That does not mean one `expect` per test. Checking several fields of the same result in one test is fine. Checking "creates an order" and "sends a notification" and "rejects a bad promo" in one test is not, because the first failure hides the rest.

Names matter. Prefer "charges Rs 20 per km after the first 3 km" over "test fee 2". When it fails in CI, the name alone should tell a teammate which business rule broke.

> **In one line:** A good test sets up its own world, does one thing, checks what a caller can see, and fails for exactly one reason that its name explains.

## 38.5 Test doubles: dummies, stubs, spies, mocks and fakes

Code rarely works alone. An order service talks to a database, a payment gateway, an SMS provider and a clock. In a unit test you replace these with **test doubles**, the general name for any stand-in object, like a stunt double in a film.

> **The problem it solved:** By the mid-2000s every testing book and framework used the words "mock", "stub" and "fake" differently, and teams talked past each other. In 2007 **Gerard Meszaros** published *xUnit Test Patterns*, which gave the family one name, **test double**, and defined five kinds of double. **Martin Fowler**'s essay "Mocks Aren't Stubs" spread the same vocabulary. The names below are the ones most teams use today, even though tools such as `vi.fn()` and `jest.fn()` can play every role.

| Double | What it does | Example in a food delivery app |
|---|---|---|
| Dummy | Passed in only to fill a parameter; never used | A logger the code path never calls |
| Stub | Returns fixed answers to calls | A payment gateway that always says "approved" |
| Spy | Records how it was called, so you can check later | An SMS sender that remembers each message |
| Mock | A spy with expectations set in advance | "Expect `charge` to be called once with Rs 999" |
| Fake | A working but simpler implementation | An in-memory order repository using a `Map` |

All five in TypeScript, around one small service:

```typescript
// src/checkout.ts
export interface PaymentGateway {
  charge(customerId: string, amount: number): Promise<{ ok: boolean; ref?: string }>;
}
export interface Sms { send(phone: string, text: string): Promise<void> }
export interface Logger { info(msg: string): void }

export class Checkout {
  constructor(
    private readonly payments: PaymentGateway,
    private readonly sms: Sms,
    private readonly logger: Logger,
  ) {}

  async pay(customer: { id: string; phone: string }, amount: number): Promise<string> {
    const result = await this.payments.charge(customer.id, amount);
    if (!result.ok || !result.ref) throw new Error('PAYMENT_DECLINED');
    await this.sms.send(customer.phone, `Paid Rs ${amount / 100}. Ref ${result.ref}`);
    return result.ref;
  }
}
```

```typescript
// src/checkout.test.ts
import { describe, it, expect, vi } from 'vitest';
import { Checkout, type PaymentGateway, type Sms, type Logger } from './checkout';

const customer = { id: 'c1', phone: '+923001234567' };
const dummyLogger: Logger = { info: () => {} };           // dummy: never used

describe('Checkout.pay', () => {
  it('returns the payment reference when the charge succeeds', async () => {
    const stubGateway: PaymentGateway = {                 // stub: canned answer
      charge: async () => ({ ok: true, ref: 'TX-1' }),
    };
    const sms: Sms = { send: vi.fn().mockResolvedValue(undefined) }; // spy
    const checkout = new Checkout(stubGateway, sms, dummyLogger);

    const ref = await checkout.pay(customer, 99900);

    expect(ref).toBe('TX-1');
    // Using the spy: check the outgoing message afterwards.
    expect(sms.send).toHaveBeenCalledWith('+923001234567', 'Paid Rs 999. Ref TX-1');
  });

  it('does not send an SMS when the charge is declined', async () => {
    const gateway = { charge: vi.fn().mockResolvedValue({ ok: false }) };
    const sms = { send: vi.fn() };
    const checkout = new Checkout(gateway, sms, dummyLogger);

    await expect(checkout.pay(customer, 99900)).rejects.toThrow('PAYMENT_DECLINED');

    // Mock-style: the exact calls are part of the expectation.
    expect(gateway.charge).toHaveBeenCalledTimes(1);
    expect(gateway.charge).toHaveBeenCalledWith('c1', 99900);
    expect(sms.send).not.toHaveBeenCalled();
  });
});
```

A fake is a real, small implementation, such as an in-memory order repository backed by a `Map`. It is the most useful double for repositories, because tests read naturally and the fake can be reused everywhere. Section 38.22 uses a fake menu catalogue in the same way.

> **Difference:** **Stub vs mock.** A stub answers questions: "when you are asked for the price, say Rs 450". The test then checks the **result** of the code under test. A mock checks **interactions**: "`charge` must be called once with these arguments". Use stubs for queries (calls that return data) and check outgoing commands (calls that cause effects such as sending an SMS or charging a card) with spies or mocks. Checking every call to every query makes tests brittle without catching more bugs.

> **Difference:** **Mock vs fake.** A mock is scripted per test and knows nothing about the real behaviour: if you forget to script a call, it returns `undefined`. A fake actually works: an in-memory repository really stores and finds orders, so tests can create an order and then read it back. Fakes take more effort once but make many tests simpler. The risk is that the fake drifts from the real thing, which is why you also need integration tests against the real database (section 38.13).

> **Common mistake:** Mocking everything, including your own code. A test that replaces the repository, the pricing module and the validator, then checks that the controller called each one, only proves that the code calls what it calls. It passes even when the real SQL is wrong, and it breaks every time you refactor. Mock only at the **boundaries** you do not control or that are slow or costly: payment gateways, SMS, email, other teams' APIs, the clock and randomness. Let your own modules run for real.

> **In one line:** Replace slow or uncontrollable dependencies with the simplest double that does the job: stubs for answers, spies and mocks for outgoing commands, fakes for stateful things like repositories.

## 38.6 TDD and BDD

### Test-driven development

> **The problem it solved:** Testing used to be a separate phase at the end of a project, done by a separate team, often by hand. **Kent Beck** wrote **SUnit**, a small testing framework for Smalltalk, in the mid-1990s. In 1997, on a flight to the OOPSLA conference in Atlanta, Beck and **Erich Gamma** wrote **JUnit**, the same idea for Java. JUnit spread fast and its design (test classes, assertions, set-up and tear-down) became the "xUnit" family that Jest, pytest and almost every other runner copy. Beck's 2002 book *Test-Driven Development: By Example* turned the practice of writing the test first into a named method.

**Test-driven development** (TDD) is a short loop:

1. **Red**: write a small test for behaviour that does not exist yet. Run it and watch it fail. The failure proves the test can fail.
2. **Green**: write the simplest code that makes it pass, even if it is ugly.
3. **Refactor**: clean up the code and the test, with the test protecting you. Then pick the next small behaviour.

```text
        ┌──────────► RED: write a failing test ──────────┐
        │                                                 ▼
   REFACTOR: tidy code                      GREEN: simplest code
   with tests passing  ◄─────────────────── that passes
```

A worked example. The rule: "Delivery costs Rs 99 for the first 3 km, plus Rs 20 for each started kilometre after that." Money is in paisa.

**Red.** Write the first two tests before any code exists:

```typescript
// src/delivery-fee.test.ts
import { it, expect } from 'vitest';
import { deliveryFee } from './delivery-fee';

it('charges the base fee for trips up to 3 km', () => {
  expect(deliveryFee(2)).toBe(9900);
  expect(deliveryFee(3)).toBe(9900);
});

it('adds Rs 20 for each started km after the first 3', () => {
  expect(deliveryFee(3.2)).toBe(11900);  // a started km counts as a whole km
  expect(deliveryFee(5)).toBe(13900);
});
```

They fail because `deliveryFee` does not exist. **Green**: write the simplest code that passes. (A strict TDD practitioner would first return `9900` to pass only the first test, then let the second test force the real logic.)

```typescript
// src/delivery-fee.ts
export function deliveryFee(km: number): number {
  const extraKm = Math.max(0, Math.ceil(km - 3));
  return 9900 + extraKm * 2000;
}
```

The next test covers bad input such as a negative distance, which forces a guard. Then **refactor**: name the constants `BASE_FEE` and `PER_KM`, with the tests protecting you. After a few rounds you have a function and a complete specification of it.

TDD works best for logic with clear rules: pricing, validation, parsing, state machines. It is harder for exploratory UI work, where you do not yet know what you want. Many professionals use TDD for the core rules and write tests just after the code for the rest. What matters is that the test exists and that you saw it fail at least once.

> **Tip:** When you fix a bug, use TDD even if you do not use it elsewhere. First write a test that reproduces the bug and watch it fail. Then fix the code and watch it pass. This proves your fix addresses the real cause, and the test becomes a permanent regression test.

### Behaviour-driven development

In 2006 **Dan North** described **behaviour-driven development** (BDD). He had noticed that people learning TDD struggled with the word "test". He suggested describing behaviour instead, in sentences that business people can read, using **Given / When / Then**. Tools such as **Cucumber** run scenarios written in a plain-language format called **Gherkin**, where each line is connected to a step function in code.

```text
Feature: Promo codes at checkout

  Scenario: Lunch deal applies during lunch hours
    Given a cart worth Rs 1,000 from "Karachi Biryani House"
    And the time in Pakistan is 12:30
    When the customer applies the code "LUNCH20"
    Then the discount is Rs 200
```

You do not need Cucumber to get most of the value. Writing `describe` and `it` names as Given/When/Then sentences gives you readable specifications in plain Vitest or pytest. Cucumber pays off when product owners or QA analysts really read and write the scenarios.

> **Difference:** **TDD vs BDD.** TDD is a developer's design loop: write a failing test, make it pass, refactor, at any level from a tiny function up. BDD is about agreeing on behaviour with the business: scenarios in shared language that describe what the system does from a user's point of view, usually at the acceptance level. BDD grew out of TDD and they work well together: BDD scenarios define the feature, and TDD builds the pieces underneath.

> **Looking ahead:** AI coding assistants already write first drafts of tests from a function or a bug report, and they will likely write most of the routine tests in your career. Expect the valuable human skill to shift from typing tests to judging them: does this test check a real rule, would it fail if the code were wrong, does it cover the boundaries? Learn the ideas in this chapter (good inputs, the right double, mutation testing in section 38.16) so you can review generated tests critically instead of trusting a green tick.

> **In one line:** TDD means writing a failing test before the code that makes it pass; BDD means describing that behaviour in Given/When/Then sentences the whole team understands.

## 38.7 Vitest and Jest for TypeScript

> **The problem it solved:** Early JavaScript testing used libraries such as QUnit, Jasmine and Mocha, which you had to combine with separate assertion and mocking libraries. In 2014 **Facebook** released **Jest**, which put the runner, assertions, mocks, a fake DOM and coverage in one package, and it became the default for React and later NestJS. Jest was built before native ES modules and before TypeScript was everywhere, so modern projects need extra transform steps (Babel, `ts-jest` or SWC) and ESM support has long been awkward. In late 2021 **Anthony Fu** and other members of the **Vite** team started **Vitest**: a runner that reuses Vite's fast transform pipeline, understands TypeScript and ES modules without set-up, and keeps a Jest-compatible API so most Jest tests run with small changes.

### Setting up Vitest

```bash
npm install -D vitest @vitest/coverage-v8
```

```json
{
  "scripts": {
    "test": "vitest",
    "test:run": "vitest run",
    "coverage": "vitest run --coverage"
  }
}
```

`vitest` starts **watch mode**: it reruns only the tests affected by the file you just saved. `vitest run` runs everything once and exits, which is what CI uses. Vitest finds files named `*.test.ts` or `*.spec.ts` by default.

A config file is optional, but most projects need one:

```typescript
// vitest.config.ts
import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    environment: 'node',           // 'jsdom' or 'happy-dom' for browser-like tests
    include: ['src/**/*.test.ts', 'test/**/*.test.ts'],
    restoreMocks: true,            // undo vi.spyOn and mock implementations after each test
    coverage: {
      provider: 'v8',              // uses V8's built-in coverage, no code rewriting
      include: ['src/**'],
      reporter: ['text', 'html'],  // table in the terminal, browsable report in coverage/
      thresholds: { lines: 80, branches: 75 },
    },
  },
});
```

Field by field:

- `environment`: where the tests run. `node` for backends. `jsdom` simulates a browser DOM in Node for component tests.
- `include`: which files are tests.
- `restoreMocks`: resets spies between tests, so one test's mock cannot leak into the next.
- `coverage.thresholds`: the run fails if coverage drops below these numbers (section 38.19 explains what they mean).

### Matchers

A **matcher** is the method after `expect(...)`. The ones you will use every day:

```typescript
// src/matchers.test.ts
import { it, expect } from 'vitest';

it('shows the common matchers', () => {
  expect(2 + 2).toBe(4);                              // same value (Object.is)
  expect({ id: 1, items: ['naan'] }).toEqual({ id: 1, items: ['naan'] }); // deep equality
  expect({ id: 1, total: 900, status: 'PLACED' }).toMatchObject({ status: 'PLACED' }); // subset
  expect(0.1 + 0.2).toBeCloseTo(0.3);                 // floats: never use toBe
  expect(['biryani', 'raita']).toContain('raita');
  expect('Order ORD-42 placed').toMatch(/ORD-\d+/);
  expect(null).toBeNull();
  expect(undefined).toBeUndefined();
  expect([1, 2, 3]).toHaveLength(3);
  expect({ id: 'x', createdAt: new Date() }).toEqual({
    id: expect.any(String),                           // any value of this type
    createdAt: expect.any(Date),
  });
  expect(() => JSON.parse('{oops')).toThrow(SyntaxError);
  expect(5).not.toBe(6);                              // .not flips any matcher
});
```

> **Difference:** **`toBe` vs `toEqual` vs `toStrictEqual`.** `toBe` checks identity with `Object.is`: right for numbers, strings and booleans, but two different objects with the same contents are not `toBe` each other. `toEqual` compares contents recursively and ignores properties whose value is `undefined`. `toStrictEqual` also compares contents but treats `{ a: undefined }` and `{}` as different and checks that class instances have the same class. Use `toBe` for primitives, `toEqual` for most objects and `toStrictEqual` when the exact shape of an API response matters.

### Testing async code

Make the test function `async` and `await` the code. For promises, use `await expect(promise).resolves.toEqual(value)` or `await expect(promise).rejects.toThrow('NOT_FOUND')`.

> **Common mistake:** Forgetting `await` before `expect(...).rejects` or before the code under test. The test function returns before the promise settles, so the runner sees no failure and reports green, while the real error appears later or not at all. Always `await` async assertions. ESLint's `@typescript-eslint/no-floating-promises` rule and the `valid-expect` rule from `@vitest/eslint-plugin` catch this automatically.

### Mock functions and spies

`vi.fn()` creates a function that records its calls. `vi.spyOn(object, 'method')` wraps an existing method so you can watch it or change what it returns.

```typescript
// src/spies.test.ts
import { it, expect, vi } from 'vitest';

it('records calls and returns scripted values', () => {
  const getPrice = vi.fn<(id: string) => number>()
    .mockReturnValueOnce(45000)     // first call
    .mockReturnValue(8000);         // every later call

  expect(getPrice('biryani')).toBe(45000);
  expect(getPrice('raita')).toBe(8000);
  expect(getPrice).toHaveBeenCalledTimes(2);
  expect(getPrice).toHaveBeenNthCalledWith(2, 'raita');
  expect(getPrice.mock.calls).toEqual([['biryani'], ['raita']]);
});

it('spies on Math.random to make code repeatable', () => {
  vi.spyOn(Math, 'random').mockReturnValue(0.42);
  expect(Math.random()).toBe(0.42);
  // restoreMocks: true in the config puts the real Math.random back after this test
});
```

### Mocking a whole module

Sometimes the dependency is imported, not passed in. `vi.mock(path, factory)` replaces a module for every file that imports it in this test file.

```typescript
// src/notify-rider.ts
import { sendSms } from './sms'; // posts to an SMS provider, returns { ok: boolean }

export async function notifyRider(phone: string, orderId: string): Promise<void> {
  const { ok } = await sendSms(phone, `New pickup: order ${orderId}`);
  if (!ok) throw new Error('SMS_FAILED');
}
```

```typescript
// src/notify-rider.test.ts
import { it, expect, vi } from 'vitest';
import { notifyRider } from './notify-rider';
import { sendSms } from './sms';

// vi.mock is hoisted: Vitest moves it above the imports, so notify-rider.ts
// receives the mocked module even though the import appears first.
vi.mock('./sms', () => ({ sendSms: vi.fn() }));

it('sends the pickup message', async () => {
  vi.mocked(sendSms).mockResolvedValue({ ok: true }); // vi.mocked adds mock types

  await notifyRider('+923001112233', 'ORD-7');

  expect(sendSms).toHaveBeenCalledWith('+923001112233', 'New pickup: order ORD-7');
});
```

Module mocking is powerful but hides dependencies. Prefer passing dependencies in (as `Checkout` did in section 38.5, and as NestJS dependency injection does), and keep `vi.mock` for code you cannot easily change.

### Fake timers

Code that waits (timeouts, retries, debounced search, "auto-cancel if the restaurant does not accept in 10 minutes") would make tests slow and flaky if they waited for real. **Fake timers** replace `setTimeout`, `setInterval` and `Date` with versions you move forward by hand.

```typescript
// src/auto-cancel.ts
export function scheduleAutoCancel(
  orderId: string,
  cancel: (id: string) => void,
  ms = 10 * 60_000,
): () => void {
  const timer = setTimeout(() => cancel(orderId), ms);
  return () => clearTimeout(timer); // call this when the restaurant accepts
}
```

```typescript
// src/auto-cancel.test.ts
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { scheduleAutoCancel } from './auto-cancel';

describe('scheduleAutoCancel', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it('cancels after 10 minutes without acceptance', () => {
    const cancel = vi.fn();
    scheduleAutoCancel('ORD-1', cancel);

    vi.advanceTimersByTime(9 * 60_000 + 59_999);   // one millisecond early
    expect(cancel).not.toHaveBeenCalled();

    vi.advanceTimersByTime(1);
    expect(cancel).toHaveBeenCalledWith('ORD-1');
  });

  it('does not cancel once the restaurant accepts', () => {
    const cancel = vi.fn();
    const accept = scheduleAutoCancel('ORD-2', cancel);

    accept();
    vi.advanceTimersByTime(60 * 60_000);
    expect(cancel).not.toHaveBeenCalled();
  });
});
```

### Snapshots

A **snapshot test** saves the output of the code the first time it runs and fails later if the output changes. `expect(receipt).toMatchInlineSnapshot()` writes the snapshot into the test file itself, so it is visible in code review, and `vitest -u` updates snapshots after an intended change.

> **Common mistake:** Snapshotting large objects or whole rendered pages, then pressing `u` whenever a snapshot fails. Big snapshots change for harmless reasons, nobody reads the diff, and the test stops protecting anything. Keep snapshots small and stable (a formatted receipt, an error message, a generated SQL string), and use explicit assertions for the values that matter.

### Jest: the same ideas, different names

Most NestJS projects (Chapter 24) and many older React projects use Jest. The API is almost identical: replace `vi` with `jest`.

| Task | Vitest | Jest |
|---|---|---|
| Mock function | `vi.fn()` | `jest.fn()` |
| Spy on a method | `vi.spyOn(obj, 'm')` | `jest.spyOn(obj, 'm')` |
| Mock a module | `vi.mock('./sms', factory)` | `jest.mock('./sms', factory)` |
| Typed mock | `vi.mocked(fn)` | `jest.mocked(fn)` |
| Fake timers | `vi.useFakeTimers()` | `jest.useFakeTimers()` |
| Move time | `vi.advanceTimersByTime(ms)` | `jest.advanceTimersByTime(ms)` |
| Globals | Import from `vitest` (or `globals: true`) | `describe`, `it`, `expect` are global |
| TypeScript | Built in | `ts-jest`, Babel or `@swc/jest` |
| Watch mode | `vitest` | `jest --watch` |
| Coverage | `vitest run --coverage` | `jest --coverage` |

Setting up Jest with TypeScript:

```bash
npm install -D jest ts-jest @types/jest
npx ts-jest config:init     # writes jest.config.js with the ts-jest preset
npx jest --coverage
```

> **Difference:** **Vitest vs Jest.** Both have the same `describe`/`it`/`expect` style and nearly the same mocking API. Vitest reuses Vite's transform, so TypeScript, ES modules and JSX work with no extra set-up, start-up and watch mode are fast, and it is the natural choice for Vite, Next.js component tests and new Node projects. Jest is older, has the largest ecosystem and is the default in NestJS's generated projects and in React Native. Use Vitest for new projects. Keep Jest where it is already set up, unless its TypeScript or ESM configuration is costing you time.

> **In one line:** Vitest and Jest give you the same toolbox (matchers, async assertions, spies, module mocks, fake timers, snapshots and coverage), and Vitest gets there with less configuration in modern TypeScript projects.

## 38.8 React Testing Library

> **The problem it solved:** Early React testing used **Enzyme**, released by Airbnb in 2015, which let tests reach inside components: read their state, call their methods, find children by component name. Tests broke whenever a component was refactored, even when the screen looked the same, and Enzyme struggled to keep up with hooks and new React versions. In 2018 **Kent C. Dodds** released **React Testing Library** (RTL) with one guiding principle: "The more your tests resemble the way your software is used, the more confidence they can give you." RTL gives you no access to state or internals. You find elements the way a user or a screen reader does, by role, label and text.

### Set-up with Vitest

```bash
npm install -D vitest jsdom @vitejs/plugin-react \
  @testing-library/react @testing-library/dom @testing-library/user-event \
  @testing-library/jest-dom msw
```

```typescript
// vitest.config.ts (React project)
import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],                 // JSX and React fast refresh support
  test: {
    environment: 'jsdom',             // a simulated browser DOM inside Node
    setupFiles: ['./vitest.setup.ts'],
  },
});
```

```typescript
// vitest.setup.ts
import '@testing-library/jest-dom/vitest'; // adds toBeInTheDocument, toBeDisabled, ...
import { afterEach } from 'vitest';
import { cleanup } from '@testing-library/react';

afterEach(() => cleanup()); // unmount rendered components between tests
```

### A first component test

```tsx
// src/components/QuantityStepper.tsx
import { useState } from 'react';

type Props = { initial?: number; max?: number; onChange?: (qty: number) => void };

export function QuantityStepper({ initial = 1, max = 10, onChange }: Props) {
  const [qty, setQty] = useState(initial);

  function update(next: number) {
    setQty(next);
    onChange?.(next);
  }

  return (
    <div>
      <button aria-label="Decrease quantity" disabled={qty <= 1} onClick={() => update(qty - 1)}>
        −
      </button>
      <output aria-label="Quantity">{qty}</output>
      <button aria-label="Increase quantity" disabled={qty >= max} onClick={() => update(qty + 1)}>
        +
      </button>
    </div>
  );
}
```

```tsx
// src/components/QuantityStepper.test.tsx
import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { QuantityStepper } from './QuantityStepper';

describe('QuantityStepper', () => {
  it('increases the quantity and reports it', async () => {
    const user = userEvent.setup();          // simulates real typing and clicking
    const onChange = vi.fn();
    render(<QuantityStepper onChange={onChange} />);

    await user.click(screen.getByRole('button', { name: 'Increase quantity' }));

    expect(screen.getByLabelText('Quantity')).toHaveTextContent('2');
    expect(onChange).toHaveBeenCalledWith(2);
  });

  it('cannot go below one', () => {
    render(<QuantityStepper initial={1} />);
    expect(screen.getByRole('button', { name: 'Decrease quantity' })).toBeDisabled();
  });
});
```

### Choosing queries

RTL has three query families. `getBy...` returns the element or throws at once. `queryBy...` returns `null` when nothing matches, which is what you use to assert that something is **not** there. `findBy...` returns a promise and retries until the element appears, which is what you use for anything that shows up after a fetch.

Prefer queries in this order, because it is the order in which they match how real users find things:

1. `getByRole('button', { name: 'Place order' })`: roles and accessible names. Works for screen-reader users too.
2. `getByLabelText('Phone number')`: form fields by their label.
3. `getByPlaceholderText`, `getByText`, `getByDisplayValue`: visible text.
4. `getByAltText`, `getByTitle`.
5. `getByTestId('cart-badge')`: a last resort, for elements with no accessible name.

> **Tip:** If you cannot find an element by role and name, the component probably has an accessibility problem: a button made from a `div`, an input with no label, an icon with no `aria-label`. Fix the component, and the test and your blind users both benefit. Run `screen.logTestingPlaygroundURL()` inside a test to get a link that suggests the best query for each element.

> **Difference:** **`fireEvent` vs `userEvent`.** `fireEvent.click(button)` dispatches one DOM event and nothing else. `userEvent` from `@testing-library/user-event` simulates what a real user's action causes: a click also fires pointer and focus events, typing fires a key event per character, and disabled elements cannot be clicked. Use `userEvent` by default, and remember that its methods return promises that you must `await`.

### Components that fetch data: Mock Service Worker

A menu component fetches data from your API. You could mock `fetch`, but then your test depends on how the component calls it. **Mock Service Worker** (MSW) intercepts real network requests at the network layer and answers them with handlers you write. The component code runs exactly as in production.

```tsx
// src/components/Menu.tsx
import { useEffect, useState } from 'react';

type Item = { id: string; name: string; price: number };
export const API = 'https://api.food.test';

export function Menu({ restaurantId }: { restaurantId: string }) {
  const [items, setItems] = useState<Item[] | null>(null);
  const [error, setError] = useState(false);

  useEffect(() => {
    fetch(`${API}/restaurants/${restaurantId}/menu`)
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(String(r.status)))))
      .then(setItems)
      .catch(() => setError(true));
  }, [restaurantId]);

  if (error) return <p role="alert">Could not load the menu. Please try again.</p>;
  if (!items) return <p>Loading menu…</p>;
  return (
    <ul aria-label="Menu">
      {items.map((i) => (
        <li key={i.id}>{i.name} (Rs {i.price / 100})</li>
      ))}
    </ul>
  );
}
```

```tsx
// src/components/Menu.test.tsx
import { describe, it, expect, beforeAll, afterAll, afterEach } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { setupServer } from 'msw/node';
import { Menu, API } from './Menu';

const server = setupServer(
  http.get(`${API}/restaurants/:id/menu`, () =>
    HttpResponse.json([
      { id: 'b1', name: 'Chicken biryani', price: 45000 },
      { id: 'r1', name: 'Raita', price: 8000 },
    ]),
  ),
);

beforeAll(() => server.listen({ onUnhandledRequest: 'error' })); // fail on unknown calls
afterEach(() => server.resetHandlers());                        // undo per-test overrides
afterAll(() => server.close());

describe('Menu', () => {
  it('shows the items after loading', async () => {
    render(<Menu restaurantId="kbh" />);

    expect(screen.getByText('Loading menu…')).toBeInTheDocument();
    const list = await screen.findByRole('list', { name: 'Menu' }); // waits for the fetch
    expect(within(list).getAllByRole('listitem')).toHaveLength(2);
    expect(within(list).getByText('Chicken biryani (Rs 450)')).toBeInTheDocument();
  });

  it('shows an error when the API fails', async () => {
    server.use(http.get(`${API}/restaurants/:id/menu`, () => new HttpResponse(null, { status: 500 })));
    render(<Menu restaurantId="kbh" />);

    expect(await screen.findByRole('alert')).toHaveTextContent('Could not load the menu');
  });
});
```

The same MSW handlers can run in the browser during development and in Storybook, so one set of fake API answers serves several purposes.

> **Note:** RTL renders client components. Async React Server Components in the Next.js App Router (Chapter 17) cannot be rendered by RTL yet. Test the data functions they call with plain unit tests, test the interactive client components with RTL, and cover the full server-rendered page with a Playwright test.

> **Looking ahead:** jsdom imitates a browser but is not one: it has no layout, no real CSS and only partial support for some browser APIs. Vitest now has a **browser mode** that runs component tests in a real Chromium, Firefox or WebKit through Playwright, and Storybook can run its stories as tests in the same way. Expect more component suites to move from jsdom to real browsers over the next few years, as these tools become faster. Write tests through RTL's user-centred queries now, and they will move across with few changes.

> **In one line:** React Testing Library tests components the way users use them, by role, label and text, and MSW gives those components a fake network so data loading is tested for real.

## 38.9 End-to-end tests with Playwright

> **The problem it solved:** In 2004 **Jason Huggins**, an engineer at ThoughtWorks, wrote a JavaScript tool to drive a browser and test an internal time-and-expenses app. It became **Selenium**, and with **Simon Stewart**'s WebDriver, merged into Selenium 2, it was the standard for browser automation for over a decade. WebDriver later became a W3C standard. Selenium tests were famously slow and flaky: scripts clicked buttons before they existed, so teams filled them with `sleep(5)`. In 2017 Google released **Puppeteer** to control Chrome directly through its DevTools protocol. In January 2020 **Microsoft** released **Playwright**, built by a team that included engineers who had worked on Puppeteer. It drives Chromium, Firefox and WebKit (Safari's engine) with one API, and it **waits automatically** for elements to be ready, which removed the main cause of flaky browser tests.

### Installing

```bash
npm init playwright@latest        # asks a few questions, writes config and an example test
npx playwright install --with-deps  # downloads browsers and the system libraries they need
npx playwright test               # run every test, headless, in parallel
npx playwright test --ui          # interactive runner: watch, pick tests, time-travel
npx playwright codegen localhost:3000   # click around and Playwright writes the code
npx playwright show-report        # open the HTML report of the last run
```

### The config, field by field

```typescript
// playwright.config.ts
import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: './e2e',
  fullyParallel: true,                    // tests in one file may run in parallel too
  forbidOnly: !!process.env.CI,           // fail CI if someone left test.only in the code
  retries: process.env.CI ? 2 : 0,        // retry in CI only, and record a trace on retry
  reporter: process.env.CI ? [['html'], ['github']] : 'list',
  use: {
    baseURL: 'http://localhost:3000',     // so tests can call page.goto('/menu')
    trace: 'on-first-retry',              // full recording when a test needs a retry
    screenshot: 'only-on-failure',
  },
  projects: [
    { name: 'setup', testMatch: /.*\.setup\.ts/ },                 // logs in once
    {
      name: 'desktop-chrome',
      use: { ...devices['Desktop Chrome'], storageState: 'playwright/.auth/customer.json' },
      dependencies: ['setup'],
    },
  ],
  webServer: {
    command: 'npm run build && npm run start',   // start the Next.js app for the tests
    url: 'http://localhost:3000',
    reuseExistingServer: !process.env.CI,        // reuse your dev server locally
    timeout: 120_000,
  },
});
```

A **project** is one configuration to run the tests under: a browser, a device size, a logged-in state. The `setup` project runs first and saves the logged-in cookies, so other tests do not have to log in through the UI each time.

```typescript
// e2e/auth.setup.ts
import { test as setup, expect } from '@playwright/test';

setup('log in as a test customer', async ({ page }) => {
  await page.goto('/login');
  await page.getByLabel('Phone number').fill('+923000000001');
  await page.getByLabel('Password').fill(process.env.E2E_PASSWORD ?? 'test-password');
  await page.getByRole('button', { name: 'Log in' }).click();
  await expect(page.getByRole('heading', { name: 'Restaurants near you' })).toBeVisible();
  await page.context().storageState({ path: 'playwright/.auth/customer.json' });
});
```

Add `playwright/.auth/` to `.gitignore`, because the file holds real session cookies.

### Locators and auto-waiting

A **locator** describes how to find an element. It does not search immediately. Every time you act on it, Playwright finds the element again and waits until it is attached, visible, stable (not animating), enabled and able to receive the click. **Web-first assertions** such as `toBeVisible()` and `toHaveText()` also retry until they pass or time out (five seconds by default).

```typescript
// e2e/checkout.spec.ts
import { test, expect } from '@playwright/test';

test('customer orders biryani and sees it being tracked', async ({ page }) => {
  await page.goto('/restaurants/karachi-biryani-house');

  // Locators by role and label, the same idea as React Testing Library.
  const biryani = page.getByRole('listitem').filter({ hasText: 'Chicken biryani' });
  await biryani.getByRole('button', { name: 'Add to cart' }).click();
  await biryani.getByRole('button', { name: 'Increase quantity' }).click();

  await expect(page.getByTestId('cart-count')).toHaveText('2');

  await page.getByRole('link', { name: 'Checkout' }).click();
  await expect(page).toHaveURL(/\/checkout$/);
  await page.getByLabel('Delivery address').fill('House 12, Street 4, DHA Phase 6, Karachi');
  await page.getByRole('radio', { name: 'Cash on delivery' }).check();
  await page.getByRole('button', { name: 'Place order' }).click();

  // No sleeps: this waits until the status appears, up to the timeout.
  await expect(page.getByRole('status')).toHaveText(/Order placed/);
  await expect(page.getByRole('heading', { name: /Order ORD-\d+/ })).toBeVisible();
});
```

> **Common mistake:** Using `page.waitForTimeout(3000)` or a non-retrying check such as `expect(await locator.isVisible()).toBe(true)`. A fixed wait is too long on a fast machine and too short on a slow CI runner, so the test is both slow and flaky. `isVisible()` checks once and does not wait. Use web-first assertions (`await expect(locator).toBeVisible()`) and let auto-waiting do its job.

### Controlling the network

`page.route` intercepts requests from the page. Use it to test states that are hard to produce with a real backend, such as a declined payment, a slow API or a server error.

```typescript
// e2e/payment-declined.spec.ts
import { test, expect } from '@playwright/test';

test('shows a friendly message when the card is declined', async ({ page }) => {
  await page.route('**/api/payments', (route) =>
    route.fulfill({ status: 402, json: { error: 'CARD_DECLINED' } }),
  );

  await page.goto('/checkout');
  await page.getByRole('radio', { name: 'Card' }).check();
  await page.getByRole('button', { name: 'Place order' }).click();

  await expect(page.getByRole('alert')).toHaveText('Your card was declined. Try another card.');
});
```

### Fixtures and page objects

A **fixture** is a value that Playwright prepares for a test and cleans up afterwards. `page`, `context` and `request` are built-in fixtures. You can add your own with `test.extend`. A common use is a **page object**: a class that wraps the locators of one page, so tests read like a story and a changed button label is fixed in one place.

```typescript
// e2e/fixtures.ts
import { test as base, expect, type Page } from '@playwright/test';

export class RestaurantPage {
  constructor(private readonly page: Page) {}

  async open(slug: string) {
    await this.page.goto(`/restaurants/${slug}`);
  }

  async add(itemName: string, quantity = 1) {
    const item = this.page.getByRole('listitem').filter({ hasText: itemName });
    await item.getByRole('button', { name: 'Add to cart' }).click();
    for (let i = 1; i < quantity; i++) {
      await item.getByRole('button', { name: 'Increase quantity' }).click();
    }
  }

  cartCount() {
    return this.page.getByTestId('cart-count');
  }
}

export const test = base.extend<{ restaurant: RestaurantPage }>({
  restaurant: async ({ page, request }, use) => {
    // Seed test data through a test-only API before the test, reset it after.
    await request.post('/api/test/seed', { data: { scenario: 'karachi-biryani-house' } });
    await use(new RestaurantPage(page));
    await request.post('/api/test/reset');
  },
});

export { expect };
```

```typescript
// e2e/cart.spec.ts
import { test, expect } from './fixtures';

test('adding three biryanis shows 3 in the cart', async ({ restaurant }) => {
  await restaurant.open('karachi-biryani-house');
  await restaurant.add('Chicken biryani', 3);
  await expect(restaurant.cartCount()).toHaveText('3');
});
```

> **Warning:** Routes such as `/api/test/seed` and `/api/test/reset` must exist only in test environments. Register them only when an environment variable such as `ENABLE_TEST_ROUTES=true` is set, and make sure production can never set it. A reset endpoint left open in production deletes real data.

### Traces: debugging a failure you did not see

When a test fails in CI, you were not watching. With `trace: 'on-first-retry'`, Playwright records a **trace**: every action, a DOM snapshot before and after each step, network requests, console logs and screenshots. Download the trace from the CI artifacts and open it:

```bash
npx playwright show-trace test-results/checkout-desktop-chrome-retry1/trace.zip
```

The trace viewer lets you step through the test, click any moment and inspect the page exactly as it was. Most "it fails only in CI" problems are solved in minutes with a trace.

### Visual comparisons

`toHaveScreenshot` takes a screenshot and compares it pixel by pixel with a saved **baseline** image. The first run saves the baseline. Later runs fail if too many pixels differ.

```typescript
// e2e/visual.spec.ts
import { test, expect } from '@playwright/test';

test('order summary looks right', async ({ page }) => {
  await page.goto('/orders/demo');
  await expect(page).toHaveScreenshot('order-summary.png', {
    mask: [page.getByTestId('eta'), page.getByTestId('rider-map')], // parts that change
    maxDiffPixelRatio: 0.01,                                         // allow tiny differences
  });
});
```

Update baselines after an intended design change with `npx playwright test --update-snapshots`. Fonts and anti-aliasing differ between operating systems, so baselines made on your Mac will not match a Linux CI runner. Generate and compare them in the same environment, for example the official `mcr.microsoft.com/playwright` Docker image.

> **Real-world example:** An online store like **Daraz** could keep a small set of Playwright journeys that protect revenue: search for a product, open it, add it to the cart, apply a voucher and reach the payment page, on both a desktop browser and a mobile device size. These run on every pull request against a preview deployment with seeded products. A few visual tests watch the product page and the cart, because a broken layout that hides the "Buy now" button would not fail any unit test but would cost sales within minutes.

### Cypress compared

**Cypress**, released in 2017, made browser testing pleasant for front-end developers before Playwright existed. It runs the test code inside the browser next to your app, with a live, time-travelling runner, and uses a chained style such as `cy.contains('button', 'Add to cart').click()`.

> **Difference:** **Playwright vs Cypress.** Both auto-wait and give a good debugging experience. Playwright runs outside the browser and controls it through a protocol, so one test can use several tabs, several users or several origins, it supports Chromium, Firefox and WebKit, and it runs tests in parallel for free. Its tests are ordinary `async`/`await` TypeScript. Cypress runs inside the browser, uses its own chained command style (`cy.get().should()`) that is not real promises, has historically been limited with multiple tabs and origins, and does not run WebKit as fully. Its parallel runs are usually paired with its paid cloud service. For new projects, Playwright is the common default today. Cypress is still a fine choice where a team already knows it.

> **Looking ahead:** Microsoft has released a **Playwright MCP server**, which lets AI agents drive a real browser through the Model Context Protocol (Volume 2, Chapter 8), and Playwright has started adding AI-assisted features for planning, generating and repairing tests. Expect "describe a user journey in English, get a draft Playwright test" to become a normal workflow, along with agents that suggest fixes when a locator breaks. The tests that result will only be as good as their assertions, so the skills in this section, role-based locators, web-first assertions and stable test data, stay the core of the job.

> **In one line:** Playwright drives real browsers, waits for elements automatically and records traces, so a few end-to-end journeys can prove the whole product works without the flakiness of older tools.

## 38.10 API testing: supertest, collections and contract tests

### supertest

**supertest** sends HTTP requests to a Node.js server object directly, without starting it on a real port. You used it for NestJS in section 24.21. It works with any Express, Fastify (through `app.server`) or NestJS app.

```typescript
// src/app.ts
import express from 'express';

export function createApp() {
  const app = express();
  app.use(express.json());
  app.get('/health', (_req, res) => {
    res.json({ status: 'ok' });
  });
  app.post('/promo/validate', (req, res) => {
    const code = String(req.body?.code ?? '').toUpperCase();
    if (code !== 'WELCOME50') {
      res.status(422).json({ error: 'UNKNOWN_PROMO' });
      return;
    }
    res.json({ code, percent: 50 });
  });
  return app;
}
```

```typescript
// src/app.test.ts
import { describe, it, expect } from 'vitest';
import request from 'supertest';
import { createApp } from './app';

describe('promo API', () => {
  const app = createApp();

  it('accepts a known code in any case', async () => {
    const res = await request(app).post('/promo/validate').send({ code: 'welcome50' }).expect(200);
    expect(res.body).toEqual({ code: 'WELCOME50', percent: 50 });
  });

  it('rejects an unknown code with 422', async () => {
    await request(app)
      .post('/promo/validate')
      .send({ code: 'FREEFOOD' })
      .expect('Content-Type', /json/)
      .expect(422, { error: 'UNKNOWN_PROMO' });
  });
});
```

Exporting a `createApp()` function, instead of calling `app.listen()` in the same file, is what makes the app testable. A separate `server.ts` imports it and listens on a port. You will see this pattern again in the final project.

### Postman and Bruno collections

**Postman** is a desktop app for sending HTTP requests by hand. Requests can be saved into a **collection** with test scripts, and the **Newman** command-line tool runs a collection in CI. **Bruno** is an open-source alternative that stores each request as a plain-text `.bru` file inside your repository, so API collections are reviewed and versioned with the code, with no cloud account.

A `.bru` request file holds the method, URL, headers, body and assertions such as `res.status: eq 201`, in a simple text format you can read in a pull request.

```bash
npm install -g @usebruno/cli
cd api-collection && bru run --env local          # Bruno in CI
npx newman run orders.postman_collection.json -e local.postman_environment.json  # Postman
```

Collections are good for exploring an API, for sharing working examples with mobile developers, and as a smoke test against a deployed environment. For detailed tests that need database set-up and many edge cases, code-based tests with supertest or httpx are easier to maintain.

### Contract testing with Pact

The NOX Flutter app, a rider app and a web dashboard all call the same API. If the API team renames `restaurant.lat` to `restaurant.latitude`, the API's own tests still pass, and the rider app breaks in production. End-to-end tests across every app would catch it, but they are slow and need all the systems running together.

> **The problem it solved:** As companies split systems into many services in the early 2010s, integration testing everything together became slow and fragile. **Pact** was created around 2013 at the Australian property site realestate.com.au to test the agreement between services instead. It popularised **consumer-driven contract testing**: each consumer (an app that calls an API) writes down exactly what it needs from the provider (the API), and the provider proves in its own pipeline that it still meets every consumer's needs.

The flow has two halves:

```text
 CONSUMER (rider app) pipeline          PROVIDER (order API) pipeline
 ─────────────────────────────          ─────────────────────────────
 1. Test talks to a Pact mock server    3. Pact replays every recorded
    that answers as the API should         request against the real API
 2. Pact records the interactions       4. Each response must match the
    in a contract file (JSON)              shape the consumer recorded
            │                                         ▲
            └──── contract shared via a Pact Broker ──┘
```

The consumer side, with Vitest:

```typescript
// rider-app/src/order-client.ts
export interface PickupOrder {
  id: string;
  status: string;
  restaurant: { name: string; lat: number; lng: number };
  items: { name: string; quantity: number }[];
}

export async function fetchOrder(baseUrl: string, id: string): Promise<PickupOrder> {
  const res = await fetch(`${baseUrl}/orders/${id}`, { headers: { Accept: 'application/json' } });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return (await res.json()) as PickupOrder;
}
```

```typescript
// rider-app/src/order-client.pact.test.ts
import { describe, it, expect } from 'vitest';
import { PactV3, MatchersV3 } from '@pact-foundation/pact';
import { fetchOrder } from './order-client';

const { like, eachLike, decimal } = MatchersV3;

const provider = new PactV3({ consumer: 'rider-app', provider: 'order-api', dir: './pacts' });

describe('order API contract', () => {
  it('returns an order that is ready for pickup', async () => {
    provider
      .given('order ORD-42 is being prepared')
      .uponReceiving('a request for order ORD-42')
      .withRequest({ method: 'GET', path: '/orders/ORD-42', headers: { Accept: 'application/json' } })
      .willRespondWith({
        status: 200,
        headers: { 'Content-Type': 'application/json' },
        body: {
          id: 'ORD-42',
          status: like('PREPARING'),                       // any string
          restaurant: { name: like('Karachi Biryani House'), lat: decimal(24.86), lng: decimal(67.01) },
          items: eachLike({ name: like('Chicken biryani'), quantity: like(2) }), // 1 or more
        },
      });

    await provider.executeTest(async (mockServer) => {
      const order = await fetchOrder(mockServer.url, 'ORD-42');
      expect(order.restaurant.lat).toBeTypeOf('number');
      expect(order.items[0].quantity).toBe(2);
    });
    // On success Pact writes ./pacts/rider-app-order-api.json
  });
});
```

The provider side runs in the API repository against the real app:

```typescript
// order-api/test/pact.verify.test.ts
import path from 'node:path';
import { it } from 'vitest';
import { Verifier } from '@pact-foundation/pact';

it('meets the rider app contract', async () => {
  await new Verifier({
    provider: 'order-api',
    providerBaseUrl: process.env.API_URL ?? 'http://localhost:3000',
    pactUrls: [path.resolve('pacts/rider-app-order-api.json')], // or a Pact Broker URL
    stateHandlers: {
      // Put the provider into the state the consumer described.
      'order ORD-42 is being prepared': async () => {
        await fetch(`${process.env.API_URL ?? 'http://localhost:3000'}/test/seed/ord-42`, {
          method: 'POST',
        });
      },
    },
  }).verifyProvider();
}, 60_000);
```

Matchers such as `like` and `eachLike` say "a value of this type", not "this exact value", so the contract checks shape and keeps working when the data changes. In a real team, contracts are published to a **Pact Broker** (self-hosted or the hosted PactFlow), and a command called `can-i-deploy` asks the broker whether a given version of a service is compatible with the versions of its consumers already in production.

> **Difference:** **Contract test vs end-to-end test.** An end-to-end test runs the real consumer against the real provider, with real data, and proves a full journey works, but it needs every system deployed together and is slow to run and debug. A contract test checks each side separately against a shared recorded agreement: the consumer against a mock, the provider by replaying the requests. It runs in seconds in each team's own pipeline and points at exactly which field broke. Contract tests replace most cross-service end-to-end tests. Keep a few end-to-end tests for the journeys that matter most.

> **Real-world example:** A ride-hailing app like **Careem** has a rider app, a captain (driver) app and many backend services. A consumer contract from the captain app could say: "`GET /trips/:id` returns `pickup.lat`, `pickup.lng` and `fare.amount` as numbers". If a backend developer changes `fare.amount` into a formatted string such as "Rs 450", the provider's verification fails in their own pull request, long before thousands of captain apps receive a string where they expected a number.

> **Looking ahead:** More teams now describe their APIs with OpenAPI first and generate clients and validators from it, and Pact supports **bi-directional** contracts that compare a consumer's recorded needs with the provider's OpenAPI document instead of replaying requests. Expect API tests to lean more on schemas: tools that read your OpenAPI file and generate hundreds of edge-case requests automatically, and CI checks that refuse breaking schema changes. Learn to keep an accurate OpenAPI document (FastAPI and NestJS can generate one, Chapters 23 and 26), because it is becoming a test input as well as documentation.

> **In one line:** supertest tests one API from the inside, collections share and smoke-test it from the outside, and contract tests make sure the API and its clients keep agreeing without deploying them together.

## 38.11 Python testing with pytest

> **The problem it solved:** Python's built-in `unittest` module, added in 2001, copied JUnit: tests are methods on classes, and you check results with methods such as `self.assertEqual`. It works, but it is wordy. In the mid-2000s **Holger Krekel** started **py.test**, now **pytest**, where a test is a plain function and a check is a plain `assert`. pytest rewrites `assert` statements so a failure shows the values on both sides. Its **fixtures** replaced set-up methods with small, reusable functions that tests ask for by name, and a large plugin ecosystem grew around it.

### Basics, `raises` and `approx`

```bash
pip install pytest pytest-cov httpx fastapi
```

```python
# app/pricing.py
import math

def delivery_fee(km: float, subtotal: int) -> int:
    """Fee in paisa. Free from Rs 2,000. Rs 99 for 3 km, then Rs 20 per started km."""
    if km < 0 or km > 15:
        raise ValueError("outside delivery area")
    if subtotal >= 200_000:
        return 0
    extra_km = max(0, math.ceil(km - 3))   # a started km counts as a whole km
    return 9_900 + extra_km * 2_000
```

```python
# tests/test_pricing.py
import pytest
from app.pricing import delivery_fee

@pytest.mark.parametrize(
    ("km", "subtotal", "expected"),
    [
        (0, 50_000, 9_900),
        (3, 50_000, 9_900),        # boundary: still the base fee
        (3.2, 50_000, 11_900),     # a started km counts
        (15, 50_000, 33_900),      # furthest allowed
        (5, 199_999, 13_900),      # one paisa below free delivery
        (5, 200_000, 0),           # free delivery threshold
    ],
)
def test_delivery_fee(km, subtotal, expected):
    assert delivery_fee(km, subtotal) == expected

@pytest.mark.parametrize("km", [-1, 15.01])
def test_rejects_distances_outside_the_area(km):
    with pytest.raises(ValueError, match="outside delivery area"):
        delivery_fee(km, 50_000)

def test_float_maths_needs_approx():
    assert 0.1 + 0.2 == pytest.approx(0.3)
```

`parametrize` turns one test function into one test per row, each reported separately: `test_delivery_fee[3.2-50000-11900]`.

### Fixtures and `conftest.py`

A **fixture** is a function marked `@pytest.fixture`. A test that names it as a parameter receives its value. Code after `yield` runs after the test, as clean-up. Fixtures in a file called `conftest.py` are available to every test in that folder without importing.

```python
# tests/conftest.py
import pytest

class FakeOrderRepo:
    def __init__(self):
        self.orders: dict[str, dict] = {}

    def get(self, order_id: str) -> dict | None:
        return self.orders.get(order_id)

    def add(self, order: dict) -> None:
        self.orders[order["id"]] = order

@pytest.fixture
def repo():
    r = FakeOrderRepo()
    r.add({"id": "ORD-1", "customer_id": "c1", "status": "PLACED", "total": 99_900})
    yield r                      # the test runs here
    r.orders.clear()             # clean-up after the test
```

Fixtures have a **scope**: `function` (the default, a fresh value per test), `module`, `package` or `session` (one value for the whole run, for expensive things such as a database container).

### `monkeypatch` and `tmp_path`

`monkeypatch` changes attributes, environment variables or dictionary items for one test and undoes the change afterwards. The built-in `tmp_path` fixture gives each test its own empty temporary folder for file tests.

```python
# tests/test_config.py
import os
import app.pricing

def read_minimum_order() -> int:
    return int(os.environ.get("MIN_ORDER_PAISA", "30000"))

def test_minimum_order_from_env(monkeypatch):
    monkeypatch.setenv("MIN_ORDER_PAISA", "50000")
    assert read_minimum_order() == 50_000

def test_patch_a_function(monkeypatch):
    monkeypatch.setattr(app.pricing, "delivery_fee", lambda km, subtotal: 0)
    assert app.pricing.delivery_fee(10, 1) == 0     # restored after the test
```

### Testing FastAPI with httpx

FastAPI's `TestClient` (section 26.24) is synchronous. For async apps, use **httpx**'s `AsyncClient` with an `ASGITransport`, which calls the app in memory with no server. FastAPI's `dependency_overrides` swaps a dependency for a fake.

```python
# app/main.py
from fastapi import Depends, FastAPI, HTTPException

app = FastAPI()

def get_repo():
    raise RuntimeError("configure a real repository in production")

@app.get("/orders/{order_id}")
async def get_order(order_id: str, repo=Depends(get_repo)):
    order = repo.get(order_id)
    if order is None:
        raise HTTPException(status_code=404, detail="ORDER_NOT_FOUND")
    return order
```

```python
# tests/test_orders_api.py
import pytest
from httpx import ASGITransport, AsyncClient
from app.main import app, get_repo

@pytest.fixture
def anyio_backend():
    return "asyncio"             # run async tests on asyncio only

@pytest.fixture
async def client(repo):          # repo comes from conftest.py
    app.dependency_overrides[get_repo] = lambda: repo
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as c:
        yield c
    app.dependency_overrides.clear()

@pytest.mark.anyio
async def test_returns_an_existing_order(client):
    res = await client.get("/orders/ORD-1")
    assert res.status_code == 200
    assert res.json()["total"] == 99_900

@pytest.mark.anyio
async def test_unknown_order_is_404(client):
    res = await client.get("/orders/NOPE")
    assert res.status_code == 404
    assert res.json() == {"detail": "ORDER_NOT_FOUND"}
```

The `anyio` pytest plugin ships with AnyIO, which FastAPI already installs, so `@pytest.mark.anyio` works without `pytest-asyncio`.

### Running and coverage

```bash
pytest                                # run everything
pytest -q -x                          # quiet, stop at the first failure
pytest -k "fee and not area"          # only tests whose names match
pytest tests/test_pricing.py::test_delivery_fee   # one test
pytest --cov=app --cov-report=term-missing --cov-fail-under=80
```

`--cov-report=term-missing` lists the line numbers that no test ran, which is the most useful coverage output there is.

> **Difference:** **`monkeypatch` vs `unittest.mock.patch`.** `monkeypatch` is a pytest fixture that sets an attribute, an environment variable or a dict item to any value you choose and restores it after the test. `unittest.mock.patch` replaces an object with a `MagicMock` that records calls and lets you assert on them (`assert_called_once_with`). Use `monkeypatch` for configuration and simple replacements, and `mock.patch` (or a hand-written fake) when you need to check how a dependency was called. Both must patch the name where it is **looked up**, which is the module that uses it, not where it was defined.

> **In one line:** pytest makes tests plain functions with plain `assert`, and fixtures, `parametrize` and `monkeypatch` give you set-up, many cases and safe patching with almost no boilerplate.

## 38.12 Flutter testing

Flutter has three levels of tests built in, all run with `flutter test`. Chapter 20 (section 20.8) showed how to test Riverpod providers. This section covers the rest.

| Level | Runs on | Speed | Use it for |
|---|---|---|---|
| Unit test | The Dart VM | Milliseconds | Models, pricing, repositories with fakes |
| Widget test | A test environment with no real screen | Fast | One screen or widget: tap, type, check |
| Golden test | Same as widget test | Fast | A widget's pixels compared with a saved image |
| Integration test | A real device or emulator | Slow | Whole app journeys, plugins, platform code |

```yaml
# pubspec.yaml (test parts)
dev_dependencies:
  flutter_test:
    sdk: flutter
  integration_test:
    sdk: flutter
  mocktail: ^1.0.4
```

### Unit and widget tests

```dart
// lib/order_status_chip.dart
import 'package:flutter/material.dart';

String statusLabel(String status) => switch (status) {
      'PLACED' => 'Order placed',
      'PREPARING' => 'Being prepared',
      'PICKED_UP' => 'On the way',
      'DELIVERED' => 'Delivered',
      _ => 'Unknown',
    };

class OrderStatusChip extends StatelessWidget {
  const OrderStatusChip({super.key, required this.status, this.onTrack});
  final String status;
  final VoidCallback? onTrack;

  @override
  Widget build(BuildContext context) {
    return Row(mainAxisSize: MainAxisSize.min, children: [
      Chip(label: Text(statusLabel(status))),
      if (status == 'PICKED_UP')
        TextButton(onPressed: onTrack, child: const Text('Track rider')),
    ]);
  }
}
```

```dart
// test/order_status_chip_test.dart
import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:food_app/order_status_chip.dart';

void main() {
  test('maps statuses to labels', () {
    expect(statusLabel('PICKED_UP'), 'On the way');
    expect(statusLabel('SOMETHING_NEW'), 'Unknown');
  });

  testWidgets('shows Track rider only when the order is on the way', (tester) async {
    var tracked = false;
    await tester.pumpWidget(MaterialApp(
      home: Scaffold(
        body: OrderStatusChip(status: 'PICKED_UP', onTrack: () => tracked = true),
      ),
    ));

    expect(find.text('On the way'), findsOneWidget);
    await tester.tap(find.text('Track rider'));
    await tester.pump();                 // rebuild after the tap
    expect(tracked, isTrue);
  });

  testWidgets('hides Track rider while preparing', (tester) async {
    await tester.pumpWidget(
      const MaterialApp(home: Scaffold(body: OrderStatusChip(status: 'PREPARING'))),
    );
    expect(find.text('Track rider'), findsNothing);
  });
}
```

`pumpWidget` builds the widget. `pump()` draws one more frame. `pumpAndSettle()` keeps drawing frames until animations finish, so use it after navigation or animated changes. Finders (`find.text`, `find.byType`, `find.byKey`, `find.byIcon`) locate widgets, and matchers such as `findsOneWidget` and `findsNothing` check how many were found.

For dependencies such as an API client, the **mocktail** package creates mocks without code generation: `class MockOrderApi extends Mock implements OrderApi {}`, then `when(() => api.fetchStatus(any())).thenAnswer((_) async => 'PREPARING')` and `verify(() => api.fetchStatus('ORD-42')).called(1)`.

### Golden tests

A **golden test** renders a widget and compares it with a saved PNG, the "golden file". It is Flutter's version of Playwright's screenshot test.

```dart
// test/order_status_chip_golden_test.dart
import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:food_app/order_status_chip.dart';

void main() {
  testWidgets('status chip matches the golden', (tester) async {
    await tester.pumpWidget(const MaterialApp(
      home: Scaffold(body: Center(child: OrderStatusChip(status: 'PICKED_UP'))),
    ));
    await expectLater(find.byType(OrderStatusChip), matchesGoldenFile('goldens/status_chip.png'));
  });
}
```

```bash
flutter test --update-goldens     # create or refresh the PNGs after an intended change
flutter test                      # compare against them
```

Golden images depend on fonts and the operating system, so generate them on the same platform your CI uses.

### Integration tests on a device

```dart
// integration_test/order_flow_test.dart
import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:integration_test/integration_test.dart';
import 'package:food_app/main.dart' as app;

void main() {
  IntegrationTestWidgetsFlutterBinding.ensureInitialized();

  testWidgets('customer adds biryani to the cart', (tester) async {
    app.main();
    await tester.pumpAndSettle();

    await tester.tap(find.text('Karachi Biryani House'));
    await tester.pumpAndSettle();
    await tester.tap(find.byKey(const Key('add-chicken-biryani')));
    await tester.pumpAndSettle();

    expect(find.text('1 item in cart'), findsOneWidget);
  });
}
```

```bash
flutter test integration_test/order_flow_test.dart    # on a connected device or emulator
```

> **Difference:** **Widget test vs integration test in Flutter.** A widget test builds widgets in a fast, simulated environment with no real device: plugins such as GPS, camera or secure storage are not available and must be faked, and time can be controlled frame by frame. An integration test runs the real app on a real device or emulator, with real plugins and platform code, so it catches problems widget tests cannot, such as a permission dialog or a native crash, but it is far slower. Write many widget tests and a few integration tests for core journeys.

> **Real-world example:** The **BloodBridge** app has rules that must never break: a donor is hidden from search for 90 days after donating, and only donors within 10 km are shown. Pure Dart unit tests cover the cooldown date maths, including leap years. Widget tests check that the "Request donor" button is disabled for a donor in cooldown and that the distance label reads "8.4 km away". One integration test on an Android emulator walks through login, search and sending a request, with the API pointed at a seeded test server.

> **In one line:** Flutter tests logic with unit tests, screens with fast widget tests, looks with golden files and full journeys with `integration_test` on a real device.

## 38.13 Database tests with Testcontainers

Your repository code is only correct if the SQL is correct, and SQL can only be tested against a real database. Mocking the database client tests nothing that matters.

> **The problem it solved:** Teams used to choose between a shared test database (tests interfered with each other and with developers), an in-memory database such as H2 or SQLite (fast, but with a different SQL dialect, so bugs slipped through) and a long manual set-up guide. Around 2015 **Richard North** started **Testcontainers**, a Java library that starts real databases and other services in throwaway Docker containers from test code, and stops them when the tests finish. It spread to Node.js, Python, Go, .NET and other languages, and in 2023 the company behind it, AtomicJar, was acquired by Docker.

### Node.js

```bash
npm install -D @testcontainers/postgresql pg @types/pg vitest
```

```typescript
// test/order-sql.int.test.ts
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { PostgreSqlContainer, type StartedPostgreSqlContainer } from '@testcontainers/postgresql';
import pg from 'pg';

let container: StartedPostgreSqlContainer;
let pool: pg.Pool;

beforeAll(async () => {
  // Use the same major version as production. The first run downloads the image.
  container = await new PostgreSqlContainer('postgres:17-alpine').start();
  pool = new pg.Pool({ connectionString: container.getConnectionUri() });
  await pool.query(`
    CREATE TABLE orders (
      id serial PRIMARY KEY,
      customer_id text NOT NULL,
      total integer NOT NULL CHECK (total >= 0)
    )`);
}, 120_000); // pulling an image can take a while

afterAll(async () => {
  await pool.end();
  await container.stop();
});

beforeEach(async () => {
  await pool.query('TRUNCATE orders RESTART IDENTITY'); // each test starts empty
});

describe('orders table', () => {
  it('rejects a negative total', async () => {
    await expect(
      pool.query('INSERT INTO orders (customer_id, total) VALUES ($1, $2)', ['c1', -5]),
    ).rejects.toThrow(/check constraint/);
  });
});
```

In Python, the `testcontainers` package works the same way: `with PostgresContainer("postgres:17-alpine", driver=None) as pg:` inside a `session`-scoped pytest fixture, then connect to `pg.get_connection_url()`.

### Keeping tests isolated

Each test must start from a known state. There are three common ways:

| Technique | How | Trade-off |
|---|---|---|
| Truncate before each test | `TRUNCATE ... RESTART IDENTITY CASCADE` | Simple and reliable; slightly slower |
| Roll back a transaction | Start a transaction per test, roll back after | Very fast; breaks if the code under test commits itself |
| Fresh database per file | `CREATE DATABASE test_x TEMPLATE migrated` | Allows parallel files; more set-up |

Start the container once per test file (or once per run with Vitest's `globalSetup` or a pytest `session` fixture), run your real migrations against it (`npx prisma migrate deploy` or `alembic upgrade head`), and reset data between tests.

> **Difference:** **SQLite in memory vs real PostgreSQL in a container.** An in-memory SQLite database starts instantly and needs no Docker, but it has different types, different locking, no `FOR UPDATE`, no `jsonb`, no PostGIS and different error messages, so tests can pass while production fails. A PostgreSQL container takes a few seconds to start, but it runs exactly the engine, extensions and migrations you deploy. Use the real engine for anything that tests SQL, constraints, transactions or concurrency.

> **Real-world example:** A **hospital** appointment system has a rule that a doctor cannot be double-booked. In PostgreSQL this can be enforced with an exclusion constraint on the doctor and a time range, using the `btree_gist` extension. A mocked repository would happily accept two overlapping bookings. A Testcontainers test creates one appointment, then tries to insert an overlapping one in a parallel transaction and asserts that the database rejects it, proving the rule holds even when two receptionists click "Book" at the same moment.

> **In one line:** Testcontainers gives each test run a real, disposable database, so SQL, constraints and transactions are tested against the same engine as production.

## 38.14 Load testing with k6

> **The problem it solved:** Load testing tools such as Apache JMeter, first released in 1998, were powerful but built around desktop GUIs and XML test plans that were hard to review or keep in Git. The Swedish company Load Impact open-sourced **k6** in 2017: a fast load generator written in Go, where tests are small JavaScript files that live next to your code and run from the command line or CI. **Grafana Labs** acquired k6 in 2021 and released k6 1.0 in 2025.

```bash
# macOS: brew install k6    Linux and Windows: see grafana.com/docs/k6 for packages
docker run --rm -i grafana/k6 run - < load/menu.js     # or run it in Docker
```

```javascript
// load/menu.js
import http from 'k6/http';
import { check, sleep } from 'k6';

export const options = {
  stages: [
    { duration: '1m', target: 50 },    // ramp up to 50 virtual users
    { duration: '3m', target: 50 },    // hold
    { duration: '1m', target: 0 },     // ramp down
  ],
  thresholds: {
    http_req_failed: ['rate<0.01'],    // fewer than 1% errors, or the run fails
    http_req_duration: ['p(95)<400'],  // 95% of requests under 400 ms
  },
};

const BASE = __ENV.BASE_URL || 'http://localhost:3000';

export default function () {
  const res = http.get(`${BASE}/restaurants/kbh/menu`);
  check(res, {
    'status is 200': (r) => r.status === 200,
    'has items': (r) => r.json().length > 0,
  });
  sleep(1);                              // a real user pauses between actions
}
```

```bash
k6 run -e BASE_URL=https://staging.food.test load/menu.js
```

A **virtual user** (VU) is one simulated user running the `default` function in a loop. `check` records pass or fail without stopping the test. **Thresholds** turn your service-level goals into pass or fail, so k6 exits with an error code that fails a CI job. Always read **percentiles** (p95, p99), not averages: an average of 120 ms can hide that one user in twenty waits three seconds.

> **Warning:** Only load-test systems you own or have written permission to test, and never production without a plan agreed with the people who run it. A load test looks exactly like a denial-of-service attack to your hosting provider, to third-party APIs your system calls (payment gateways, SMS providers, map services) and to your bill. Point tests at a staging environment with those third parties replaced by fakes.

> **From the past:** On 1 October 2013 the United States launched **HealthCare.gov**, the website where millions of people were meant to buy health insurance. It collapsed under demand on its first day, and only a handful of people managed to enrol. In hearings afterwards, contractors told Congress that the complete system had been tested end to end only in the last couple of weeks before launch, and the site had not been proven to carry the traffic it received. A special team spent the following two months rebuilding parts of it, adding monitoring and load-testing it before it worked reliably. The lesson: test performance early and against realistic traffic, because a site that is correct for one user but falls over for a thousand has still failed.

> **Real-world example:** A university **LMS** is quiet most of the year, then thousands of students log in within minutes when exam results are published or an online quiz opens at 9:00. A k6 spike test with a `ramping-arrival-rate` scenario, jumping from 10 to 500 logins per second, run against staging a week before results day, would show whether the login endpoint, the session store and the database connection pool hold up, and the thresholds would fail loudly if p95 latency goes above one second.

> **Looking ahead:** k6 now runs TypeScript test files directly and has a browser module that measures real page loads alongside API load. Expect load tests to move from a yearly event into CI, with small "performance smoke" runs on every pull request that compare latency against the main branch, and results linked to traces in tools such as Grafana. Learn to write thresholds from real service-level objectives now, because that is the skill that turns a load test into a pass or fail check.

> **In one line:** k6 scripts simulate many users in plain JavaScript, and thresholds on error rate and p95 latency turn "is it fast enough?" into a test that can fail.

## 38.15 Security, accessibility and property-based tests

### Security tests you can write today

Most security testing in a normal team is not hacking. It is ordinary tests for the unhappy paths an attacker will try:

- **Authentication**: every protected route returns 401 with no token, an expired token or a token signed with the wrong key.
- **Authorisation and IDOR**: customer A asking for customer B's order gets 404 (section 24.8). This is the single most valuable security test in most APIs.
- **Input validation**: oversized bodies, negative quantities, SQL and script fragments in text fields, unknown fields such as `"role": "admin"`.
- **Rate limits**: the 6th login attempt in a minute gets 429.
- **Dependencies**: `npm audit`, `pip-audit` and Dependabot (section 34.27) in CI.
- **Scanners**: OWASP ZAP's baseline scan against a staging URL looks for missing security headers and common misconfigurations.

```bash
docker run --rm -t ghcr.io/zaproxy/zaproxy:stable zap-baseline.py -t https://staging.food.test
```

> **From the past:** In April 2014 the **Heartbleed** bug in OpenSSL was disclosed, found independently by **Neel Mehta** of Google and by engineers at the security firm Codenomicon. In OpenSSL's "heartbeat" feature, a client sent a small message plus a number saying how long it was, and the server echoed that many bytes back without checking that the number matched the real message. An attacker could claim a length of 64 KB and receive whatever was in the server's memory next to the message: passwords, session cookies, even private keys. The code had shipped two years earlier in a library used by a large share of the web's HTTPS servers. No test had ever sent a length that lied. The lesson: test inputs where the parts of a message disagree with each other, and use fuzzing for code that parses untrusted data.

### Accessibility tests

**axe-core** is an engine that checks a page against many WCAG rules: missing labels, low contrast, images without `alt`, buttons with no name. With Playwright:

```typescript
// e2e/a11y.spec.ts   npm install -D @axe-core/playwright
import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

test('checkout has no detectable accessibility violations', async ({ page }) => {
  await page.goto('/checkout');
  const results = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa']).analyze();
  expect(results.violations).toEqual([]);
});
```

Automated tools find only part of the problems. Also test with the keyboard alone and with a screen reader (VoiceOver or TalkBack) on your main journeys.

### Property-based testing and fuzzing

An example-based test checks inputs you chose. A **property-based test** describes a rule that must hold for **every** input, and the library generates hundreds of random inputs to try to break it. When it finds a failing input, it **shrinks** it to the smallest one that still fails. **QuickCheck**, created for Haskell in 1999 by Koen Claessen and John Hughes, started the idea. In TypeScript use **fast-check** (section 38.22 has an example), and in Python **Hypothesis**.

```python
# tests/test_split_bill.py   pip install hypothesis
from hypothesis import given, strategies as st

def split_bill(total: int, people: int) -> list[int]:
    base, extra = divmod(total, people)
    return [base + 1 if i < extra else base for i in range(people)]

@given(st.integers(min_value=0, max_value=10_000_000), st.integers(min_value=1, max_value=50))
def test_shares_always_add_up_to_the_total(total, people):
    shares = split_bill(total, people)
    assert sum(shares) == total                 # no paisa lost or created
    assert max(shares) - min(shares) <= 1       # fair to within one paisa
```

**Fuzzing** is the same idea aimed at crashes: a fuzzer feeds huge numbers of mutated inputs to a parser and watches for crashes, hangs and memory errors. Use it for code that reads untrusted bytes: file uploads, custom protocols, parsers.

> **From the past:** From 1999 the UK **Post Office** ran its branches on **Horizon**, an accounting system built by Fujitsu. When Horizon showed a cash shortfall, the Post Office treated the number as correct and held the sub-postmasters who ran the branches responsible. Over the following fifteen years it prosecuted hundreds of them for theft and false accounting, and many paid back money they had never taken, lost their homes or went to prison. In 2019 the High Court ruled that Horizon contained bugs, errors and defects that could cause exactly the shortfalls that had been blamed on people. Courts later began overturning the convictions, and a public inquiry followed. The lesson for engineers is stark: software totals are not evidence by themselves. Invariants such as "the money in equals the money out" must be tested, monitored and auditable.

> **Real-world example:** A wallet app like **JazzCash** or **Easypaisa** moves money between accounts, splits bills and applies cashback. Example tests cover the cases someone thought of. Property-based tests state the rules that must hold for every transfer: the sum of all balances is the same before and after a transfer, no balance goes below zero, and a transfer applied twice with the same idempotency key changes balances only once. The library then generates thousands of random sequences of transfers, refunds and reversals, looking for one that breaks a rule.

> **In one line:** Security and accessibility tests check the cases attackers and disabled users meet first, and property-based tests check rules across thousands of generated inputs instead of the few you thought of.

## 38.16 Mutation testing: testing your tests

A suite can run every line and still check nothing. **Mutation testing** measures whether your tests would notice a bug. The tool makes many small changes to your code, each called a **mutant**: `>=` becomes `>`, `+` becomes `-`, `true` becomes `false`, a function body is emptied. It runs your tests against each mutant. If a test fails, the mutant is **killed**. If all tests still pass, the mutant **survived**, which means a real bug in that spot would go unnoticed.

The idea dates from the 1970s: Richard Lipton proposed it as a student, and the 1978 paper "Hints on Test Data Selection" by DeMillo, Lipton and Sayward described it. It needed modern CPUs to become practical.

```bash
npm init stryker@latest     # Stryker for JavaScript and TypeScript; choose the Vitest runner
npx stryker run             # prints a mutation score and writes an HTML report
pip install mutmut && mutmut run   # the Python equivalent
```

A surviving mutant from the delivery fee example:

```text
src/pricing.ts, function deliveryFee
-   if (subtotal >= FREE_DELIVERY_FROM) return 0;
+   if (subtotal > FREE_DELIVERY_FROM) return 0;
Survived: no test uses a subtotal of exactly Rs 2,000.
```

The fix is a boundary test, exactly as section 38.4 recommended. Mutation testing is slow, because it runs the suite once per mutant, so run it on the core business modules (pricing, payments, permissions) or only on files changed in a pull request.

> **Difference:** **Code coverage vs mutation score.** Coverage tells you which lines ran during the tests. A test with no assertions at all can reach 100% coverage. The **mutation score** is the percentage of mutants your tests killed, so it measures whether the tests actually check results. Coverage is cheap and shows untested areas. Mutation score is expensive and shows weak tests. Use coverage everywhere and mutation testing where bugs are most costly.

> **In one line:** Mutation testing plants small bugs in your code and counts how many your tests catch, which is the honest measure of how good the tests are.

## 38.17 Test data, factories and fixtures

Tests need data: customers, restaurants, orders. Copying a 20-field object into every test makes tests long and fragile, because one new required field breaks hundreds of them. A **factory** is a function that builds a valid object with sensible defaults, and lets each test override only the fields it cares about.

```typescript
// test/factories.ts
import { faker } from '@faker-js/faker';   // npm install -D @faker-js/faker

faker.seed(48);              // the same "random" data on every run, so failures repeat

let seq = 0;

export interface Customer { id: string; name: string; phone: string; city: string; blocked: boolean }

export function aCustomer(overrides: Partial<Customer> = {}): Customer {
  seq += 1;
  return {
    id: `cust-${seq}`,
    name: faker.person.fullName(),
    phone: `+92300${String(1_000_000 + seq).slice(-7)}`,
    city: 'Lahore',
    blocked: false,
    ...overrides,             // the test states only what matters to it
  };
}

// In a test: the only field the reader needs to notice is "blocked".
const blocked = aCustomer({ blocked: true });
```

Rules that keep test data healthy:

- **Each test creates the data it needs.** Never rely on rows left by another test or on a shared "test customer 1" that someone may change.
- **Make the important field visible.** `aCustomer({ blocked: true })` tells the reader why the test exists.
- **Seed random generators.** Random data finds surprising bugs, but a failure must be repeatable. Print the seed when a test fails.
- **Never copy production data into tests.** It contains personal information. Generate realistic fake data instead.

In Python, plain functions work the same way, and the `factory_boy` library adds factories that save to SQLAlchemy or Django models.

> **In one line:** Factories build valid test data with defaults, so each test states only the fields that matter and stays readable when the model grows.

## 38.18 Flaky tests and how to fix them

A **flaky test** passes and fails on the same code without any change. Flaky tests are worse than no tests: people learn to press "re-run" and then ignore real failures too.

> **From the past:** In 2016 **John Micco** of Google wrote on the Google Testing Blog about flaky tests in Google's huge continuous integration system. He reported that about 1.5% of all test runs gave a flaky result, and that almost 16% of their tests showed some level of flakiness. At Google's scale this meant engineers constantly re-ran tests and lost trust in red results, and Google built tools to detect flaky tests automatically and handle them separately. The lesson: even a small flake rate, multiplied by thousands of tests, makes every run unreliable, so flakiness needs active tracking, not just retries.

The usual causes and their fixes:

| Cause | Symptom | Fix |
|---|---|---|
| Fixed waits and race conditions | Fails on slow CI machines | Web-first assertions, `findBy`, await the real event |
| Shared state between tests | Fails only when run with others or in a different order | Fresh data per test, reset mocks, unique ids |
| Real time and time zones | Fails at midnight, at month end or on another machine | Fake timers, inject a clock, use UTC |
| Randomness | Fails one run in fifty | Seed the generator, print the seed |
| Real network and third parties | Fails when an API is slow | MSW, `page.route`, fakes, containers |
| Unordered results | Fails when the database returns rows in another order | `ORDER BY` in queries, sort before comparing |
| Leaked resources | Later tests time out | Close pools, servers and sockets in `afterAll` |
| Parallel tests on one database | Random constraint errors | One database or schema per worker, or run serially |

When a test flakes:

1. **Reproduce it.** Run it many times: add `{ repeats: 50 }` to the options of a Vitest test for a while, run `npx playwright test --repeat-each=50`, or run `pytest --count=50` with the `pytest-repeat` plugin.
2. **Quarantine it** if you cannot fix it today: mark it skipped with a ticket link, so the main suite stays trusted.
3. **Fix the cause**, not the symptom. Then remove it from quarantine.

> **Common mistake:** Turning on automatic retries everywhere and calling the problem solved. Retries hide flakiness, double the run time of failing tests and can hide real bugs that happen only sometimes, such as a race condition in your production code. Use retries in CI to collect a trace and keep the pipeline moving, but report every test that passed only on retry and fix it.

> **Real-world example:** **NOX** has a test that starts a Socket.IO server, connects a fake device and expects a "location updated" event on the dashboard socket. It failed about one run in twenty. The cause was that the test emitted the GPS point before the dashboard client had finished joining its room. The fix was not a longer timeout: the test now awaits the server's acknowledgement of the `join` event, then emits, then waits for the event with a promise. It has passed 500 repeated runs since.

> **In one line:** A flaky test usually means hidden shared state, real time, randomness or a race, so reproduce it, quarantine it if needed and remove the cause instead of adding sleeps or retries.

## 38.19 Code coverage: what it means and what it does not

**Code coverage** is the percentage of your code that ran while the tests ran. Tools report four kinds:

- **Statements**: how many statements ran.
- **Lines**: how many lines had at least one statement run.
- **Functions**: how many functions were called at least once.
- **Branches**: how many sides of each `if`, `?:`, `&&`, `??` and `switch` case ran. This is the most useful one.

```text
 File          | % Stmts | % Branch | % Funcs | % Lines | Uncovered Line #s
 --------------|---------|----------|---------|---------|-------------------
 pricing.ts    |   96.2  |   88.9   |   100   |   96.2  | 41
 order-repo.ts |   91.7  |   75.0   |   100   |   91.7  | 58-60
```

Coverage is good at one thing: showing code that **no test touches**. Line 41 of `pricing.ts` might be an error branch nobody tested. Coverage is bad at the opposite question. High coverage does not mean the code is well tested, because a line can run without any assertion checking its result.

> **Common mistake:** Setting a 100% coverage target and treating the number as quality. Teams then write tests that call functions without meaningful assertions, test trivial getters and add ignore comments to hard branches, and the number climbs while confidence does not. A sensible practice: aim for roughly 80% on business logic, set the threshold slightly below today's value so it cannot fall, read the uncovered lines in every pull request, and use mutation testing on the code that matters most.

> **In one line:** Coverage shows what your tests never touch, not how well they check what they touch.

## 38.20 Testing in CI

Tests only protect you if they run on every change. Chapter 34 built full pipelines. The testing-specific habits are:

- **Order jobs by speed.** Lint and type-check first, then unit tests, then integration tests, then end-to-end tests, so most failures arrive in the first minute.
- **Make tests required.** Branch protection (section 34.26) blocks merging when a test job fails.
- **Run real services.** GitHub-hosted Ubuntu runners have Docker, so Testcontainers works there without extra set-up.
- **Shard slow suites.** `npx playwright test --shard=1/4` splits tests across four parallel jobs.
- **Keep the evidence.** Upload Playwright reports and traces, coverage reports and JUnit XML results as artifacts.
- **Run the expensive tests on a schedule.** Mutation testing, long load tests and full visual suites can run nightly instead of on every push.

> **From the past:** Over the weekend of 20 to 22 April 2018 the UK bank **TSB** moved about five million customers from the systems of its former owner, Lloyds, to a new platform built for it by its parent group, Sabadell. When customers logged in afterwards, many could not get into their accounts, some saw other people's details, and problems went on for weeks. An independent review published in 2019 found that the new platform had not been ready and that testing before go-live had not been adequate. In 2022 UK regulators fined TSB nearly £49 million. The lesson for any big migration: test the real system, with realistic data and load, before the switch, and have a go/no-go decision based on evidence rather than the planned date.

> **In one line:** In CI, run the fastest tests first, make them required, keep traces and reports from every failure, and move slow suites to parallel shards or nightly runs.

## 38.21 Testing AI features

AI features mix ordinary code with a model whose output changes from run to run. Split them and test each part in the right way:

1. **The deterministic code around the model.** Prompt building, input cleaning, parsing the model's JSON, retries, fallbacks and limits. Test it with normal unit tests and a **fake model client** that returns fixed responses, including broken JSON, refusals and timeouts.
2. **The contract with the model.** Use structured outputs and validate them with Zod or Pydantic. Test that invalid output is rejected and handled, not passed on.
3. **The quality of the model's answers.** This needs an **evaluation set**: a few hundred real, labelled examples, scored automatically, with a minimum score that fails CI. Volume 2, Chapter 9 (sections 9.8 to 9.10) covers eval sets, LLM-as-judge and prompt regression tests in CI.

```python
# tests/test_classifier.py
import json
import pytest
from pydantic import BaseModel, ValidationError

class Verdict(BaseModel):
    label: str          # "scam" or "safe"
    confidence: float

def parse_verdict(raw: str) -> Verdict:
    """The part we own: turn model text into a checked object, or fail clearly."""
    try:
        return Verdict.model_validate(json.loads(raw))
    except (json.JSONDecodeError, ValidationError) as exc:
        raise ValueError("MODEL_OUTPUT_INVALID") from exc

def test_parses_a_good_answer():
    assert parse_verdict('{"label": "scam", "confidence": 0.93}').label == "scam"

@pytest.mark.parametrize("raw", ["", "Sure! It is a scam.", '{"label": "scam"}'])
def test_rejects_bad_model_output(raw):
    with pytest.raises(ValueError, match="MODEL_OUTPUT_INVALID"):
        parse_verdict(raw)
```

Never call the real model API in unit tests: it is slow, costs money, needs a secret in CI and gives different answers each time. Keep real calls for the eval job, which runs when the prompt or model changes.

> **Real-world example:** **ScamShield AI** keeps three layers of tests. Unit tests with a fake OpenAI client check that Urdu and English messages are cleaned, that phone numbers are masked before sending, and that a timeout returns "could not check, be careful" instead of "safe". An eval set of 400 labelled messages, in Urdu, English and Roman Urdu, runs when the prompt changes and fails the pipeline if recall on scams drops below 0.92. A weekly job samples real, consented, anonymised messages that users reported as wrongly classified and adds them to the eval set.

> **Looking ahead:** Evaluation tools for LLM apps are quickly becoming as normal as unit-test runners, with evals that run in CI, dashboards that track scores per model version, and production traces that turn into new test cases. Expect job adverts for AI engineers to ask for "eval-driven development" the way backend adverts ask for TDD today. The habits from this chapter carry over directly: clear pass or fail criteria, versioned test data, and fast deterministic tests around the parts you own.

> **In one line:** Test the code around an AI model with ordinary fast tests and fakes, and test the model's quality with a versioned eval set and a score threshold.

## 38.22 Putting it all together: a test suite for a food delivery order API

This section builds a small but realistic order API for a food delivery app and a layered test suite for it: unit tests for the rules, integration tests for the SQL, API tests with supertest against a real PostgreSQL in Testcontainers, and a k6 load test, all run in CI.

The API has four endpoints. Authentication is assumed to happen in an API gateway, which passes the customer id in an `x-customer-id` header and a staff role in `x-role`, so the tests can focus on order logic.

| Method and path | Who | Result |
|---|---|---|
| `POST /orders` | Customer | 201 with the order, 200 when an `Idempotency-Key` is replayed |
| `GET /orders/:id` | Customer | 200 for your own order, 404 for anyone else's |
| `PATCH /orders/:id/status` | Restaurant or rider | 200, 404, or 409 for an illegal status change |
| `GET /health` | Anyone | 200 |

```text
order-api/
├── package.json
├── tsconfig.json
├── vitest.config.ts
├── migrations/001_init.sql
├── src/
│   ├── pricing.ts          # pure rules: fees, promos, minimum order
│   ├── order-status.ts     # pure state machine
│   ├── order-repo.ts       # SQL with pg, transactions, idempotency
│   ├── app.ts              # Express app: validation, routes, errors
│   └── server.ts           # wiring for real runs; not imported by tests
├── test/
│   ├── support/            # factories, fakes, database helper
│   ├── unit/               # pricing and status tests: no I/O
│   └── integration/        # repository and API tests: real PostgreSQL
├── load/orders.k6.js
└── .github/workflows/test.yml
```

### Project set-up

```bash
mkdir order-api && cd order-api && npm init -y
npm install express@5 pg zod
npm install -D typescript tsx vitest @vitest/coverage-v8 supertest fast-check \
  @testcontainers/postgresql @types/express @types/pg @types/supertest @types/node
```

```json
{
  "name": "order-api",
  "private": true,
  "type": "module",
  "scripts": {
    "dev": "tsx src/server.ts",
    "typecheck": "tsc --noEmit",
    "test": "vitest run",
    "test:unit": "vitest run test/unit",
    "test:int": "vitest run test/integration",
    "coverage": "vitest run --coverage"
  }
}
```

A `tsconfig.json` with `"strict": true`, `"module": "ESNext"`, `"moduleResolution": "Bundler"` and `"noEmit": true` is enough, because `tsx` and Vitest run the TypeScript directly.

```typescript
// vitest.config.ts
import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    environment: 'node',
    include: ['test/**/*.test.ts'],
    restoreMocks: true,
    testTimeout: 30_000,
    hookTimeout: 120_000,        // starting a container can take a while on first run
    coverage: {
      provider: 'v8',
      include: ['src/**'],
      exclude: ['src/server.ts'],
      thresholds: { lines: 85, branches: 80 },
    },
  },
});
```

```sql
-- migrations/001_init.sql
CREATE TABLE orders (
  id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  customer_id     text NOT NULL,
  restaurant_id   text NOT NULL,
  status          text NOT NULL CHECK (status IN
                    ('PLACED','ACCEPTED','PREPARING','PICKED_UP','DELIVERED','CANCELLED')),
  subtotal        integer NOT NULL CHECK (subtotal >= 0),
  delivery_fee    integer NOT NULL CHECK (delivery_fee >= 0),
  discount        integer NOT NULL CHECK (discount >= 0),
  total           integer NOT NULL CHECK (total >= 0),
  idempotency_key text,
  created_at      timestamptz NOT NULL DEFAULT now(),
  updated_at      timestamptz NOT NULL DEFAULT now(),
  UNIQUE (customer_id, idempotency_key)
);

CREATE TABLE order_items (
  order_id     uuid NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  menu_item_id text NOT NULL,
  unit_price   integer NOT NULL CHECK (unit_price > 0),
  quantity     integer NOT NULL CHECK (quantity BETWEEN 1 AND 20),
  PRIMARY KEY (order_id, menu_item_id)
);
```

### The rules: pricing and the status machine

```typescript
// src/pricing.ts
export type PricingCode =
  | 'EMPTY_CART' | 'BAD_QUANTITY' | 'BELOW_MINIMUM' | 'OUT_OF_AREA' | 'UNKNOWN_PROMO' | 'PROMO_NOT_ACTIVE';

export class PricingError extends Error {
  constructor(readonly code: PricingCode) {
    super(code);
    this.name = 'PricingError';
  }
}

export interface Line { menuItemId: string; unitPrice: number; quantity: number }
export interface Price { subtotal: number; deliveryFee: number; discount: number; total: number }

export const MIN_ORDER = 30_000;              // Rs 300, in paisa
export const FREE_DELIVERY_FROM = 200_000;    // Rs 2,000

export function deliveryFee(km: number, subtotal: number): number {
  if (!Number.isFinite(km) || km < 0 || km > 15) throw new PricingError('OUT_OF_AREA');
  if (subtotal >= FREE_DELIVERY_FROM) return 0;
  return 9_900 + Math.max(0, Math.ceil(km - 3)) * 2_000;
}

// Pakistan uses UTC+5 all year, so this does not depend on the server's time zone.
const pakistanHour = (now: Date) => (now.getUTCHours() + 5) % 24;

export function discountFor(code: string | undefined, subtotal: number, now: Date): number {
  if (!code) return 0;
  switch (code.trim().toUpperCase()) {
    case 'WELCOME50':
      return Math.min(Math.floor(subtotal * 0.5), 25_000);   // 50%, at most Rs 250
    case 'LUNCH20': {
      const hour = pakistanHour(now);
      if (hour < 12 || hour >= 15) throw new PricingError('PROMO_NOT_ACTIVE');
      return Math.floor(subtotal * 0.2);
    }
    default:
      throw new PricingError('UNKNOWN_PROMO');
  }
}

export function priceOrder(lines: Line[], km: number, promo: string | undefined, now: Date): Price {
  if (lines.length === 0) throw new PricingError('EMPTY_CART');
  if (lines.some((l) => !Number.isInteger(l.quantity) || l.quantity < 1 || l.quantity > 20)) {
    throw new PricingError('BAD_QUANTITY');
  }
  const subtotal = lines.reduce((sum, l) => sum + l.unitPrice * l.quantity, 0);
  if (subtotal < MIN_ORDER) throw new PricingError('BELOW_MINIMUM');
  const fee = deliveryFee(km, subtotal);
  const discount = discountFor(promo, subtotal, now);
  return { subtotal, deliveryFee: fee, discount, total: subtotal + fee - discount };
}
```

```typescript
// src/order-status.ts
export const ORDER_STATUSES = [
  'PLACED', 'ACCEPTED', 'PREPARING', 'PICKED_UP', 'DELIVERED', 'CANCELLED',
] as const;
export type OrderStatus = (typeof ORDER_STATUSES)[number];

const NEXT: Record<OrderStatus, readonly OrderStatus[]> = {
  PLACED: ['ACCEPTED', 'CANCELLED'],
  ACCEPTED: ['PREPARING', 'CANCELLED'],
  PREPARING: ['PICKED_UP'],
  PICKED_UP: ['DELIVERED'],
  DELIVERED: [],
  CANCELLED: [],
};

export class InvalidTransitionError extends Error {
  constructor(readonly from: OrderStatus, readonly to: OrderStatus) {
    super(`Cannot move an order from ${from} to ${to}`);
  }
}

export const canTransition = (from: OrderStatus, to: OrderStatus) => NEXT[from].includes(to);

export function assertTransition(from: OrderStatus, to: OrderStatus): void {
  if (!canTransition(from, to)) throw new InvalidTransitionError(from, to);
}
```

### The repository

```typescript
// src/order-repo.ts
import pg from 'pg';
import type { Line, Price } from './pricing';
import { assertTransition, type OrderStatus } from './order-status';

export interface Order {
  id: string; customerId: string; restaurantId: string; status: OrderStatus;
  subtotal: number; deliveryFee: number; discount: number; total: number; items: Line[];
}
export interface NewOrder {
  customerId: string; restaurantId: string; lines: Line[]; price: Price; idempotencyKey?: string;
}

export class OrderRepo {
  constructor(private readonly pool: pg.Pool) {}

  /** Creates an order, or returns the existing one if the idempotency key was used before. */
  async create(o: NewOrder): Promise<{ order: Order; created: boolean }> {
    const client = await this.pool.connect();
    let id: string | undefined;
    try {
      await client.query('BEGIN');
      const inserted = await client.query<{ id: string }>(
        `INSERT INTO orders (customer_id, restaurant_id, status, subtotal, delivery_fee,
                             discount, total, idempotency_key)
         VALUES ($1, $2, 'PLACED', $3, $4, $5, $6, $7)
         ON CONFLICT (customer_id, idempotency_key) DO NOTHING
         RETURNING id`,
        [o.customerId, o.restaurantId, o.price.subtotal, o.price.deliveryFee,
         o.price.discount, o.price.total, o.idempotencyKey ?? null],
      );
      id = inserted.rows[0]?.id;
      if (id) {
        for (const l of o.lines) {
          await client.query(
            'INSERT INTO order_items (order_id, menu_item_id, unit_price, quantity) VALUES ($1, $2, $3, $4)',
            [id, l.menuItemId, l.unitPrice, l.quantity],
          );
        }
      }
      await client.query('COMMIT');
    } catch (err) {
      await client.query('ROLLBACK');     // no half-written orders
      throw err;
    } finally {
      client.release();
    }
    if (id) return { order: (await this.findById(id))!, created: true };

    const existing = await this.pool.query<{ id: string }>(
      'SELECT id FROM orders WHERE customer_id = $1 AND idempotency_key = $2',
      [o.customerId, o.idempotencyKey],
    );
    return { order: (await this.findById(existing.rows[0].id))!, created: false };
  }

  async findById(id: string): Promise<Order | null> {
    const { rows } = await this.pool.query(
      `SELECT o.*,
              coalesce(json_agg(json_build_object('menuItemId', i.menu_item_id,
                         'unitPrice', i.unit_price, 'quantity', i.quantity)
                       ORDER BY i.menu_item_id) FILTER (WHERE i.order_id IS NOT NULL), '[]') AS items
       FROM orders o LEFT JOIN order_items i ON i.order_id = o.id
       WHERE o.id = $1
       GROUP BY o.id`,
      [id],
    );
    const r = rows[0];
    if (!r) return null;
    return {
      id: r.id, customerId: r.customer_id, restaurantId: r.restaurant_id, status: r.status,
      subtotal: r.subtotal, deliveryFee: r.delivery_fee, discount: r.discount, total: r.total,
      items: r.items,
    };
  }

  /** Locks the row so two staff members cannot change the status at the same moment. */
  async updateStatus(id: string, to: OrderStatus): Promise<Order | null> {
    const client = await this.pool.connect();
    try {
      await client.query('BEGIN');
      const current = await client.query<{ status: OrderStatus }>(
        'SELECT status FROM orders WHERE id = $1 FOR UPDATE', [id],
      );
      if (current.rowCount === 0) {
        await client.query('ROLLBACK');
        return null;
      }
      assertTransition(current.rows[0].status, to);
      await client.query('UPDATE orders SET status = $2, updated_at = now() WHERE id = $1', [id, to]);
      await client.query('COMMIT');
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally {
      client.release();
    }
    return this.findById(id);
  }
}
```

### The Express app

```typescript
// src/app.ts
import express, { type NextFunction, type Request, type Response } from 'express';
import { z } from 'zod';
import { PricingError, priceOrder } from './pricing';
import { InvalidTransitionError, ORDER_STATUSES } from './order-status';
import type { Order, OrderRepo } from './order-repo';

export interface Catalog {
  prices(restaurantId: string, itemIds: string[]): Promise<Map<string, number>>;
  distanceKm(restaurantId: string, customerId: string): Promise<number>;
}
export interface Notifier { statusChanged(order: Order): Promise<void> }
export interface Deps { repo: OrderRepo; catalog: Catalog; notifier: Notifier; clock: () => Date }

class HttpError extends Error {
  constructor(readonly status: number, readonly code: string) { super(code); }
}

const CreateOrder = z.object({
  restaurantId: z.string().min(1),
  items: z.array(z.object({ menuItemId: z.string().min(1), quantity: z.number().int() }))
    .min(1).max(50)
    .refine((items) => new Set(items.map((i) => i.menuItemId)).size === items.length,
      'each menu item may appear only once'),
  promoCode: z.string().max(30).optional(),
});                                  // unknown keys such as "unitPrice" are stripped
const UpdateStatus = z.object({ status: z.enum(ORDER_STATUSES) });
const OrderId = z.uuid();

function customerOf(req: Request): string {
  const id = req.header('x-customer-id');
  if (!id) throw new HttpError(401, 'UNAUTHENTICATED');
  return id;
}

export function createApp(deps: Deps) {
  const app = express();
  app.use(express.json({ limit: '20kb' }));

  app.get('/health', (_req, res) => {
    res.json({ status: 'ok' });
  });

  app.post('/orders', async (req, res) => {
    const customerId = customerOf(req);
    const body = CreateOrder.parse(req.body);
    // Prices always come from the server's catalogue, never from the client.
    const prices = await deps.catalog.prices(body.restaurantId, body.items.map((i) => i.menuItemId));
    const lines = body.items.map((i) => {
      const unitPrice = prices.get(i.menuItemId);
      if (unitPrice === undefined) throw new HttpError(422, 'UNKNOWN_ITEM');
      return { menuItemId: i.menuItemId, unitPrice, quantity: i.quantity };
    });
    const km = await deps.catalog.distanceKm(body.restaurantId, customerId);
    const price = priceOrder(lines, km, body.promoCode, deps.clock());
    const { order, created } = await deps.repo.create({
      customerId, restaurantId: body.restaurantId, lines, price,
      idempotencyKey: req.header('idempotency-key'),
    });
    res.status(created ? 201 : 200).json(order);
  });

  app.get('/orders/:id', async (req, res) => {
    const customerId = customerOf(req);
    const parsed = OrderId.safeParse(req.params.id);
    const order = parsed.success ? await deps.repo.findById(parsed.data) : null;
    // Someone else's order gets the same 404 as a missing one: no information leak.
    if (!order || order.customerId !== customerId) throw new HttpError(404, 'ORDER_NOT_FOUND');
    res.json(order);
  });

  app.patch('/orders/:id/status', async (req, res) => {
    const role = req.header('x-role');
    if (role !== 'restaurant' && role !== 'rider') throw new HttpError(403, 'FORBIDDEN');
    const parsed = OrderId.safeParse(req.params.id);
    if (!parsed.success) throw new HttpError(404, 'ORDER_NOT_FOUND');
    const { status } = UpdateStatus.parse(req.body);
    const order = await deps.repo.updateStatus(parsed.data, status);
    if (!order) throw new HttpError(404, 'ORDER_NOT_FOUND');
    await deps.notifier.statusChanged(order);   // production: an outbox (section 37.10)
    res.json(order);
  });

  // Express 5 passes errors from async handlers here automatically.
  app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
    if (err instanceof z.ZodError) {
      res.status(400).json({ error: 'VALIDATION_FAILED', issues: err.issues });
    } else if (err instanceof PricingError) {
      res.status(422).json({ error: err.code });
    } else if (err instanceof InvalidTransitionError) {
      res.status(409).json({ error: 'INVALID_TRANSITION', from: err.from, to: err.to });
    } else if (err instanceof HttpError) {
      res.status(err.status).json({ error: err.code });
    } else if (err instanceof SyntaxError) {
      res.status(400).json({ error: 'MALFORMED_JSON' });
    } else {
      console.error(err);
      res.status(500).json({ error: 'INTERNAL' });
    }
  });

  return app;
}
```

```typescript
// src/server.ts
import pg from 'pg';
import { createApp } from './app';
import { OrderRepo } from './order-repo';

const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL });
const demoMenu = new Map([['biryani', 45_000], ['raita', 8_000], ['kheer', 15_000]]);

const app = createApp({
  repo: new OrderRepo(pool),
  catalog: {   // replace with the real menu and maps services
    async prices(_restaurantId, ids) {
      return new Map(ids.filter((id) => demoMenu.has(id)).map((id) => [id, demoMenu.get(id)!]));
    },
    async distanceKm() { return 4; },
  },
  notifier: { async statusChanged(o) { console.log(`order ${o.id} is now ${o.status}`); } },
  clock: () => new Date(),
});

const port = Number(process.env.PORT ?? 3000);
app.listen(port, () => console.log(`order API listening on ${port}`));
```

### Test support: factories, fakes and the database

```typescript
// test/support/fakes.ts
import { vi } from 'vitest';
import type { Catalog, Notifier } from '../../src/app';

export class FakeCatalog implements Catalog {
  menu = new Map([['biryani', 45_000], ['raita', 8_000], ['kheer', 15_000]]);
  km = 2.5;
  async prices(_restaurantId: string, ids: string[]) {
    return new Map(ids.filter((id) => this.menu.has(id)).map((id) => [id, this.menu.get(id)!]));
  }
  async distanceKm() { return this.km; }
}

export const spyNotifier = () => ({
  // A spy with the real method's type: callable as a Notifier, inspectable in tests.
  statusChanged: vi.fn<Notifier['statusChanged']>().mockResolvedValue(undefined),
});

export const at = (iso: string) => () => new Date(iso);   // a fixed clock

export function anOrderRequest(overrides: Record<string, unknown> = {}) {
  return { restaurantId: 'kbh', items: [{ menuItemId: 'biryani', quantity: 2 }], ...overrides };
}
```

```typescript
// test/support/db.ts
import { readFileSync } from 'node:fs';
import { PostgreSqlContainer } from '@testcontainers/postgresql';
import pg from 'pg';

export async function startDatabase() {
  const container = await new PostgreSqlContainer('postgres:17-alpine').start();
  const pool = new pg.Pool({ connectionString: container.getConnectionUri() });
  await pool.query(readFileSync(new URL('../../migrations/001_init.sql', import.meta.url), 'utf8'));
  return {
    pool,
    reset: () => pool.query('TRUNCATE orders CASCADE'),
    stop: async () => { await pool.end(); await container.stop(); },
  };
}
```

### Unit tests

```typescript
// test/unit/pricing.test.ts
import { describe, it, expect } from 'vitest';
import fc from 'fast-check';
import { deliveryFee, discountFor, priceOrder, PricingError } from '../../src/pricing';

const now = new Date('2026-03-01T07:30:00Z');            // 12:30 in Pakistan
const biryani = (quantity = 1) => ({ menuItemId: 'biryani', unitPrice: 45_000, quantity });

describe('deliveryFee', () => {
  it.each([
    [0, 50_000, 9_900], [3, 50_000, 9_900], [3.01, 50_000, 11_900],
    [15, 50_000, 33_900], [5, 199_999, 13_900], [5, 200_000, 0],
  ])('%s km with subtotal %s costs %s', (km, subtotal, fee) => {
    expect(deliveryFee(km, subtotal)).toBe(fee);
  });

  it.each([-1, 15.01, Number.NaN])('refuses %s km', (km) => {
    expect(() => deliveryFee(km, 50_000)).toThrow(new PricingError('OUT_OF_AREA'));
  });
});

describe('discountFor', () => {
  it('caps WELCOME50 at Rs 250 and ignores case and spaces', () => {
    expect(discountFor(' welcome50 ', 90_000, now)).toBe(25_000);
    expect(discountFor('WELCOME50', 30_000, now)).toBe(15_000);
  });

  it.each([
    ['2026-03-01T06:59:59Z', false], ['2026-03-01T07:00:00Z', true],  // 11:59:59 / 12:00
    ['2026-03-01T09:59:59Z', true], ['2026-03-01T10:00:00Z', false],  // 14:59:59 / 15:00
  ])('LUNCH20 at %s is active: %s', (iso, active) => {
    const call = () => discountFor('LUNCH20', 100_000, new Date(iso));
    if (active) expect(call()).toBe(20_000);
    else expect(call).toThrow(new PricingError('PROMO_NOT_ACTIVE'));
  });
});

describe('priceOrder', () => {
  it('adds subtotal and fee, minus discount', () => {
    expect(priceOrder([biryani(2)], 2.5, 'WELCOME50', now))
      .toEqual({ subtotal: 90_000, deliveryFee: 9_900, discount: 25_000, total: 74_900 });
  });

  it.each([
    [[], 'EMPTY_CART'],
    [[biryani(0)], 'BAD_QUANTITY'],
    [[biryani(21)], 'BAD_QUANTITY'],
    [[{ menuItemId: 'raita', unitPrice: 8_000, quantity: 1 }], 'BELOW_MINIMUM'],
  ])('refuses %j with %s', (lines, code) => {
    expect(() => priceOrder(lines, 2, undefined, now)).toThrow(new PricingError(code as never));
  });

  it('never produces a negative total or a discount above the subtotal', () => {
    fc.assert(fc.property(
      fc.integer({ min: 1, max: 20 }), fc.integer({ min: 30_000, max: 500_000 }),
      fc.double({ min: 0, max: 15, noNaN: true }), fc.constantFrom(undefined, 'WELCOME50', 'LUNCH20'),
      (quantity, unitPrice, km, promo) => {
        const p = priceOrder([{ menuItemId: 'x', unitPrice, quantity }], km, promo, now);
        expect(p.discount).toBeLessThanOrEqual(p.subtotal);
        expect(p.total).toBe(p.subtotal + p.deliveryFee - p.discount);
        expect(p.total).toBeGreaterThanOrEqual(0);
      }));
  });
});
```

`toThrow(new PricingError('OUT_OF_AREA'))` checks the error's message, which is the code. The `as never` cast only satisfies the type checker for the table-driven case.

```typescript
// test/unit/order-status.test.ts
import { describe, it, expect } from 'vitest';
import { ORDER_STATUSES, canTransition, assertTransition, type OrderStatus } from '../../src/order-status';

const allowed = new Set([
  'PLACED>ACCEPTED', 'PLACED>CANCELLED', 'ACCEPTED>PREPARING', 'ACCEPTED>CANCELLED',
  'PREPARING>PICKED_UP', 'PICKED_UP>DELIVERED',
]);

// Every one of the 36 pairs, so a new transition cannot be added by accident.
const pairs = ORDER_STATUSES.flatMap((from) => ORDER_STATUSES.map((to): [OrderStatus, OrderStatus] => [from, to]));

describe('order status machine', () => {
  it.each(pairs)('%s -> %s', (from: OrderStatus, to: OrderStatus) => {
    expect(canTransition(from, to)).toBe(allowed.has(`${from}>${to}`));
  });

  it('explains illegal moves', () => {
    expect(() => assertTransition('DELIVERED', 'CANCELLED'))
      .toThrow('Cannot move an order from DELIVERED to CANCELLED');
  });
});
```

### Integration tests: the repository against real PostgreSQL

```typescript
// test/integration/order-repo.test.ts
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { OrderRepo, type NewOrder } from '../../src/order-repo';
import { InvalidTransitionError } from '../../src/order-status';
import { startDatabase } from '../support/db';

let db: Awaited<ReturnType<typeof startDatabase>>;
let repo: OrderRepo;

beforeAll(async () => { db = await startDatabase(); repo = new OrderRepo(db.pool); });
afterAll(async () => { await db.stop(); });
beforeEach(async () => { await db.reset(); });

const newOrder = (overrides: Partial<NewOrder> = {}): NewOrder => ({
  customerId: 'cust-1', restaurantId: 'kbh',
  lines: [{ menuItemId: 'biryani', unitPrice: 45_000, quantity: 2 }],
  price: { subtotal: 90_000, deliveryFee: 9_900, discount: 0, total: 99_900 },
  ...overrides,
});

describe('OrderRepo', () => {
  it('saves an order with its items and reads it back', async () => {
    const { order, created } = await repo.create(newOrder());
    expect(created).toBe(true);
    expect(await repo.findById(order.id)).toEqual(order);
    expect(order).toMatchObject({ status: 'PLACED', total: 99_900, items: [{ quantity: 2 }] });
  });

  it('rolls back the whole order when an item fails to insert', async () => {
    const dup = { menuItemId: 'raita', unitPrice: 8_000, quantity: 1 };
    await expect(repo.create(newOrder({ lines: [dup, dup] }))).rejects.toThrow(/duplicate key/);
    const { rows } = await db.pool.query('SELECT count(*)::int AS n FROM orders');
    expect(rows[0].n).toBe(0);                 // no order without items
  });

  it('creates one order when the same idempotency key arrives twice at once', async () => {
    const [a, b] = await Promise.all([
      repo.create(newOrder({ idempotencyKey: 'k-1' })),
      repo.create(newOrder({ idempotencyKey: 'k-1' })),
    ]);
    expect(a.order.id).toBe(b.order.id);
    expect([a.created, b.created].sort()).toEqual([false, true]);
  });

  it('lets only one of two conflicting status changes win', async () => {
    const { order } = await repo.create(newOrder());
    await repo.updateStatus(order.id, 'ACCEPTED');

    const results = await Promise.allSettled([
      repo.updateStatus(order.id, 'PREPARING'),
      repo.updateStatus(order.id, 'CANCELLED'),
    ]);

    expect(results.filter((r) => r.status === 'fulfilled')).toHaveLength(1);
    const failed = results.find((r) => r.status === 'rejected') as PromiseRejectedResult;
    expect(failed.reason).toBeInstanceOf(InvalidTransitionError);
  });
});
```

The last two tests are the reason this suite uses a real database. A fake repository would pass them whether or not the SQL had `ON CONFLICT` and `FOR UPDATE`. Here, deleting `FOR UPDATE` from the code makes the last test fail, which is exactly the bug it protects against: a rider picking up an order that the restaurant cancelled a moment earlier.

### API tests: supertest, a real database and fakes at the edges

```typescript
// test/integration/orders-api.test.ts
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import request from 'supertest';
import { createApp } from '../../src/app';
import { OrderRepo } from '../../src/order-repo';
import { startDatabase } from '../support/db';
import { FakeCatalog, anOrderRequest, at, spyNotifier } from '../support/fakes';

let db: Awaited<ReturnType<typeof startDatabase>>;
let catalog: FakeCatalog;
let notifier: ReturnType<typeof spyNotifier>;
let app: ReturnType<typeof createApp>;

beforeAll(async () => { db = await startDatabase(); });
afterAll(async () => { await db.stop(); });
beforeEach(async () => {
  await db.reset();
  catalog = new FakeCatalog();
  notifier = spyNotifier();
  app = createApp({ repo: new OrderRepo(db.pool), catalog, notifier, clock: at('2026-03-01T07:30:00Z') });
});

const asCustomer = (id = 'cust-1') => ({ 'x-customer-id': id });
const placeOrder = (body = anOrderRequest(), headers: Record<string, string> = asCustomer()) =>
  request(app).post('/orders').set(headers).send(body);

describe('POST /orders', () => {
  it('creates an order priced from the catalogue', async () => {
    const res = await placeOrder().expect(201);
    expect(res.body).toMatchObject({
      status: 'PLACED', subtotal: 90_000, deliveryFee: 9_900, discount: 0, total: 99_900,
    });
  });

  it('ignores a price sent by the client', async () => {
    const body = anOrderRequest({ items: [{ menuItemId: 'biryani', quantity: 2, unitPrice: 1 }] });
    const res = await placeOrder(body).expect(201);
    expect(res.body.subtotal).toBe(90_000);
  });

  it('applies the lunch deal during lunch hours', async () => {
    const res = await placeOrder(anOrderRequest({ promoCode: 'lunch20' })).expect(201);
    expect(res.body).toMatchObject({ discount: 18_000, total: 81_900 });
  });

  it.each([
    [{ restaurantId: 'kbh', items: [] }, 400, 'VALIDATION_FAILED'],
    [anOrderRequest({ items: [{ menuItemId: 'raita', quantity: 1 }] }), 422, 'BELOW_MINIMUM'],
    [anOrderRequest({ items: [{ menuItemId: 'pizza', quantity: 1 }] }), 422, 'UNKNOWN_ITEM'],
    [anOrderRequest({ promoCode: 'FREEFOOD' }), 422, 'UNKNOWN_PROMO'],
  ])('rejects %j with %i %s', async (body, status, error) => {
    const res = await placeOrder(body as ReturnType<typeof anOrderRequest>).expect(status);
    expect(res.body.error).toBe(error);
  });

  it('refuses addresses outside the delivery area', async () => {
    catalog.km = 22;
    const res = await placeOrder().expect(422);
    expect(res.body.error).toBe('OUT_OF_AREA');
  });

  it('replays the same order for a repeated Idempotency-Key', async () => {
    const headers = { ...asCustomer(), 'Idempotency-Key': 'tap-123' };
    const first = await placeOrder(anOrderRequest(), headers).expect(201);
    const second = await placeOrder(anOrderRequest(), headers).expect(200);
    expect(second.body.id).toBe(first.body.id);
  });
});

describe('GET /orders/:id', () => {
  it("hides another customer's order behind a 404", async () => {
    const { body: order } = await placeOrder().expect(201);
    await request(app).get(`/orders/${order.id}`).set(asCustomer('cust-1')).expect(200);
    await request(app).get(`/orders/${order.id}`).set(asCustomer('cust-2')).expect(404);
  });
});

describe('PATCH /orders/:id/status', () => {
  it('moves the order forward and notifies once', async () => {
    const { body: order } = await placeOrder().expect(201);
    const res = await request(app).patch(`/orders/${order.id}/status`)
      .set('x-role', 'restaurant').send({ status: 'ACCEPTED' }).expect(200);
    expect(res.body.status).toBe('ACCEPTED');
    expect(notifier.statusChanged).toHaveBeenCalledTimes(1);
    expect(notifier.statusChanged).toHaveBeenCalledWith(expect.objectContaining({ status: 'ACCEPTED' }));
  });

  it('refuses an illegal jump with 409 and does not notify', async () => {
    const { body: order } = await placeOrder().expect(201);
    const res = await request(app).patch(`/orders/${order.id}/status`)
      .set('x-role', 'rider').send({ status: 'DELIVERED' }).expect(409);
    expect(res.body).toEqual({ error: 'INVALID_TRANSITION', from: 'PLACED', to: 'DELIVERED' });
    expect(notifier.statusChanged).not.toHaveBeenCalled();
  });
});
```

Run the layers:

```bash
npm run test:unit      # about a second: pure rules, no Docker needed
npm run test:int       # starts PostgreSQL containers, then runs repository and API tests
npm run coverage       # everything, with the coverage thresholds from vitest.config.ts
```

### A load test

```javascript
// load/orders.k6.js
import http from 'k6/http';
import { check, sleep } from 'k6';

export const options = {
  scenarios: {
    dinner_rush: {
      executor: 'ramping-arrival-rate',   // requests per second, whatever the latency
      startRate: 5, timeUnit: '1s', preAllocatedVUs: 50, maxVUs: 200,
      stages: [{ target: 50, duration: '1m' }, { target: 50, duration: '2m' }, { target: 0, duration: '30s' }],
    },
  },
  thresholds: {
    http_req_failed: ['rate<0.01'],
    'http_req_duration{name:create}': ['p(95)<300'],
    'http_req_duration{name:read}': ['p(95)<150'],
  },
};

const BASE = __ENV.BASE_URL || 'http://localhost:3000';

export default function () {
  const headers = {
    'Content-Type': 'application/json',
    'x-customer-id': `load-${__VU}`,
    'Idempotency-Key': `${__VU}-${__ITER}`,
  };
  const body = JSON.stringify({ restaurantId: 'kbh', items: [{ menuItemId: 'biryani', quantity: 2 }] });
  const created = http.post(`${BASE}/orders`, body, { headers, tags: { name: 'create' } });
  check(created, { 'created 201': (r) => r.status === 201 });

  if (created.status === 201) {
    const read = http.get(`${BASE}/orders/${created.json('id')}`, { headers, tags: { name: 'read' } });
    check(read, { 'read 200': (r) => r.status === 200 });
  }
  sleep(0.5);
}
```

### The CI workflow

```yaml
# .github/workflows/test.yml
name: test
on: [push, pull_request]

jobs:
  test:
    runs-on: ubuntu-latest           # has Docker, so Testcontainers just works
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with: { node-version: 22, cache: npm }
      - run: npm ci
      - run: npm run typecheck
      - run: npm run test:unit
      - run: npm run coverage        # unit + integration, fails below the thresholds
      - uses: actions/upload-artifact@v4
        if: ${{ !cancelled() }}
        with: { name: coverage, path: coverage/ }
```

Run the k6 test against a local server (`npm run dev` with `DATABASE_URL` set) or a staging deployment with `k6 run -e BASE_URL=... load/orders.k6.js`, before big promotions or as a nightly job.

The finished suite follows the whole chapter. Pure rules sit at the bottom of the pyramid, with boundaries, table-driven cases and a property-based check. The SQL is tested against the real engine, including the concurrency cases a fake could never show. The API tests use real HTTP and a real database, with fakes only at the edges (the catalogue, the notifier and the clock), and they include the security cases: IDOR, client-sent prices and role checks. A load test turns "fast enough for the dinner rush" into thresholds. Every test creates its own data, the clock is fixed, and nothing depends on test order, so the suite is repeatable on any machine.

> **Tip:** Try mutation testing on this project with `npm init stryker@latest`. Then delete the `3.01` row from the delivery fee table and run Stryker again. A mutant that changes `Math.ceil` to `Math.floor` or `Math.round` should now survive. That is the fastest way to feel why boundary tests matter.

## Testing cheat sheet

| Task | TypeScript (Vitest / Jest) | Python (pytest) | Dart (Flutter) |
|---|---|---|---|
| Define a test | `it('...', () => {})` | `def test_x():` | `test('...', () {})` / `testWidgets` |
| Assert equal | `expect(a).toEqual(b)` | `assert a == b` | `expect(a, b)` |
| Expect an error | `expect(fn).toThrow('X')` | `with pytest.raises(X):` | `expect(fn, throwsA(isA<X>()))` |
| Async error | `await expect(p).rejects.toThrow()` | `with pytest.raises(X): await f()` | `expect(f(), throwsA(...))` |
| Many cases | `it.each([...])` | `@pytest.mark.parametrize` | a `for` loop over cases |
| Set-up / clean-up | `beforeEach` / `afterEach` | fixture with `yield` | `setUp` / `tearDown` |
| Mock function | `vi.fn()` / `jest.fn()` | `unittest.mock.Mock()` | `mocktail`: `class M extends Mock` |
| Patch | `vi.mock`, `vi.spyOn` | `monkeypatch.setattr` | override providers (Riverpod) |
| Fake time | `vi.useFakeTimers()` | inject a clock, `freezegun` | `fakeAsync`, `tester.pump(d)` |
| Coverage | `vitest run --coverage` | `pytest --cov=app` | `flutter test --coverage` |
| Run one test | `vitest run -t "name"` | `pytest -k name` | `flutter test --plain-name "name"` |

## Chapter summary

- A test is a repeatable, automatic check of behaviour. Tests give confidence to change code, fast feedback, living documentation, better design and protection against old bugs, but they can only show bugs, never prove their absence.
- The **test pyramid** puts most tests at the unit level and the **testing trophy** puts most effort into integration tests. Both keep end-to-end tests few. Choose by how much logic code has and how much it depends on other systems.
- Unit, integration, component, contract, end-to-end, smoke, regression, performance, load, security, accessibility and visual tests each answer a different question.
- Good tests follow arrange, act, assert, are fast, isolated and repeatable, test behaviour rather than internals, and use inputs chosen from equivalence classes, boundaries and unhappy paths.
- **Test doubles**: dummies fill parameters, stubs return answers, spies record calls, mocks check interactions and fakes are simple working versions. Mock only at boundaries you do not control.
- **TDD** is red, green, refactor. **BDD** describes behaviour in Given/When/Then.
- **Vitest** and **Jest** share matchers, async assertions, spies, module mocks, fake timers, snapshots and coverage. Vitest needs less set-up for TypeScript and ES modules.
- **React Testing Library** queries by role, label and text, with **user-event** for interactions and **MSW** for the network.
- **Playwright** auto-waits, uses role-based locators, fixtures and traces, and compares screenshots. It runs Chromium, Firefox and WebKit in parallel.
- **supertest** tests Node APIs in memory, Bruno and Postman collections share and smoke-test APIs, and **Pact** checks consumer-driven contracts between services.
- **pytest** uses plain `assert`, fixtures, `parametrize`, `monkeypatch` and `pytest-cov`. httpx's `AsyncClient` tests async FastAPI apps.
- Flutter has unit, widget, golden and `integration_test` tests.
- **Testcontainers** runs real databases for tests. **k6** turns load goals into thresholds.
- Property-based tests and fuzzing generate inputs. Mutation testing measures whether tests catch bugs. Coverage only shows what never ran.
- Fix flaky tests at the cause: time, randomness, shared state, races and real networks.
- In CI, run fast tests first, make them required and keep traces. For AI features, test the surrounding code with fakes and the model's quality with eval sets.

## Key terms

| Term | Simple meaning |
|---|---|
| Test runner | The program that finds, runs and reports tests |
| Assertion | A check that fails the test when it is false |
| Unit test | A test of one function or class with its dependencies replaced |
| Integration test | A test of real parts working together, such as code and a database |
| End-to-end test | A test of a whole user journey through the real interface |
| Regression test | A test that protects behaviour that already worked |
| Contract test | A test that two services still agree on requests and responses |
| Test double | Any stand-in object used in place of a real dependency |
| Stub / spy / mock / fake | Canned answers / records calls / checks calls / simple working version |
| Fixture | Prepared data or resources for a test, with clean-up |
| TDD | Writing a failing test first, then the code, then refactoring |
| BDD | Describing behaviour as Given/When/Then scenarios |
| Fake timers | Replacements for `setTimeout` and `Date` that you move forward by hand |
| Locator | Playwright's description of how to find an element, re-evaluated each time |
| Trace | A recording of a Playwright test run for debugging |
| Golden file | A saved image that a widget's rendering is compared with |
| Testcontainers | A library that runs real services in throwaway Docker containers for tests |
| Threshold | A k6 pass or fail rule, such as p95 under 300 ms |
| Percentile (p95) | The value that 95% of measurements are below |
| Property-based test | A test of a rule across many generated inputs |
| Mutation testing | Planting small bugs to see whether the tests catch them |
| Code coverage | The share of code that ran during the tests |
| Flaky test | A test that passes and fails on the same code |
| Eval set | Labelled examples used to score an AI model's answers |

## Exercises

1. Write Vitest tests for a `formatPhone` function that turns `03001234567`, `+923001234567` and `923001234567` into `+92 300 1234567`, and rejects anything else. Include at least three invalid inputs.
2. Take the delivery fee rule from section 38.6 and build it with TDD from an empty file. Commit after every red and every green step, and read the history afterwards.
3. Write the `Checkout` service from section 38.5 again, then write one test with a stub, one with a spy, one with a mock and one with a fake repository. Explain in a comment why each double was the right choice.
4. Write a function that retries a failing fetch three times with 1, 2 and 4 second waits. Test it with fake timers so the test runs in milliseconds.
5. Build a React `PromoCodeForm` that calls an API and shows "Code applied" or an error. Test the success, error and loading states with React Testing Library and MSW, using only role and label queries.
6. Set up Playwright for your portfolio site. Write a test for the contact form, add an axe accessibility check, and add one visual comparison for the home page. Make a test fail on purpose and open its trace.
7. Write a pytest suite for a FastAPI endpoint `POST /quotes` with `parametrize` for at least eight inputs, a `monkeypatch` of an environment variable and an httpx `AsyncClient` with a dependency override.
8. Write Flutter widget tests for a BloodBridge `DonorCard` that shows "Available" or "In cooldown until 12 May", and add a golden test for both states.
9. Write a Testcontainers test that proves a PostgreSQL unique index stops two donors registering with the same phone number, including when the two inserts run at the same time.
10. Write a Pact consumer test for a Flutter or web client of the NOX device API, generate the contract, and verify it against a small Express provider. Then rename a field on the provider and watch the verification fail.
11. Build the order API from section 38.22, run all its tests, then run Stryker on `src/pricing.ts` and add tests until the mutation score is above 90%.
12. Write a k6 test for the order API with a spike from 5 to 100 requests per second. Find the rate where p95 latency passes 300 ms, then add a database index or a connection pool change and measure again.

## Interview questions

> **Interview:** What is the test pyramid, and do you agree with it?

The test pyramid, described by Mike Cohn, says to have many fast unit tests, fewer integration or service tests and very few end-to-end UI tests, because each step up is slower, more fragile and more expensive to maintain, while each step down is faster and more precise. I agree with its main point, which is to keep end-to-end tests few and focused on critical journeys. I adjust the middle depending on the code: a backend full of business rules suits the pyramid, while a React front end often gets more value from the testing trophy's emphasis on integration-style component tests, because the bugs live in how pieces fit together. The real goal is the most confidence per minute of test time, so I look at where bugs actually occur in the project and put tests there.

> **Interview:** What is the difference between a mock, a stub and a fake?

They are all test doubles. A stub returns canned answers, such as a payment gateway that always approves, and the test then checks the result of the code under test. A mock is a double with expectations about how it is called, such as "charge was called once with Rs 999", so the test checks interactions. A fake is a simple working implementation, such as an in-memory repository backed by a map, which behaves realistically across several calls. I use stubs for queries, spies or mocks only for outgoing commands that matter, such as sending an SMS, and fakes for stateful dependencies. I avoid mocking my own modules, because tests that only verify calls break on every refactor and miss real bugs.

> **Interview:** How would you test code that depends on the current time?

I would not let the code read the real clock directly. I inject a clock, either a function that returns the current date or a small interface, so tests can pass a fixed time, as the order API does with its `clock` dependency. Where code uses `setTimeout` or `Date` internally, I use fake timers, such as `vi.useFakeTimers()` and `vi.setSystemTime()` in Vitest, and move time forward with `advanceTimersByTime`. I also make time zones explicit, for example by computing Pakistan time from UTC, because tests that depend on the machine's local time zone pass on a laptop and fail on a CI server. Then I test the boundaries, such as one second before and exactly at the start of a promotion window.

> **Interview:** How do you deal with flaky tests?

First I treat a flaky test as a real defect, because once people get used to pressing re-run they also start ignoring real failures. I reproduce it by running it many times in a loop, alone and with the rest of the suite, which usually shows whether the cause is order-dependence, timing or randomness. If I cannot fix it quickly, I quarantine it with a ticket so the main suite stays trusted. Common fixes are replacing fixed sleeps with web-first assertions or awaiting the real event, giving each test its own data, faking the clock, seeding random generators, sorting results or adding `ORDER BY`, and closing resources after tests. I allow retries in CI only to collect traces and I track every test that passed on retry, because a flaky test can also reveal a real race condition in the product.

> **Interview:** Does 100% code coverage mean the code is well tested?

No. Coverage only says which lines or branches ran while the tests ran. A test with no assertions can execute every line and reach 100%, and coverage says nothing about inputs that were never tried, such as boundaries. It is useful the other way round: it shows code that no test touches at all, and branch coverage in particular shows untested error paths. I set a realistic threshold on business code, usually around 80%, so it cannot drop, I read the uncovered lines in pull requests, and for critical modules I use mutation testing, which checks whether tests actually fail when the code is changed.

> **Interview:** How would you test a repository that uses PostgreSQL?

I would test it against a real PostgreSQL of the same major version as production, usually started with Testcontainers in a throwaway Docker container, and run the real migrations against it. Each test starts from a clean state by truncating tables or rolling back a transaction. I would test reading and writing, constraints such as unique keys and check constraints, transactions rolling back on failure, and concurrency cases such as two requests with the same idempotency key or two conflicting status updates, which need `ON CONFLICT` and `FOR UPDATE` to behave correctly. Mocking the database client or using SQLite would not catch wrong SQL, dialect differences or locking bugs, which are the main risks in a repository.

> **Interview:** What is contract testing, and when would you use it instead of end-to-end tests?

Contract testing checks that a consumer, such as a mobile app, and a provider, such as an API, agree on the requests and responses between them, without running them together. With Pact, the consumer's tests run against a mock provider and record the interactions they need into a contract file. The provider's pipeline replays those requests against the real service and checks that the responses match the recorded shapes. I would use it when several teams or apps depend on one API, because it catches a renamed or retyped field in the provider's own pull request, runs in seconds, and points at the exact interaction that broke. I would still keep a few end-to-end tests for the most important journeys, but contract tests replace most cross-service end-to-end tests.

> **Interview:** How do you test a feature that uses an LLM?

I split it into parts. The deterministic code around the model, such as building prompts, masking personal data, parsing and validating the model's JSON, timeouts and fallbacks, gets normal fast unit tests with a fake model client that can return good answers, broken JSON, refusals and errors. The output contract is enforced with a schema such as Zod or Pydantic, and tests check that invalid output is handled safely. The quality of the answers is measured with an evaluation set of real labelled examples, scored automatically when the prompt or model changes, with a threshold that fails the pipeline, as described in Volume 2, Chapter 9. I never call the real API in unit tests, because it is slow, costs money and gives different answers each time.

> **Interview:** Walk me through how you would test a food delivery order API.

I would start with unit tests for the pure rules: delivery fees with table-driven boundary cases, promo codes with a fixed clock at the edges of their time windows, the minimum order, and the order status machine with every from-to pair checked. A property-based test would check that totals always add up and are never negative. Then I would run integration tests against a real PostgreSQL in Testcontainers for the repository: saving and reading orders, rollback when an item fails, one order for a repeated idempotency key even under concurrency, and only one winner when two status changes race. API tests with supertest would cover validation errors, server-side pricing that ignores client prices, 401 and 403 cases, IDOR returning 404 and notifications sent only after valid transitions. Finally a k6 test would check latency thresholds for a dinner-rush load, and CI would run everything with coverage thresholds on every pull request.
