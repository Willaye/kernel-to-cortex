# Chapter 8: Anatomy of a Project: Files, Packages and Configuration

When you open a new project for the first time, most of what you see is not code. A fresh Next.js app has `package.json`, `tsconfig.json`, `eslint.config.mjs`, `next.config.ts`, `.gitignore`, `next-env.d.ts` and a `public/` folder before you have written a single component. A Flutter app has `pubspec.yaml`, `analysis_options.yaml`, an `android/` folder full of Gradle files and an `ios/` folder full of Xcode files. A FastAPI service has `pyproject.toml` and a hidden `.venv`. Many developers treat these files as noise and copy them from project to project without reading them.

That works until something breaks. "It works on my machine but not on the server." "`npm install` changed 400 packages." "`Cannot find module '@/lib/utils'`." "The production build uses the wrong API URL." "My `.env` file got pushed to GitHub." Every one of these is a configuration problem, and every one is solved in minutes by a developer who knows what each file does and how the files connect.

This chapter walks through a project's anatomy file by file and field by field. We start with `package.json`, the centre of every JavaScript and TypeScript project, then versions, lock files, `node_modules` and package managers. We cover the two JavaScript module systems, `tsconfig.json` in its current TypeScript 6 and 7 form, the quality tools (ESLint, Prettier, EditorConfig), the Git and environment files, Flutter's `pubspec.yaml` and Python's `pyproject.toml`. Then we look at typical folder structures for each part of your stack, monorepos, and what a build actually does. Real examples come from your own portfolio repository and from projects freshly generated with the current `create-next-app`, Nest CLI and `flutter create`.

**What you will learn in this chapter**

- Why projects have structure, and the three kinds of files every project contains
- Every important field of `package.json`, including `type`, `exports`, scripts and lifecycle hooks, and the four kinds of dependencies
- Semantic versioning and what `^`, `~` and other ranges really allow
- Lock files, `npm install` vs `npm ci`, and what to commit
- How `node_modules` is laid out and how Node.js finds a package
- npm vs pnpm vs Yarn vs Bun
- CommonJS vs ES modules, and how Node.js decides which one a file uses
- `tsconfig.json` field by field, including the TypeScript 6 and 7 changes
- ESLint, Prettier and EditorConfig; `.gitignore` and `.gitattributes`; the `.env` family; `.nvmrc`, `README` and `LICENSE`
- `pubspec.yaml`, `analysis_options.yaml` and the Flutter project tree
- `requirements.txt`, `pyproject.toml`, `.venv` and `uv` for Python
- Folder structures for Next.js, NestJS, Flutter and FastAPI
- Monorepos with workspaces and Turborepo
- How a build turns source into output, source maps, and build-time vs runtime configuration

> **Analogy:** Throughout this chapter, think of a project as **a house**. `package.json` (or `pubspec.yaml`, or `pyproject.toml`) is the **information sheet by the front door**: who the house belongs to, which utilities are connected, and what each switch on the wall does. The **lock file** is the exact receipt for every item the builders bought. `node_modules` is the **store room** full of those items. `tsconfig.json`, `eslint.config.mjs` and friends are the **instruction manuals** for the appliances. `.env` is the **key safe**, and `.gitignore` is the list of things the movers must never pack.

## 8.1 Why projects have structure

> **The problem it solved:** In the early days of the web, a JavaScript "project" was a few `.js` files and a list of `<script>` tags in the right order, and libraries were downloaded by hand from websites and copied into a `lib/` folder. Nobody could tell which version of jQuery a project used, two libraries could overwrite each other's global variables, and setting up a colleague's project meant copying folders on a USB drive. **npm** (2010, created by Isaac Z. Schlueter) gave Node.js projects a standard description file, `package.json`, and a public registry to install from. Frameworks such as Ruby on Rails had already popularised **convention over configuration**: if every project puts things in the same places with the same names, tools and people can find them without being told. Modern stacks combine both ideas.

Every project, in every language, contains three kinds of files:

| Kind | What it is | Examples | Commit to Git? |
|---|---|---|---|
| **Source** | Code and assets you write | `src/`, `lib/`, `app/`, `test/`, `public/` | Yes |
| **Configuration** | Instructions for tools | `package.json`, `tsconfig.json`, `pubspec.yaml`, `.gitignore` | Yes (except secrets) |
| **Generated** | Produced by tools from the other two | `node_modules/`, `dist/`, `.next/`, `build/`, `.dart_tool/`, `.venv/`, `__pycache__/` | **No**: they can always be recreated |

> **Key idea:** If a file can be recreated with one command (`npm ci`, `npm run build`, `flutter pub get`), it does not belong in Git. If it cannot be recreated (your code, your configuration, your lock file), it must be in Git. Almost every "messy repository" problem is a violation of this rule.

Most configuration lives at the **project root**, the top folder of the project, because tools look there first. When you run `npx tsc`, TypeScript looks for `tsconfig.json` in the current folder and then in each parent folder. When you run `npm run dev`, npm looks for the nearest `package.json` above you. This is why running a command from the wrong folder gives strange errors.

> **In one line:** A project is source you write, configuration that tells tools what to do, and generated output that should never be committed.

## 8.2 package.json: the centre of a JavaScript project

`package.json` is a JSON file at the root of every Node.js, Next.js, NestJS and React project. It describes the project and is read by npm (to install packages and run scripts), by Node.js (to decide how to load files), by bundlers, by TypeScript and by deployment platforms such as Vercel.

Create one with:

```bash
npm init -y          # creates package.json with default values (-y = yes to everything)
npm pkg get name     # read a field
npm pkg set engines.node=">=20.19"   # set a field without opening the file
```

Here is the real `package.json` from your portfolio repository:

```json
{
  "name": "willaye-haider-studio",
  "version": "1.0.0",
  "private": true,
  "type": "module",
  "scripts": {
    "dev": "next dev",
    "build": "next build",
    "start": "next start",
    "lint": "eslint .",
    "format": "prettier --write .",
    "typecheck": "tsc --noEmit",
    "test": "vitest run",
    "test:e2e": "playwright test"
  },
  "dependencies": {
    "next": "15.5.28",
    "react": "19.2.0",
    "react-dom": "19.2.0",
    "zod": "4.1.12"
  },
  "devDependencies": {
    "@playwright/test": "1.56.1",
    "@tailwindcss/postcss": "4.1.16",
    "@types/node": "22.18.12",
    "@types/react": "19.2.2",
    "eslint": "9.38.0",
    "prettier": "3.6.2",
    "tailwindcss": "4.1.16",
    "typescript": "5.9.3",
    "vitest": "3.2.4"
  }
}
```

(A few devDependencies are left out to save space.) Notice that every version is **exact**, with no `^`. That is a deliberate choice for an application, explained in section 8.3.

### The identity fields

| Field | Meaning | Rules and notes |
|---|---|---|
| `name` | The package's name | Lowercase, no spaces, URL-safe, at most 214 characters. Scoped names look like `@bloodbridge/shared`. Only matters for the registry if you publish. |
| `version` | The package's own version | Must be valid **semver** (`1.0.0`). Change it with `npm version patch\|minor\|major`, which also creates a Git tag. |
| `private` | `true` refuses `npm publish` | Set it on every app. It prevents leaking a private codebase to the public registry by accident. |
| `description`, `keywords`, `author`, `license`, `repository`, `homepage` | Information for humans and the registry | `license` should be an SPDX identifier such as `"MIT"` or `"UNLICENSED"` for private code. |

### `type`: how Node.js reads your `.js` files

`"type": "module"` tells Node.js that `.js` files in this package are **ES modules** (`import`/`export`). Without it, or with `"type": "commonjs"`, `.js` files are **CommonJS** (`require`/`module.exports`). Section 8.7 explains both systems. Your portfolio uses `"module"`, and so does a fresh NestJS 12 project. Recent versions of `npm init -y` write `"type": "commonjs"`, so check this field in every new project.

### Entry points: `main`, `exports`, `types` and `bin`

These fields matter for **libraries** (packages other code imports). For a Next.js app or a NestJS API that nobody imports, you can ignore them.

```json
{
  "name": "@bloodbridge/geo",
  "version": "2.1.0",
  "type": "module",
  "main": "./dist/index.cjs",
  "types": "./dist/index.d.ts",
  "exports": {
    ".": {
      "types": "./dist/index.d.ts",
      "import": "./dist/index.js",
      "require": "./dist/index.cjs"
    },
    "./haversine": "./dist/haversine.js",
    "./package.json": "./package.json"
  },
  "files": ["dist"],
  "bin": { "bb-geo": "./dist/cli.js" }
}
```

| Field | Meaning |
|---|---|
| `main` | The old single entry point, used when `exports` is missing or by old tools |
| `exports` | The modern, strict map of **what may be imported**. `"."` is `import "@bloodbridge/geo"`; `"./haversine"` is `import "@bloodbridge/geo/haversine"`. Anything not listed cannot be imported. |
| Conditions (`types`, `import`, `require`, `default`) | Choose a file depending on who is asking: TypeScript, an ES module, or CommonJS. They are checked in order, so `types` goes first. |
| `types` | The TypeScript declaration file (`.d.ts`) for tools that ignore `exports` |
| `files` | Which files go into the published package. Everything else (tests, source, configs) stays out. |
| `bin` | Commands the package installs. After `npm i`, `npx bb-geo` runs `dist/cli.js`. |

```javascript
// With the exports map above:
import { name } from "@bloodbridge/geo";          // ✅ resolves to dist/index.js
import { km } from "@bloodbridge/geo/haversine";  // ✅ listed in exports
import "@bloodbridge/geo/dist/internal.js";       // ❌ ERR_PACKAGE_PATH_NOT_EXPORTED
```

> **Difference:** **`main` vs `exports`.** `main` names one entry file and lets anyone import any file inside the package by its path. `exports` names every public entry point explicitly, can serve different files to `import` and `require`, and blocks everything else. Use `exports` for new libraries and keep `main` only for old tools. When an import fails with `ERR_PACKAGE_PATH_NOT_EXPORTED`, you are importing a path the package author did not export.

### Scripts

`scripts` maps short names to shell commands. `npm run <name>` runs them.

```bash
npm run dev           # runs "next dev"
npm run build
npm test              # "test", "start", "stop" and "restart" work without "run"
npm start
npm run              # lists every script
```

Three details make scripts more powerful than they look:

1. **`node_modules/.bin` is on the PATH.** Inside a script, `next`, `eslint`, `tsc` and `vitest` refer to the copies installed in this project (Chapter 1, section 1.13). You never need global installs.
2. **Arguments after `--` are passed through.** `npm run test -- --watch` runs `vitest run --watch`.
3. **Scripts can call scripts.** `"check": "npm run lint && npm run typecheck && npm test"` stops at the first failure because of `&&` (Chapter 3).

### Lifecycle hooks: `pre` and `post`

If a script named `prebuild` exists, `npm run build` runs it first; if `postbuild` exists, it runs afterwards. This works for any script name.

```json
{
  "scripts": {
    "prebuild": "echo '1. prebuild: clean dist'",
    "build": "echo '2. build: compile'",
    "postbuild": "echo '3. postbuild: copy assets'"
  }
}
```

```text
$ npm run build --silent
1. prebuild: clean dist
2. build: compile
3. postbuild: copy assets
```

npm also runs a few special lifecycle scripts automatically:

| Script | When npm runs it | Typical use |
|---|---|---|
| `preinstall`, `install`, `postinstall` | When **this** package is installed, including as a dependency of someone else | Compiling native add-ons; Prisma uses `postinstall` to run `prisma generate` |
| `prepare` | After `npm install` in the project itself, and before `npm publish` | Setting up Git hooks (Husky), building a library |
| `prepublishOnly` | Only before `npm publish` | Running tests before a release |

> **Warning:** Install scripts (`preinstall`, `install`, `postinstall`) of **every dependency** run on your machine with your permissions during `npm install`. Several real supply-chain attacks have hidden malware in a `postinstall` script of a popular package. pnpm (since version 10) and Bun do not run dependencies' install scripts unless you approve the package, and npm supports `npm install --ignore-scripts`. Keep dependencies few, and review new ones before adding them.

> **Common mistake:** Writing scripts that only work in your shell, such as `"clean": "rm -rf dist"` or `"start": "NODE_ENV=production node dist/main.js"`. They fail on Windows, where `rm` and inline variables do not exist in `cmd.exe`. Use cross-platform tools (`rimraf dist`, or `node --env-file=.env.production`), or develop inside WSL (Chapter 3).

### The four kinds of dependencies

| Field | Installed when | Use it for | Example |
|---|---|---|---|
| `dependencies` | Always | Code your app needs **at runtime** | `next`, `react`, `@nestjs/core`, `zod`, `@prisma/client` |
| `devDependencies` | During development and builds, not with `npm ci --omit=dev` | Tools needed only to build, test or lint | `typescript`, `eslint`, `vitest`, `prisma` (CLI), `@types/*` |
| `peerDependencies` | Not installed by the package itself; the **host project** must provide it (npm 7+ installs missing peers automatically) | Plugins that must share **one** copy of a library with the app | A React component library declares `"react": "^19"` as a peer |
| `optionalDependencies` | Attempted; install continues if it fails | Platform-specific extras | Native binaries for one operating system |

```bash
npm install zod                 # adds to dependencies
npm install -D vitest           # adds to devDependencies (-D = --save-dev)
npm install -E next@15.5.28     # exact version, no ^ (-E = --save-exact)
npm uninstall axios             # removes it from package.json and node_modules
npm ci --omit=dev               # production install: skip devDependencies
```

> **Difference:** **dependencies vs devDependencies.** Put a package in `dependencies` if the **running** app imports it; put it in `devDependencies` if only the **build, tests or editor** need it. For a Next.js app deployed to Vercel the split matters less, because Vercel installs everything to build. For a NestJS Docker image it matters a lot: the final image runs `npm ci --omit=dev`, so a runtime package wrongly placed in devDependencies crashes the container with `Cannot find module`, and a test tool wrongly placed in dependencies makes the image bigger and gives attackers more code to exploit.

> **Difference:** **dependencies vs peerDependencies.** A normal dependency gets its own copy, chosen by the package. A peer dependency says "I work with whatever copy the app already has, as long as it matches this range". React must exist only once in an app; if a UI library brought its own React, hooks would break with the error "Invalid hook call". That is why libraries list React as a peer.

### `engines` and `packageManager`

```json
{
  "engines": { "node": ">=20.19" },
  "packageManager": "pnpm@10.18.0"
}
```

`engines` declares which Node.js versions the project supports. npm only warns by default (set `engine-strict=true` in `.npmrc` to make it an error), but hosting platforms such as Vercel read it to choose a Node.js version. `packageManager` records which package manager and version the project uses. **Corepack**, a tool that ships with Node.js 24 and earlier, reads this field and runs the right version for you (`corepack enable`). (The version above is an example; use your own.)

### `workspaces` and `overrides`

`workspaces` turns one repository into several packages that can depend on each other (section 8.14). `overrides` forces a specific version of a package **anywhere** in the dependency tree, which is how you patch a vulnerable sub-dependency before its parent package updates.

```json
{
  "workspaces": ["apps/*", "packages/*"],
  "overrides": {
    "cookie": "0.7.2",
    "socket.io-client": { "ws": "8.18.0" }
  }
}
```

The first override replaces every copy of `cookie`; the second only replaces `ws` inside `socket.io-client`. Yarn calls this field `resolutions`, and pnpm reads it from `pnpm.overrides` or `pnpm-workspace.yaml`. (The versions are illustrative.)

> **In one line:** `package.json` names the project, says how Node.js should read its files, lists what it depends on in four categories, and defines the commands everyone runs.

> **From the past:** In October 2021 an attacker took over the npm account of the maintainer of **ua-parser-js**, a small library that reads browser names from user-agent strings and was downloaded millions of times a week. The attacker published new versions with a `preinstall` script that downloaded a cryptocurrency miner and, on Windows, a password-stealing program. Nobody had to import or run the library; `npm install` alone ran the script. The maintainer noticed within hours and published clean versions, and npm removed the bad ones, but any machine or CI server that installed during that window had to be treated as compromised. This is the risk the lifecycle-script warning above describes, and why account security for maintainers and caution with install scripts now matter so much.

## 8.3 Semantic versioning and version ranges

> **The problem it solved:** Before version numbers had agreed meanings, upgrading a library from 2.3 to 2.4 might add a feature or might delete half of its API; you only found out by reading the code or watching your app break. In 2010 **Tom Preston-Werner**, a co-founder of GitHub, wrote the **Semantic Versioning** specification, which gives each part of a version number a promise. npm adopted it, and so did Dart's pub and most other ecosystems.

A semantic version has three numbers: **MAJOR.MINOR.PATCH**.

```text
          4 . 1 . 12
          │   │   └── PATCH: bug fixes only, nothing else changes
          │   └────── MINOR: new features, old code keeps working
          └────────── MAJOR: breaking changes, you may have to edit your code

Optional extras:  5.0.0-beta.2   (pre-release)   1.0.0+build.7  (build metadata)
```

| Change | Example | Your code after upgrading |
|---|---|---|
| Patch | 4.1.12 → 4.1.13 | Should work unchanged |
| Minor | 4.1.13 → 4.2.0 | Should work unchanged; new features available |
| Major | 4.2.0 → 5.0.0 | May break; read the migration guide |

Versions below **1.0.0** are special: the specification says anything may change at any time, and in practice the **minor** number acts as the "major" (0.4 → 0.5 may break).

### Ranges in package.json

A version in `package.json` is a **range**: the set of versions npm may install. These results were checked with the `semver` package that npm itself uses.

| Range | Means | Allows | Rejects |
|---|---|---|---|
| `1.4.2` | Exactly this | 1.4.2 | everything else |
| `^1.4.2` | Compatible: same major | 1.4.2, 1.9.0 | 2.0.0, 1.4.1 |
| `~1.4.2` | Approximately: same minor | 1.4.2, 1.4.9 | 1.5.0 |
| `^0.4.2` | Below 1.0, `^` locks the minor | 0.4.2, 0.4.9 | 0.5.0 |
| `^0.0.3` | Below 0.1, `^` locks everything | 0.0.3 | 0.0.4 |
| `>=18.18 <23` | An explicit range | 20.1.0, 22.9.0 | 18.17.0, 23.0.0 |
| `^20.19.0 \|\| >=22.12.0` | Either range | 20.19.0, 22.12.0, 24.0.0 | 20.18.0, 22.11.0 |
| `*` or `latest` | Anything | everything | nothing (dangerous) |

```bash
npx semver -r "^1.4.2" 1.4.2 1.9.0 2.0.0   # prints the versions the range accepts
npm view next versions --json            # every published version of a package
npm view next version                    # the latest one
```

`npm install <pkg>` writes `^` plus the latest version by default. That is why the freshly generated Next.js 16 project has `"typescript": "^5"` and `"eslint": "^9"`: any 5.x TypeScript or 9.x ESLint is allowed, but not TypeScript 7 or ESLint 10, even though both have been released.

> **Difference:** **`^` (caret) vs `~` (tilde).** The caret accepts new minor and patch releases (`^4.1.0` takes 4.9.3), trusting that authors follow semver. The tilde accepts only patch releases (`~4.1.0` takes 4.1.9 but not 4.2.0). Use `^` for libraries you publish, so users can share one copy. For applications, many teams pin **exact** versions, as your portfolio does, and let a bot such as Dependabot (Chapter 34) open a pull request for each update.

> **Common mistake:** Trusting that a minor or patch update can never break anything. Semver is a promise made by humans, and humans make mistakes. A "patch" can change behaviour you relied on. The lock file (next section) is what protects you: nothing changes until you deliberately update and run your tests.

> **In one line:** MAJOR.MINOR.PATCH says how risky an upgrade is; `^` allows minors, `~` allows only patches, and below 1.0 everything is stricter.

> **From the past:** In January 2022 **Marak Squires**, the author of the popular npm packages **colors** and **faker**, deliberately broke them in protest at large companies using open-source work without paying for it. A new release of colors printed an endless stream of garbage text instead of doing its job, and faker was replaced by an almost empty package. Projects whose `^` ranges allowed the new colors release, and that installed without a lock file, picked it up automatically and broke. Semantic versioning is a promise made by a person, and nothing forces that person to keep it. The defence is the subject of the next section: a committed lock file and `npm ci`, so that an upgrade only happens when you choose it.

## 8.4 Lock files and installing

A range like `^19.2.0` could mean 19.2.0 today and 19.4.1 next month. If two developers install a month apart, they get different code. A **lock file** records the **exact** version, download URL and integrity hash of every package in the whole tree, including the dependencies of your dependencies (often hundreds).

| Package manager | Lock file |
|---|---|
| npm | `package-lock.json` |
| pnpm | `pnpm-lock.yaml` |
| Yarn | `yarn.lock` |
| Bun | `bun.lock` |
| Dart / Flutter | `pubspec.lock` |
| Python (uv) | `uv.lock` |

```json
{
  "packages": {
    "node_modules/zod": {
      "version": "4.1.12",
      "resolved": "https://registry.npmjs.org/zod/-/zod-4.1.12.tgz",
      "integrity": "sha512-...",
      "license": "MIT"
    }
  }
}
```

(This is one entry from `package-lock.json`, shortened.)

The `integrity` field is a cryptographic hash of the downloaded file. If anyone tampers with the package on the way, the hash does not match and the install fails.

### The installing commands

| Command | What it does | Use it |
|---|---|---|
| `npm install` | Installs from `package.json`; uses the lock file when it fits, and **updates** the lock file if `package.json` changed | On your machine, after changing dependencies |
| `npm install <pkg>` | Adds a package and updates both files | Adding a dependency |
| `npm ci` | Deletes `node_modules` and installs **exactly** the lock file; fails if the lock file and `package.json` disagree; never writes the lock file | CI pipelines, Docker builds, fresh clones |
| `npm update` | Moves packages to the newest versions their ranges allow, and updates the lock file | Planned upgrades, followed by tests |
| `npm outdated` | Shows current, wanted (in range) and latest versions | Before planning upgrades |
| `npm audit` | Checks installed versions against known vulnerabilities | Regularly, and in CI |
| `npm ls zod` / `npm explain zod` | Shows where a package sits in the tree and who requires it | Debugging duplicates |

> **Difference:** **`npm install` vs `npm ci`.** `npm install` is for developers changing dependencies: it may resolve new versions and rewrite `package-lock.json`. `npm ci` is for machines reproducing an install: it uses the lock file exactly, starts from an empty `node_modules`, and fails loudly instead of changing anything. If a build passes locally but fails in CI, run `npm ci` locally first to get the same tree CI gets.

> **Common mistake:** Adding `package-lock.json` to `.gitignore`, or deleting it "to fix" an install problem. Without it, every machine resolves versions on its own, and production may run untested code. Always commit the lock file for applications. If it is truly corrupted, delete `node_modules` and the lock file together, run `npm install`, run your tests, and commit the new lock file as its own change.

> **Common mistake:** Mixing package managers in one project, for example running `npm install` in a project that uses pnpm. You get two lock files that disagree, and different developers end up with different trees. Pick one manager, record it in `packageManager`, and delete any stray lock file from the others.

> **Real-world example:** An online store like Daraz could run its checkout service on twenty servers, built at different times. Without a lock file, a server built on Monday and one built on Friday could install different patch versions of the same payment library, and a bug might appear on only some servers. With `package-lock.json` committed and `npm ci` in the build, every server installs exactly the same tree.

> **In one line:** The range says what is acceptable, the lock file says exactly what was installed, and `npm ci` reproduces it on every machine.

> **From the past:** In October 2016 **Facebook**, working with Google and other companies, released **Yarn**, a new client for the npm registry. At the time, npm did not write a lock file by default, so two developers running `npm install` a week apart could get different versions of deep dependencies, and "works on my machine" bugs were common at Facebook's scale. Yarn wrote a `yarn.lock` file automatically on every install and installed packages in parallel, which made it both reproducible and fast. Developers moved to it quickly. In 2017 npm 5 answered with `package-lock.json`, created by default. Competition between tools is how the lock file became a normal part of every JavaScript project.

## 8.5 node_modules and module resolution

### What is inside node_modules

`node_modules` holds every installed package. npm (since version 3) **hoists** packages: it puts as many as possible directly in the top-level `node_modules` folder, so that shared dependencies are stored once. When two packages need incompatible versions of the same dependency, one version goes at the top and the other is **nested** inside the package that needs it.

```text
node_modules/
├── .bin/                    commands: next, tsc, eslint, vitest (links)
├── next/
├── react/
├── zod/
├── debug/                   version 4.x, hoisted: shared by most packages
└── some-old-tool/
    └── node_modules/
        └── debug/           version 2.x, nested: only some-old-tool sees this
```

`node_modules` is large (a fresh Next.js app is a few hundred megabytes) and changes with every install. It is **generated**: never edit files inside it and never commit it.

### How Node.js finds a package

When your code says `import x from "zod"` (a **bare specifier**, with no `./` or `/`), Node.js searches upwards (Chapter 1):

```text
/home/willaye/Desktop/Portfolio/src/lib/whatsapp.ts imports "zod"

1. /home/willaye/Desktop/Portfolio/src/lib/node_modules/zod     not found
2. /home/willaye/Desktop/Portfolio/src/node_modules/zod         not found
3. /home/willaye/Desktop/Portfolio/node_modules/zod             found
4. read node_modules/zod/package.json
5. use "exports" (or "main") to choose the entry file
```

Relative specifiers (`./site`, `../lib/rng`) skip all of this and point to a file directly. Path aliases such as `@/content/site` are neither: they are a TypeScript and bundler feature that must be configured (section 8.8).

> **Warning:** Hoisting makes **phantom dependencies** possible: your code imports a package that you never listed in `package.json`, and it works only because some other package pulled it in and npm hoisted it to the top. One day that other package drops it, and your app breaks after an unrelated update. If you import something, list it in `package.json`. pnpm's stricter layout (next section) turns phantom imports into immediate errors, which is one reason teams adopt it.

> **Tip:** When the same library appears in two versions and you see odd bugs (two copies of React, or Prisma Client "not generated"), run `npm ls react` to see every copy and who requires it, then `npm dedupe` or an override to collapse them to one.

> **In one line:** `node_modules` is a generated, hoisted store of packages, and Node.js finds a bare import by walking up the folders until it finds a matching `node_modules/<name>`.

## 8.6 npm vs pnpm vs Yarn vs Bun

All four read the same `package.json` and install from the same npm registry. They differ in speed, disk use, strictness and extra features.

| | **npm** | **pnpm** | **Yarn** (Berry, v2+) | **Bun** |
|---|---|---|---|---|
| Comes with | Node.js | Install separately or via Corepack | Corepack | Is its own runtime |
| `node_modules` layout | Flat, hoisted | Symlinks into a global **content-addressable store**: each version stored once on disk | Plug'n'Play (no `node_modules`) or a `node_modules` mode | Hoisted by default; an isolated, pnpm-like mode is available |
| Disk use across projects | One full copy per project | Shared store, hard-linked | Cache, zero-installs possible | One copy per project, global cache |
| Phantom dependencies | Allowed | Blocked by default | Blocked in PnP mode | Allowed in the hoisted layout |
| Dependency install scripts | Run by default | Blocked until approved (v10+) | Run by default | Blocked unless trusted |
| Workspaces | Yes | Yes, very strong | Yes | Yes |
| Lock file | `package-lock.json` | `pnpm-lock.yaml` | `yarn.lock` | `bun.lock` |

| Task | npm | pnpm | Yarn | Bun |
|---|---|---|---|---|
| Install everything | `npm install` | `pnpm install` | `yarn` | `bun install` |
| Reproducible install | `npm ci` | `pnpm install --frozen-lockfile` | `yarn install --immutable` | `bun install --frozen-lockfile` |
| Add a package | `npm i zod` | `pnpm add zod` | `yarn add zod` | `bun add zod` |
| Add a dev package | `npm i -D vitest` | `pnpm add -D vitest` | `yarn add -D vitest` | `bun add -d vitest` |
| Run a script | `npm run dev` | `pnpm dev` | `yarn dev` | `bun run dev` |
| Run a package binary | `npx prisma` | `pnpm dlx prisma` / `pnpm exec prisma` | `yarn dlx prisma` | `bunx prisma` |

> **Difference:** **npm vs pnpm.** npm is always available and is the safest default for small projects and tutorials. pnpm installs faster, saves a lot of disk space by storing each package version once on your machine, refuses phantom imports, and blocks unknown install scripts, which makes it popular for monorepos and larger teams. Both use the same registry, so switching is mostly a matter of deleting `package-lock.json`, running `pnpm import` and committing `pnpm-lock.yaml`.

> **Difference:** **`npx` vs `npm run`.** `npm run lint` runs a script **defined in `package.json`**. `npx eslint .` runs a **package's binary** directly: the local copy if installed, otherwise it downloads it temporarily. Use scripts for commands the team runs often, so everyone runs them the same way, and `npx` for one-off tools such as `npx create-next-app@latest` or `npx prisma studio`.

> **In one line:** npm is the default, pnpm is faster and stricter with a shared store, Yarn offers Plug'n'Play, and Bun is a whole runtime with a fast installer; pick one per project and stick to it.

> **Looking ahead:** After years of supply-chain attacks through the npm registry, package managers have started to change their defaults. pnpm and Bun already refuse to run dependencies' install scripts unless you approve them, and npm now supports publishing with provenance, which links a package to the source code and CI run that built it. Expect more of this: stricter defaults, signed and traceable packages, and options to avoid versions published only hours ago. Expect registries to push maintainers further toward strong login methods and publishing from CI instead of laptops. What to learn now: commit your lock file, install with the reproducible command for your tool, read the approval prompts instead of clicking through them, and check who maintains a package before you add it.

## 8.7 CommonJS vs ES modules

> **The problem it solved:** JavaScript had no module system at all for its first fifteen years: every script shared one global scope. When Node.js appeared in 2009, it adopted **CommonJS**, a community convention using `require()` and `module.exports`, which loads files synchronously from disk. Browsers could not use it, because loading files synchronously over a network would freeze the page. In 2015 the language itself gained **ES modules** (ECMAScript 2015): `import` and `export` keywords that tools can analyse before running the code. Browsers support them natively, and Node.js has supported them without flags since version 12. For years, the two systems lived side by side, and their interaction caused countless errors. The ecosystem has now moved firmly to ES modules.

```javascript
// CommonJS (.cjs, or .js without "type": "module")
const { z } = require("zod");               // runs when this line executes
const config = require("./config.json");
function haversineKm(a, b) { /* ... */ }
module.exports = { haversineKm };           // what other files receive
console.log(__dirname, __filename);         // folder and path of this file
```

```javascript
// ES module (.mjs, or .js with "type": "module")
import { z } from "zod";                    // hoisted: resolved before any code runs
import config from "./config.json" with { type: "json" };   // import attributes
export function haversineKm(a, b) { /* ... */ }
console.log(import.meta.dirname, import.meta.filename);      // Node 20.11+
const { default: heavy } = await import("./heavy.js");       // dynamic import, top-level await
```

### How Node.js decides

| File | Treated as |
|---|---|
| `.mjs` | Always an ES module |
| `.cjs` | Always CommonJS |
| `.js` with `"type": "module"` in the nearest `package.json` | ES module |
| `.js` with `"type": "commonjs"` or no `type` field | CommonJS (Node.js may detect ES syntax and retry, with a warning) |

### Interoperability

- An ES module can `import` a CommonJS file. `module.exports` becomes the **default** export, and Node.js tries to expose named exports too.
- CommonJS can `require()` an ES module in current Node.js (enabled by default from 22.12 and 20.19), as long as the ES module does not use top-level `await`. On older versions you had to use `await import()`, which is why the error `ERR_REQUIRE_ESM` is so common in older answers online.
- In ES modules, **relative imports need the file extension** when Node.js runs them directly: `import { AppModule } from "./app.module.js"`. You write `.js` even in a `.ts` file, because that is the name of the compiled output. A fresh NestJS 12 project does exactly this. Bundlers (Next.js, Vite) do not need extensions.

> **Difference:** **CommonJS vs ES modules.** CommonJS uses `require` and `module.exports`, loads synchronously when the line runs, and provides `__dirname`; it is Node.js-only. ES modules use `import` and `export`, are resolved before the code runs (which lets bundlers remove unused code, called **tree shaking**), support top-level `await` and `import.meta`, and work in browsers and Node.js alike. New projects should be ES modules: set `"type": "module"`, and in TypeScript use `"module": "nodenext"` for Node.js or `"module": "esnext"` with `"moduleResolution": "bundler"` for bundled apps.

> **Common mistake:** Using `__dirname` in an ES module and getting `ReferenceError: __dirname is not defined in ES module scope`. Use `import.meta.dirname`, or `fileURLToPath(new URL(".", import.meta.url))` as your portfolio's `next.config.ts` and `vitest.config.ts` do, which also works on older Node.js versions.

> **In one line:** CommonJS is Node's original `require` system; ES modules are the language standard with `import`, and `"type"` plus the file extension decide which one Node.js uses.

## 8.8 tsconfig.json field by field

`tsconfig.json` tells the TypeScript compiler (`tsc`) and your editor **which files** belong to the project, **how strictly** to check them and **what JavaScript** to produce. VS Code reads it to give you red underlines and autocompletion, so a wrong `tsconfig.json` shows up as strange editor errors even if you never run `tsc`.

> **The problem it solved:** Early TypeScript projects passed long lists of command-line flags to `tsc`, and every developer and build script had to repeat them exactly. `tsconfig.json` put the flags in one committed file that the compiler, editors and other tools all read. Over the years TypeScript collected many options for environments that no longer matter (ES5 browsers, AMD loaders). **TypeScript 6.0** (2026) changed several defaults and deprecated the legacy options, and **TypeScript 7.0**, the compiler rewritten in Go for much faster builds, removed them. Older tutorials online still show options that are now errors.

```bash
npm install -D typescript @types/node
npx tsc --init          # writes a commented tsconfig.json with recommended options
npx tsc                 # compile using tsconfig.json
npx tsc --noEmit        # type-check only (what "typecheck" scripts do)
npx tsc --showConfig    # print the final configuration after defaults and "extends"
npx tsc -w              # watch mode: recompile on every save
```

### Two real examples

Your portfolio (Next.js) only **type-checks**; Next.js compiles the code itself with its own compiler:

```json
{
  "compilerOptions": {
    "target": "ES2022",
    "lib": ["dom", "dom.iterable", "esnext"],
    "allowJs": false,
    "skipLibCheck": true,
    "strict": true,
    "noUncheckedIndexedAccess": false,
    "noEmit": true,
    "esModuleInterop": true,
    "module": "esnext",
    "moduleResolution": "bundler",
    "resolveJsonModule": true,
    "isolatedModules": true,
    "jsx": "preserve",
    "incremental": true,
    "plugins": [{ "name": "next" }],
    "paths": { "@/*": ["./src/*"] }
  },
  "include": ["next-env.d.ts", "**/*.ts", "**/*.tsx", ".next/types/**/*.ts"],
  "exclude": ["node_modules"]
}
```

A fresh NestJS 12 project **emits** JavaScript into `dist/` that Node.js runs directly:

```json
{
  "compilerOptions": {
    "module": "nodenext",
    "moduleResolution": "nodenext",
    "target": "ES2023",
    "outDir": "./dist",
    "rootDir": ".",
    "declaration": true,
    "sourceMap": true,
    "removeComments": true,
    "incremental": true,
    "isolatedModules": true,
    "esModuleInterop": true,
    "emitDecoratorMetadata": true,
    "experimentalDecorators": true,
    "skipLibCheck": true,
    "strict": true,
    "strictPropertyInitialization": false,
    "types": ["vitest/globals", "node"]
  }
}
```

NestJS also generates a `tsconfig.build.json` that **extends** this file for production builds, sets `"rootDir": "./src"` and excludes tests, so `dist/main.js` is produced instead of `dist/src/main.js`:

```json
{
  "extends": "./tsconfig.json",
  "compilerOptions": { "rootDir": "./src" },
  "include": ["src"],
  "exclude": ["node_modules", "test", "dist", "**/*spec.ts"]
}
```

### Which files: `include`, `exclude`, `files`, `extends`

| Field | Meaning |
|---|---|
| `include` | Glob patterns of files in the project. `"src"` means everything under `src/`. |
| `exclude` | Patterns to remove from `include`. It does **not** stop a file being compiled if an included file imports it. |
| `files` | An exact list of files, for tiny projects |
| `extends` | Start from another config (a file path or a package such as `@tsconfig/node24`) and override only what differs |

### Output: `target`, `lib`, `module`, `moduleResolution`

| Option | Meaning | Typical values |
|---|---|---|
| `target` | Which JavaScript version to **emit**. Newer syntax is rewritten for older targets. | `ES2022`/`ES2023` for Node.js; the TS 6+ default is the latest (`es2025`). `ES5` is gone. |
| `lib` | Which built-in **type declarations** exist: `dom` for browsers, `esnext` for the newest JavaScript APIs | `["dom", "esnext"]` for web apps; omit `dom` on servers so `window` is an error |
| `module` | Which module system the **output** uses | `nodenext` for Node.js apps; `esnext` or `preserve` when a bundler compiles |
| `moduleResolution` | How `import` paths are **looked up** | `nodenext` (follows Node.js rules, requires `.js` extensions in ES modules) or `bundler` (follows Vite/Next.js rules, extensions optional) |

> **Difference:** **`target` vs `lib`.** `target` changes the **syntax** TypeScript writes: with an old target, `a ?? b` is rewritten into older code. `lib` changes only which **APIs TypeScript believes exist**: adding `"esnext"` lets you call `Array.prototype.toSorted` without a type error, but it does **not** add the method to an old runtime. If your runtime lacks an API, `lib` cannot save you; you need a newer runtime or a polyfill.

> **Difference:** **`moduleResolution: "nodenext"` vs `"bundler"`.** `nodenext` checks your imports exactly as Node.js will resolve them at runtime, including required file extensions and `exports` maps, so it is right for code Node.js runs directly, such as a NestJS API. `bundler` mirrors the more relaxed rules of bundlers (Next.js, Vite, esbuild), where `import "./utils"` without an extension works, so it is right for frontend apps. The old value `node` (also called `node10`) was removed in TypeScript 7.

### Where files go: `outDir`, `rootDir`, `noEmit`

`outDir` is where compiled `.js` files are written. `rootDir` is the folder whose structure is copied into `outDir`.

```text
rootDir "./src", outDir "./dist"     rootDir "." (the TS 6+ default)
src/main.ts      → dist/main.js       src/main.ts → dist/src/main.js
src/users/x.ts   → dist/users/x.js    test/a.ts   → dist/test/a.js
```

In TypeScript 6 and later, `rootDir` defaults to the folder containing `tsconfig.json`. If your sources are in `src/` and you set `outDir` but forget `rootDir`, TypeScript 7 stops with error TS5011 and asks you to set it explicitly. `noEmit: true` means "check types, write nothing", used when another tool (Next.js, Vite, tsx) does the compiling.

> **Warning:** `tsc` **still writes JavaScript files when there are type errors**, unless you set `"noEmitOnError": true`. A build script that runs `tsc && node dist/main.js` stops on errors only because `tsc` exits with code 1. A script that ignores the exit code can deploy code that failed type-checking.

### The strict family

`"strict": true` turns on a group of checks at once. It is the default from TypeScript 6, and every new project should keep it.

| Flag (enabled by `strict`) | What it catches |
|---|---|
| `strictNullChecks` | Using a value that may be `null` or `undefined` without checking (Chapter 4) |
| `noImplicitAny` | Parameters and variables whose type silently becomes `any` |
| `strictFunctionTypes` | Unsafe function assignments |
| `strictBindCallApply` | Wrong arguments to `.bind`, `.call`, `.apply` |
| `strictPropertyInitialization` | Class fields never assigned in the constructor (NestJS turns this off, because DTO fields are filled by validation) |
| `useUnknownInCatchVariables` | `catch (e)` gives `e: unknown`, not `any` |
| `alwaysStrict` | JavaScript strict mode in every file (cannot be turned off in TS 6+) |

Useful extra checks that `strict` does **not** include:

| Flag | What it catches |
|---|---|
| `noUncheckedIndexedAccess` | `arr[5]` and `record[key]` have type `T \| undefined`, forcing you to handle "not there" |
| `exactOptionalPropertyTypes` | Distinguishes "property missing" from "property set to `undefined`" |
| `noImplicitReturns`, `noFallthroughCasesInSwitch` | Forgotten `return` or `break` |
| `noUnusedLocals`, `noUnusedParameters` | Dead code (often left to the linter instead) |

```typescript
// With "noUncheckedIndexedAccess": true
const ages = [21, 34, 40];
const first: number = ages[5];   // error TS2322: 'number | undefined' is not assignable
const safe = ages[5] ?? 0;            // fine: you handled the missing case
```

`npx tsc --init` in TypeScript 7 already turns on `noUncheckedIndexedAccess` and `exactOptionalPropertyTypes`. Your portfolio sets `noUncheckedIndexedAccess` to `false`; turning it on in an existing codebase usually reveals a handful of real "this could be undefined" bugs.

### Path aliases: `paths` (and why `baseUrl` is gone)

```json
{ "compilerOptions": { "paths": { "@/*": ["./src/*"] } } }
```

`import { site } from "@/content/site"` now type-checks as `./src/content/site.ts`. Paths in `paths` are relative to the `tsconfig.json` file. Older configs put `"baseUrl": "."` next to `paths`; `baseUrl` was deprecated in TypeScript 6 and **removed in 7** (error TS5102), so delete it and write `./` prefixes in `paths` instead.

> **Common mistake:** Expecting `paths` to change the compiled JavaScript. It does not. `tsc` happily type-checks `import { haversineKm } from "@/lib/geo.js"` and writes exactly that line into `dist/index.js`, and Node.js then fails with `ERR_MODULE_NOT_FOUND: Cannot find package '@/lib'`. Next.js, Vite and Vitest read `paths` and rewrite imports while bundling, which is why the alias works in your portfolio. For code that Node.js runs directly, use Node's own **subpath imports** in `package.json` (`"imports": { "#src/*": "./dist/*" }` and `import ... from "#src/lib/geo.js"`), which both TypeScript and Node.js understand, or a build tool that rewrites aliases.

### Interop and per-file compilation

| Option | Meaning |
|---|---|
| `esModuleInterop` / `allowSyntheticDefaultImports` | Lets `import express from "express"` work with CommonJS packages. Always on from TS 6; setting them to `false` is an error. |
| `isolatedModules` | Forbids code that needs information from other files to compile, so that fast single-file compilers (SWC, esbuild, Babel) produce the same result as `tsc`. Required by Next.js and Vite. |
| `verbatimModuleSyntax` | Imports used only as types must be written `import type { X }`, so they are removed reliably from the output |
| `resolveJsonModule` | Allows `import data from "./data.json"` with typed contents |
| `jsx` | How JSX is handled: `preserve` (leave it for Next.js), `react-jsx` (compile to React's JSX runtime) |
| `experimentalDecorators`, `emitDecoratorMetadata` | The decorator system NestJS is built on (`@Controller`, `@Injectable`) and the type metadata its dependency injection reads |

### Libraries, speed and debugging

| Option | Meaning |
|---|---|
| `declaration` | Also write `.d.ts` type files next to the output. Needed when publishing a library or sharing types in a monorepo. |
| `declarationMap` | Lets "Go to definition" jump from the `.d.ts` to the original `.ts` |
| `sourceMap` | Write `.js.map` files so stack traces and debuggers show TypeScript lines (section 8.16) |
| `incremental` | Save build information in a `.tsbuildinfo` file so the next build only redoes what changed |
| `skipLibCheck` | Do not type-check `.d.ts` files inside `node_modules`. Faster, and avoids errors in other people's types. Almost every project sets it. |
| `types` | Which global type packages to load, such as `["node"]` for `process`, or `["vitest/globals"]` for `describe` and `it`. Defaults to `[]` (none) since TS 6. |

> **Common mistake:** Upgrading to TypeScript 6 or 7 and suddenly seeing `Cannot find name 'process'` or `Cannot find name 'describe'` everywhere. Before TS 6, every package under `node_modules/@types` was loaded automatically; now `types` defaults to an empty list. Add `"types": ["node"]` (plus your test runner's globals if you use them) to `compilerOptions`.

> **Common mistake:** Deleting `dist/` by hand in a project with `"incremental": true`, then building and finding files missing from the output. The `.tsbuildinfo` file still says those files are up to date, so `tsc` skips them. Delete the `.tsbuildinfo` together with `dist/`, or let the tool clean for you (NestJS's `nest-cli.json` sets `"deleteOutDir": true`). Keep `*.tsbuildinfo` in `.gitignore`, as your portfolio does.

> **In one line:** `tsconfig.json` decides which files TypeScript sees, how strictly it checks them, how imports are resolved and whether and where JavaScript is written; on TypeScript 6 and 7, set `rootDir` and `types` explicitly and drop `baseUrl`.

> **Looking ahead:** Node.js, Deno and Bun can all run `.ts` files directly now. Node does it by stripping the type annotations, which works only for TypeScript syntax that can be erased, so features such as `enum` need extra handling. Expect more backend projects and scripts to skip the separate compile step during development, and expect new libraries and guides to avoid syntax that cannot simply be erased. `tsc` will likely stay, but more as a type checker than as the tool that writes your JavaScript. What to learn now: understand which TypeScript features exist only for types and which generate code, and know the `erasableSyntaxOnly` option.

## 8.9 Code quality tools: ESLint, Prettier and EditorConfig

### ESLint: finding bugs and bad patterns

A **linter** reads your code without running it and reports likely bugs and rule violations: an unused variable, a missing `await`, a React hook called inside an `if`, `==` instead of `===`.

> **The problem it solved:** JavaScript's flexibility makes many mistakes legal. Douglas Crockford's **JSLint** (2002) was one of the first tools to catch them, but its rules were fixed. **ESLint**, created by Nicholas C. Zakas in 2013, made every rule a plugin that can be turned on, off or configured, so frameworks could ship their own rules. React, Next.js and TypeScript all publish ESLint plugins.

ESLint now uses only the **flat config** format: a JavaScript file named `eslint.config.js` (or `.mjs`, `.ts`) that exports an array of configuration objects. The old `.eslintrc.json` format was deprecated in ESLint 9 and **removed in ESLint 10**. A fresh Next.js 16 app generates:

```javascript
// eslint.config.mjs
import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";   // React, hooks, a11y, Next rules
import nextTs from "eslint-config-next/typescript";             // typescript-eslint rules

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  globalIgnores([".next/**", "out/**", "build/**", "next-env.d.ts"]),   // never lint output
]);

export default eslintConfig;
```

You add your own rules as another object in the array. Later objects override earlier ones:

```javascript
// eslint.config.mjs, with project rules added
import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

export default defineConfig([
  ...nextVitals,
  ...nextTs,
  {
    files: ["src/**/*.{ts,tsx}"],                              // only these files
    rules: {
      "no-console": ["warn", { allow: ["warn", "error"] }],   // "off" | "warn" | "error"
      eqeqeq: ["error", "always"],                             // forbid == and !=
      "@typescript-eslint/no-unused-vars": ["error", { argsIgnorePattern: "^_" }],
    },
  },
  globalIgnores([".next/**", "out/**", "build/**", "next-env.d.ts"]),
]);
```

```bash
npx eslint .            # lint the project
npx eslint . --fix      # fix what can be fixed automatically
```

Your portfolio's config is older: it uses `FlatCompat` from `@eslint/eslintrc` to load the Next.js presets written for the old format, a bridge that was common during the migration. Next.js 16 removed the `next lint` command, so the script is simply `"lint": "eslint"`.

Faster linters written in Rust are now common. A fresh NestJS 12 project uses **oxlint** (`.oxlintrc.json`, `"lint": "oxlint --type-aware src/ test/"`) instead of ESLint, and **Biome** combines linting and formatting in one tool. The ideas are the same: rules, severities and ignores in a committed config file.

### Prettier: formatting

A **formatter** rewrites code into one consistent layout: indentation, quotes, semicolons, line length. It has almost no options on purpose, so teams stop arguing about style.

```json
{ "semi": true, "singleQuote": false, "printWidth": 100, "trailingComma": "all" }
```

That is your portfolio's `.prettierrc`. NestJS generates `{ "singleQuote": true, "trailingComma": "all" }`. A `.prettierignore` file (same syntax as `.gitignore`) lists files to skip, such as lock files and build output.

```bash
npx prettier --write .      # format everything
npx prettier --check .      # fail (exit 1) if anything is unformatted: use this in CI
```

> **Difference:** **ESLint vs Prettier.** ESLint checks **code quality**: it finds bugs and risky patterns and can enforce rules like "no floating promises". Prettier only changes **layout**: where lines break, which quotes to use. They overlap on a few style rules, so modern ESLint presets leave formatting entirely to Prettier. Run Prettier on save in your editor, run ESLint in your editor and in CI, and let neither fight the other.

### EditorConfig: the editor's basics

`.editorconfig` sets basic editor behaviour for every file type, before any formatter runs. VS Code needs the EditorConfig extension; JetBrains IDEs support it built in.

```ini
# .editorconfig
root = true

[*]
charset = utf-8
end_of_line = lf
indent_style = space
indent_size = 2
insert_final_newline = true
trim_trailing_whitespace = true

[*.py]
indent_size = 4

[*.md]
trim_trailing_whitespace = false
```

Python's style guide uses 4 spaces; JavaScript, TypeScript and Dart conventionally use 2.

> **Tip:** Make the checks automatic. Turn on "format on save" in VS Code, add a `"check"` script (`npm run lint && npm run typecheck && npm test`) that CI runs on every pull request (Chapter 34), and optionally run Prettier and ESLint on staged files before each commit with Husky and lint-staged. Humans forget; scripts do not.

> **In one line:** The linter finds bugs, the formatter fixes layout, EditorConfig sets the editor's basics, and CI runs all of them so nobody has to remember.

> **Looking ahead:** The tools in this section are converging. Biome already lints and formats in one program, oxlint is replacing ESLint in some starter projects, and the Go-based TypeScript compiler makes type-aware lint rules much cheaper to run. Expect fewer separate config files over the next few years, with one fast tool doing linting and formatting, and expect type-aware rules to become normal instead of an optional slow extra. ESLint's huge plugin collection means it will likely stay common for a long time. What to learn now: understand the difference between a lint rule and a formatting choice, because that idea carries over to whichever tool your next project uses.

## 8.10 Git files: .gitignore and .gitattributes

### .gitignore

`.gitignore` lists patterns of files Git must **not track**. Each line is a pattern; `#` starts a comment.

| Pattern | Meaning |
|---|---|
| `node_modules` | Any file or folder with this name, at any depth |
| `/build` | Only `build` at the repository root (leading `/`) |
| `dist/` | Only folders named `dist` (trailing `/`) |
| `*.log` | Any file ending in `.log` |
| `.env*` | `.env`, `.env.local`, `.env.production`, **and** `.env.example` |
| `!.env.example` | **Except** this one (`!` re-includes a file) |
| `**/coverage` | `coverage` in any folder |

Your portfolio's `.gitignore`:

```text
node_modules
.next
out
*.tsbuildinfo
next-env.d.ts
playwright-report
test-results
.env*
.vercel
```

> **Real-world example:** Look closely at `.env*` in your portfolio's `.gitignore`, which is also the `create-next-app` default. It correctly hides every real secrets file, but it also hides `.env.example`, the template that tells a new developer (or you, on a new laptop) which variables to set. Add the line `!.env.example` after `.env*` so the template is committed while real values stay private. The BloodBridge and Pillpoint backends need the same fix.

Typical patterns per stack:

| Stack | Ignore |
|---|---|
| Node.js / Next.js / NestJS | `node_modules/`, `dist/`, `.next/`, `out/`, `coverage/`, `*.tsbuildinfo`, `.env*` (with `!.env.example`) |
| Flutter / Dart | `.dart_tool/`, `build/`, `.flutter-plugins-dependencies`, `android/local.properties`, `*.jks`, `key.properties` |
| Python | `.venv/`, `__pycache__/`, `*.pyc`, `.pytest_cache/`, `.ruff_cache/`, `dist/`, `.env` |
| Editors and OS | `.DS_Store`, `Thumbs.db`, `.idea/` (optional), `.vscode/*` with `!.vscode/extensions.json` |

> **Warning:** `.gitignore` only affects files Git is **not already tracking**. If you committed `.env` once, adding it to `.gitignore` later does nothing; it stays in the repository and in its history. Run `git rm --cached .env` to stop tracking it, and treat every secret that was ever committed as leaked: rotate the database password and API keys immediately. Chapter 32 shows how to remove a file from history.

```bash
git check-ignore -v .env.example    # which rule (file and line) ignores this file?
git status --ignored                # show ignored files too
```

### .gitattributes

`.gitattributes` tells Git how to treat files: line endings, binary files, diff behaviour. The most important line normalises line endings so a script written on Windows does not fail on Linux with `bad interpreter: /bin/bash^M` (Chapter 3). A fresh NestJS 12 project includes exactly this line:

```text
* text=auto eol=lf
*.png binary
*.jpg binary
*.jks binary
pnpm-lock.yaml -diff
```

`binary` stops Git from trying to diff or change line endings in images and keystores, and `-diff` hides huge lock-file diffs in `git diff` output.

> **In one line:** `.gitignore` keeps generated files and secrets out of Git, and `.gitattributes` keeps line endings and binary files consistent across operating systems.

> **From the past:** In January 2024 the security company **RedHunt Labs** reported that a **Mercedes-Benz** employee had left a GitHub access token in a public repository. The token opened the company's internal GitHub Enterprise server, where the researchers could see source code and, inside it, keys and connection details for other systems. Mercedes revoked the token after it was told about the leak. One token pushed to a public repository exposed far more than the project it was pushed with. The lesson for you: list `.env` and other secret files in `.gitignore` before the first commit, turn on GitHub's secret scanning, and if a token is ever pushed, revoke it at once, because deleting the file does not remove it from the history.

## 8.11 Environment files, .nvmrc, README and LICENSE

### The .env family

**Configuration** that changes between environments (local, staging, production) or that is secret does not belong in code. It is passed in as **environment variables** (Chapter 3), and in development those usually come from `.env` files: plain text, one `KEY=value` per line.

```ini
# .env.example: committed, no real secrets, documents every variable
DATABASE_URL="postgresql://USER:PASSWORD@localhost:5432/bloodbridge"
JWT_SECRET="change-me"
FCM_PROJECT_ID=""
PORT=3000
NEXT_PUBLIC_API_URL="http://localhost:3000"
```

| File | Committed? | Purpose |
|---|---|---|
| `.env.example` (or `.env.sample`) | **Yes** | The template: every variable name, with placeholders |
| `.env` | Usually no | Local values for development |
| `.env.local` | **Never** | Personal overrides on your machine (Next.js convention) |
| `.env.development`, `.env.production`, `.env.test` | Only if they contain no secrets | Non-secret defaults per environment (Next.js loads them by `NODE_ENV`) |
| `.env.production.local` etc. | **Never** | Secret per-environment values on one machine |

Who actually reads these files matters, because the shell does not (Chapter 3):

| Tool | Reads `.env` how |
|---|---|
| Node.js 20.6+ | `node --env-file=.env dist/main.js` (no library needed) |
| Next.js | Automatically loads `.env`, `.env.local`, `.env.[mode]` and `.env.[mode].local`; real environment variables win over files |
| NestJS | `ConfigModule.forRoot()` from `@nestjs/config` (Chapter 23) |
| Prisma | Reads `DATABASE_URL` from `.env` or the environment |
| Flutter | Does not read `.env`; use `--dart-define` or `--dart-define-from-file=config.json` at build time (Chapter 20) |
| Python | `pydantic-settings` or `python-dotenv` (Chapter 26) |

> **Warning:** In Next.js, any variable starting with `NEXT_PUBLIC_` is copied **into the JavaScript sent to every browser** at build time. Anyone can read it with the browser's developer tools. Never put a secret in a `NEXT_PUBLIC_` variable; keep secrets such as `OPENAI_API_KEY` and `DATABASE_URL` unprefixed and use them only in server code. The same is true for Flutter: everything passed with `--dart-define` is compiled into the app and can be extracted from the APK, so a mobile app must never contain your OpenAI key. ScamShield AI's Flutter app therefore calls your FastAPI server, which holds the key.

> **Difference:** **`.env` vs `.env.example`.** `.env` contains the **real values** for one machine and stays out of Git. `.env.example` contains the **names** of all variables with fake values, is committed, and is updated every time someone adds a variable. A new developer copies it: `cp .env.example .env`, then fills in real values.

> **Tip:** Validate environment variables when the app starts, not when a request first uses them. A Zod schema (or Joi in `@nestjs/config`, or `pydantic-settings` in FastAPI) that parses `process.env` at boot turns "the payment endpoint crashed at 2 a.m. because `JWT_SECRET` was missing" into "the deploy failed immediately with a clear message". Your portfolio already validates its content with Zod at build time; validating `env` is the same idea.

### .nvmrc and other version files

`.nvmrc` contains the Node.js version the project uses, so `nvm use` (Chapter 3) switches to it automatically.

```text
24
```

Equivalent files exist for other tools: `.node-version` (fnm, Volta and several hosts), `.python-version` (pyenv and uv), `.fvmrc` (Flutter Version Management) and `.tool-versions` (asdf and mise). Together with `engines` and `packageManager` in `package.json`, they make "which version do I need?" a question the repository answers.

### README.md

The README is the front page of the project. Your portfolio's README is a good model: it says what the project is, the tech stack, how to run, build, test and deploy it, where to edit content, and what the trade-offs are. A minimal useful README answers:

1. What is this, in one or two sentences?
2. What do I need installed (Node.js version, PostgreSQL, Flutter SDK)?
3. How do I set it up? (`cp .env.example .env`, `npm ci`, `npx prisma migrate dev`)
4. How do I run, test and build it?
5. How is the code organised (a short tree)?
6. How is it deployed, and where are the important settings?

Chapter 10 covers writing good documentation in more depth.

### LICENSE

A `LICENSE` file states what others may legally do with your code. **Without one, nobody else has permission to use, copy or modify it**, even if the repository is public. For open-source work, **MIT** (very permissive: do anything, keep the notice) and **Apache-2.0** (permissive, with an explicit patent grant) are common; **GPL** requires derived works to be open-sourced too. For client work, the contract decides ownership, and the code usually has no public licence at all; set `"license": "UNLICENSED"` and `"private": true` in `package.json`. GitHub's "Add file → Create new file → LICENSE" offers templates.

> **Real-world example:** A hospital system's `.env.example` could list `DATABASE_URL`, `LAB_RESULTS_API_KEY` and `SMS_SENDER_ID` with fake values and a comment for each. A new developer copies it to `.env` and fills in test values from the team's password manager. The real production values live only in the hosting platform's secret settings, so no copy of the patient database password ever sits in the repository.

> **In one line:** Secrets live in uncommitted `.env` files, their names live in a committed `.env.example`, version files pin runtimes, the README explains how to start, and the LICENSE says who may use the code.

## 8.12 Flutter projects: pubspec.yaml, analysis_options.yaml and the project tree

### pubspec.yaml field by field

`pubspec.yaml` is Flutter's and Dart's equivalent of `package.json`. It is **YAML**: indentation with spaces (never tabs) defines structure, so one wrong indent breaks the file. Here is a realistic BloodBridge version:

```yaml
name: bloodbridge_app            # package name: lowercase_with_underscores; used in imports
description: "Find nearby blood donors."
publish_to: "none"               # never publish this app to pub.dev
version: 1.4.0+12                # build name 1.4.0 + build number 12

environment:
  sdk: ^3.9.0                    # Dart SDK range this code supports

dependencies:
  flutter:
    sdk: flutter                 # comes from the Flutter SDK, not from pub.dev
  dio: ^5.9.0                    # hosted on pub.dev, caret range
  flutter_riverpod: ^3.0.0
  go_router: ^16.0.0
  firebase_messaging: ^16.0.0
  bloodbridge_shared:
    path: ../packages/shared_dart        # a local package in the same repository
  maps_helper:
    git:
      url: https://github.com/example/maps_helper.git
      ref: v1.2.0                        # a tag, branch or commit

dev_dependencies:
  flutter_test:
    sdk: flutter
  flutter_lints: ^6.0.0
  build_runner: ^2.4.0

dependency_overrides:            # force a version everywhere (use rarely, like npm overrides)
  intl: 0.20.2

flutter:
  uses-material-design: true     # include the Material icon font
  generate: true                 # generate localisation code from .arb files
  assets:
    - assets/images/             # a trailing slash includes every file in the folder
    - assets/config/regions.json
  fonts:
    - family: NotoNastaliqUrdu
      fonts:
        - asset: assets/fonts/NotoNastaliqUrdu-Regular.ttf
        - asset: assets/fonts/NotoNastaliqUrdu-Bold.ttf
          weight: 700
```

(Package versions here are illustrative; `flutter pub add` writes the current ones.)

| Field | Meaning |
|---|---|
| `name` | The package name. Your own files are imported as `package:bloodbridge_app/...`, so renaming it breaks every import. |
| `publish_to: "none"` | Prevents `dart pub publish` for an app |
| `version` | `1.4.0+12`: the part before `+` is the **build name** (Android `versionName`, iOS `CFBundleShortVersionString`, shown to users); the number after `+` is the **build number** (Android `versionCode`, iOS `CFBundleVersion`), which must increase with every store upload (Chapter 21). |
| `environment.sdk` | Supported Dart SDK versions. A lower bound of 3.0 or higher turns on sound null safety and Dart 3 features. |
| `dependencies` / `dev_dependencies` | As in npm: runtime packages vs tools and tests. Sources: hosted (pub.dev), `sdk`, `path`, `git`. |
| `dependency_overrides` | Forces a version across the whole graph |
| `flutter.assets` | Files bundled into the app. A file not listed here is not in the app, even if it exists in the folder. |
| `flutter.fonts` | Custom font families and their weights |

Dart's caret works like npm's: `^5.9.0` means `>=5.9.0 <6.0.0`, and `^0.4.2` means `>=0.4.2 <0.5.0`.

```bash
flutter pub get                  # install packages from pubspec.yaml, write pubspec.lock
flutter pub add dio              # add a dependency (the current version, with ^)
flutter pub add -d build_runner  # add a dev dependency
flutter pub remove dio
flutter pub outdated             # current, upgradable, resolvable and latest versions
flutter pub upgrade              # newest versions allowed by the ranges
dart pub deps                    # the dependency tree
```

`pubspec.lock` is the lock file. **Commit it for apps**, so every build uses the same versions. For a reusable package published to pub.dev, the lock file is usually not committed.

> **Common mistake:** Adding an image to `assets/images/` and getting `Unable to load asset` at runtime. Either the folder is not listed under `flutter: assets:`, the indentation is wrong (so `assets` is not inside `flutter`), or the app was hot-reloaded instead of restarted. Assets are bundled at build time: fix `pubspec.yaml`, run `flutter pub get`, then stop and re-run the app.

> **Difference:** **`package.json` vs `pubspec.yaml`.** Both name the project, list runtime and development dependencies with caret ranges, and produce a lock file. `pubspec.yaml` has no `scripts` section (you run `flutter` and `dart` commands directly, or use a tool such as Melos in monorepos), and it also declares **assets and fonts** to bundle, which npm projects handle through the bundler. `package.json` versions an npm package; `pubspec.yaml`'s `version` also sets the app's store version and build number.

### analysis_options.yaml

This file configures the Dart **analyzer**, which powers the red underlines in your editor and `flutter analyze`. It is Dart's ESLint and `tsconfig` strictness settings in one file.

```yaml
include: package:flutter_lints/flutter.yaml   # start from the recommended Flutter rules

analyzer:
  exclude:
    - build/**
    - "**/*.g.dart"                           # generated by json_serializable
    - "**/*.freezed.dart"                     # generated by freezed
  language:
    strict-casts: true                        # no implicit casts from dynamic
    strict-inference: true                    # error when a type cannot be inferred
    strict-raw-types: true                    # List means List<dynamic>: make it explicit
  errors:
    missing_required_param: error             # upgrade a warning to an error
    todo: ignore

linter:
  rules:
    prefer_const_constructors: true           # fewer rebuilds (Chapter 19)
    avoid_print: true                         # use a logger instead
    always_declare_return_types: true
    require_trailing_commas: true
```

```bash
flutter analyze            # report problems; exits non-zero on issues, so CI fails
dart fix --apply           # apply automatic fixes
dart format .              # format all Dart files
```

### The Flutter project tree

This is what `flutter create --org com.bloodbridge bloodbridge_app` produces (with Android and iOS), plus the folders you will add:

```text
bloodbridge_app/
├── android/                 the native Android project (Gradle, Kotlin)
│   ├── app/
│   │   ├── build.gradle.kts     applicationId, minSdk, signing configs
│   │   └── src/main/AndroidManifest.xml   permissions, app name, deep links
│   ├── build.gradle.kts
│   ├── settings.gradle.kts
│   └── local.properties     paths to the SDKs on THIS machine: never commit
├── ios/                     the native iOS project (Xcode, Swift)
│   ├── Runner/Info.plist        permissions text, display name, URL schemes
│   ├── Runner.xcworkspace       open this in Xcode, not Runner.xcodeproj
│   └── Podfile                  CocoaPods dependencies (created on first build)
├── lib/                     ALL your Dart code
│   └── main.dart                entry point: main() calls runApp()
├── test/                    unit and widget tests (flutter test)
│   └── widget_test.dart
├── integration_test/        (you add) tests that drive the real app on a device
├── assets/                  (you add) images, fonts, JSON from pubspec.yaml
├── build/                   generated: compiled apps and intermediates
├── .dart_tool/              generated: package config, build caches
├── pubspec.yaml             dependencies, assets, version
├── pubspec.lock             exact versions: commit it
├── analysis_options.yaml    analyzer and lint rules
├── .metadata                Flutter tooling info for upgrades: commit it
└── .gitignore
```

> **Difference:** **`lib/` vs `android/` and `ios/`.** `lib/` is the cross-platform Dart code that you edit every day. `android/` and `ios/` are real native projects that Flutter wraps around your Dart code; you edit them only for platform settings such as permissions, the app ID, signing, icons, deep links or native code in method channels (Chapter 21). Never delete them, and commit them, but expect to touch them rarely.

> **Warning:** Android signing keys (`*.jks`, `*.keystore`) and `android/key.properties` must never be committed. If you lose the upload key you can request a reset from Google Play, but if a leaked key is used by someone else, they can sign builds as you. Store keystores in a password manager or CI secrets (Chapter 21).

> **In one line:** `pubspec.yaml` lists packages, assets, fonts and the app version; `analysis_options.yaml` sets the analyzer's strictness; `lib/` holds your Dart code, and `android/` and `ios/` are native wrappers you edit only for platform settings.

## 8.13 Python projects: requirements.txt, pyproject.toml, .venv and uv

### Virtual environments

Python installs packages into the interpreter's `site-packages` folder. Without isolation, every project on your machine shares one set of packages, and upgrading FastAPI for ScamShield could break another project. A **virtual environment** is a folder (by convention `.venv/`) containing a private Python and its own packages (Chapter 3).

```bash
python3 -m venv .venv                # create (Ubuntu may need: sudo apt install python3-venv)
source .venv/bin/activate            # activate: 'python' and 'pip' now mean the .venv ones
pip install fastapi
deactivate
```

`.venv/` is generated: add it to `.gitignore`.

> **Common mistake:** Running `pip install` without an activated virtual environment on a modern Ubuntu and getting `error: externally-managed-environment`. The operating system protects its own Python (PEP 668) so that `pip` cannot break system tools. Do not "fix" it with `--break-system-packages`; create and activate a `.venv`, or use `uv`, which manages the environment for you.

### requirements.txt: the classic way

```text
# requirements.txt
fastapi[standard]==0.115.6
openai==1.58.1
pydantic-settings==2.7.0
```

```bash
pip install -r requirements.txt       # install exactly these
pip freeze > requirements.txt         # write every installed package with its exact version
```

`requirements.txt` is simple and every tool understands it, but it mixes two ideas: what you **want** and what was **installed**. `pip freeze` lists every sub-dependency too, so after a few months nobody knows which lines are direct dependencies. Development tools usually go in a second file such as `requirements-dev.txt`.

### pyproject.toml: the modern standard

`pyproject.toml` (PEP 518 and PEP 621) is one standard file for project metadata, dependencies and tool settings. It is **TOML**: `[sections]` and `key = value` lines.

```ini
[project]
name = "scamshield-api"
version = "0.1.0"
description = "ScamShield AI backend"
readme = "README.md"
requires-python = ">=3.12"                 # like "engines" in package.json
dependencies = [                            # like "dependencies": ranges, not pins
    "fastapi[standard]>=0.115",
    "openai>=1.50",
    "pydantic-settings>=2.4",
]

[dependency-groups]                         # like "devDependencies" (PEP 735)
dev = ["pytest>=8", "ruff>=0.6"]

[tool.ruff]                                 # settings for tools live in [tool.*]
line-length = 100

[tool.pytest.ini_options]
testpaths = ["tests"]

[build-system]                              # how to build the project as a package
requires = ["hatchling"]
build-backend = "hatchling.build"

[tool.hatch.build.targets.wheel]
packages = ["app"]
```

(The book's builder has no TOML highlighting, so TOML is shown with the closely related `ini` style.) The `[extra]` in `fastapi[standard]` installs optional extras of a package, here Uvicorn and other recommended tools.

### uv: one fast tool for all of it

**uv** is a Python package and project manager written in Rust. It replaces `pip`, `venv`, `pip-tools` and `pyenv` for most work, and it is much faster. It reads `pyproject.toml` and writes a cross-platform lock file, `uv.lock`.

```bash
curl -LsSf https://astral.sh/uv/install.sh | sh   # install uv
uv init scamshield-api                 # creates pyproject.toml, .python-version, main.py
cd scamshield-api
uv add "fastapi[standard]" openai      # adds to [project].dependencies and updates uv.lock
uv add --dev pytest ruff               # adds to [dependency-groups].dev
uv sync                                # creates .venv and installs exactly uv.lock
uv run fastapi dev app/main.py         # runs inside .venv without activating it
uv run pytest
uv lock --upgrade                      # move to newer allowed versions
uv python install 3.13                 # install a Python version, separate from the system one
```

| npm | uv | pip + venv |
|---|---|---|
| `package.json` | `pyproject.toml` | `requirements.txt` |
| `package-lock.json` | `uv.lock` | `pip freeze` output |
| `node_modules/` | `.venv/` | `.venv/` |
| `npm install` | `uv sync` | `pip install -r requirements.txt` |
| `npm install zod` | `uv add pydantic` | `pip install pydantic` + edit requirements by hand |
| `npm run test` | `uv run pytest` | activate, then `pytest` |
| `.nvmrc` | `.python-version` | (pyenv) `.python-version` |

> **Difference:** **`requirements.txt` vs `pyproject.toml`.** `requirements.txt` is just a list of packages to install, usually pinned, with no metadata and no standard place for dev tools. `pyproject.toml` is the official project file: name, version, Python version, direct dependency **ranges**, dependency groups and tool settings. The exact versions then live in a lock file (`uv.lock`). Use `pyproject.toml` for new projects; generate a `requirements.txt` only if a platform needs one (`uv export --format requirements-txt`).

> **Real-world example:** ScamShield AI's FastAPI service keeps `pyproject.toml`, `uv.lock` and `.python-version` in Git, and `.venv/` and `.env` (with `OPENAI_API_KEY`) out of it. A new machine, a CI job and the Docker image all run `uv sync --frozen`, the Python equivalent of `npm ci`, so the production container runs exactly the package versions the tests ran against.

> **In one line:** A `.venv` isolates each Python project, `pyproject.toml` describes it, a lock file pins it, and `uv` manages all three quickly.

> **Looking ahead:** Python packaging spent years split across pip, virtualenv, pip-tools, Poetry, pyenv and others, each with its own files. uv, written in Rust, has spread quickly because it replaces most of them with one fast command, and Python has also agreed on a standard lock file format, `pylock.toml`, in PEP 751. Expect more tools to read and write that standard file, and expect new tutorials to assume `pyproject.toml` plus a lock file instead of a bare `requirements.txt`. Expect `requirements.txt` to remain for a long time in older projects and Docker images. What to learn now: learn the `pyproject.toml` fields and the idea of a lock file well, since those standards will outlast any single tool.

## 8.14 Typical folder structures

Folder structure is mostly convention. Following the framework's conventions means any developer who knows the framework can find things in your project immediately.

### Next.js (App Router)

```text
pillpoint-web/
├── public/                  static files served as-is: /logo.svg, /robots.txt
├── src/
│   ├── app/                 ROUTES: every folder is a URL segment
│   │   ├── layout.tsx           root layout: <html>, fonts, providers
│   │   ├── page.tsx             the "/" page
│   │   ├── globals.css          Tailwind import and global styles
│   │   ├── search/page.tsx      the "/search" page
│   │   ├── pharmacy/[id]/page.tsx   a dynamic route: "/pharmacy/42"
│   │   ├── api/health/route.ts  a route handler: GET /api/health
│   │   ├── sitemap.ts, robots.ts    generated SEO files
│   │   └── not-found.tsx, error.tsx
│   ├── components/          reusable UI: ui/, layout/, sections/
│   ├── lib/                 plain TypeScript helpers: api client, formatters
│   ├── hooks/               custom React hooks
│   └── proxy.ts             runs before requests (middleware.ts before v16)
├── tests/                   unit/ (Vitest) and e2e/ (Playwright)
├── next.config.ts           Next.js options
├── tsconfig.json, eslint.config.mjs, postcss.config.mjs
├── package.json, package-lock.json
└── .env.example
```

Your portfolio follows this shape, with one addition worth copying: **`src/content/site.ts` holds all the site's text and data, validated by `schema.ts` with Zod**, so content changes never touch components. Chapter 17 explains every special file in `app/`.

### NestJS

```text
bloodbridge-api/
├── src/
│   ├── main.ts              bootstrap: create the app, global pipes, listen
│   ├── app.module.ts        root module: imports every feature module
│   ├── config/              env validation and typed config
│   ├── prisma/
│   │   ├── prisma.module.ts
│   │   └── prisma.service.ts
│   ├── donors/              ONE FEATURE = ONE FOLDER
│   │   ├── donors.module.ts
│   │   ├── donors.controller.ts     HTTP routes
│   │   ├── donors.service.ts        business logic
│   │   ├── donors.service.spec.ts   unit test next to the code
│   │   └── dto/
│   │       ├── create-donor.dto.ts
│   │       └── nearby-query.dto.ts
│   ├── requests/            blood requests feature
│   ├── auth/                guards, strategies, decorators
│   └── common/              shared filters, interceptors, pipes
├── test/                    end-to-end tests (supertest)
├── prisma/
│   ├── schema.prisma        database models
│   └── migrations/          generated SQL migrations: commit them
├── dist/                    generated: compiled JavaScript
├── nest-cli.json            Nest CLI options (sourceRoot, deleteOutDir)
├── tsconfig.json, tsconfig.build.json
└── package.json
```

`npx nest generate resource donors` creates the `donors/` folder with module, controller, service, DTOs and tests in one command (Chapter 23).

### Flutter (feature-first)

```text
lib/
├── main.dart                runApp(ProviderScope(child: App()))
├── app/
│   ├── app.dart             MaterialApp.router, theme
│   └── router.dart          GoRouter routes
├── core/                    shared across features
│   ├── network/dio_client.dart
│   ├── theme/
│   └── utils/haversine.dart
└── features/
    ├── donors/
    │   ├── data/            DTOs, API calls, repository implementations
    │   ├── domain/          entities and repository interfaces (pure Dart)
    │   └── presentation/    screens, widgets, Riverpod providers
    ├── requests/
    └── auth/
```

Chapter 20 explains these layers in depth.

### FastAPI

```text
scamshield-api/
├── app/
│   ├── __init__.py
│   ├── main.py              app = FastAPI(); include routers
│   ├── core/config.py       Settings(BaseSettings): reads env vars
│   ├── api/routes/
│   │   ├── scan.py          POST /scan
│   │   └── health.py
│   ├── schemas/             Pydantic request/response models
│   ├── services/            OpenAI calls, scoring logic
│   └── db/                  SQLAlchemy models and session
├── tests/
│   └── test_scan.py
├── pyproject.toml, uv.lock, .python-version
└── .env.example
```

> **Difference:** **feature-first vs layer-first folders.** *Layer-first* groups files by type: all controllers in `controllers/`, all services in `services/`. It is easy to start with but scatters one feature across many folders. *Feature-first* groups files by business feature: everything about donors in `donors/`. Changing a feature touches one folder, and deleting it is clean. NestJS, Flutter clean architecture and most growing codebases prefer feature-first, with a small shared `common/` or `core/` folder.

> **Common mistake:** Inventing a new structure for every project, or creating deep folders "for the future" (`src/modules/core/shared/utils/helpers/`). Start with the framework's convention and the structures above, add folders when a real second item needs a home, and keep imports between features flowing through clear public files.

> **In one line:** Follow each framework's conventions, group code by feature, keep tests next to code or in a `test/` folder, and keep generated output out of `src/`.

## 8.15 Monorepos: workspaces and Turborepo

A **monorepo** is one Git repository that holds several projects, for example the BloodBridge web dashboard, the NestJS API, the Flutter app and a shared package. A **polyrepo** setup gives each project its own repository.

> **The problem it solved:** With separate repositories, the API and the web app each defined their own `Donor` type, and the two drifted apart: the API renamed `bloodGroup` to `group`, and the dashboard broke in production. Changing a shared type meant publishing a package and updating three repositories in the right order. Large companies such as Google had long used a single repository for this reason. **Workspaces** in npm (version 7, 2020), Yarn and pnpm made the same idea practical for small teams: several packages in one repository, linked to each other locally, installed with one command.

```text
bloodbridge/
├── apps/
│   ├── web/                 Next.js dashboard  (name: "@bloodbridge/web")
│   ├── api/                 NestJS API         (name: "@bloodbridge/api")
│   └── mobile/              Flutter app (Dart, outside npm workspaces)
├── packages/
│   ├── shared/              Zod schemas + TypeScript types used by web and api
│   └── eslint-config/       one lint config for every TypeScript package
├── package.json             root: workspaces, shared dev tools, turbo scripts
├── pnpm-workspace.yaml
├── pnpm-lock.yaml           ONE lock file for the whole repository
└── turbo.json
```

```yaml
# pnpm-workspace.yaml
packages:
  - "apps/*"
  - "packages/*"
```

```json
{
  "name": "@bloodbridge/web",
  "private": true,
  "dependencies": {
    "@bloodbridge/shared": "workspace:*",
    "next": "16.4.5"
  }
}
```

`"workspace:*"` means "always use the local copy from this repository". The package is linked, not downloaded, so a change in `packages/shared` is visible immediately in `apps/web` and `apps/api`. With npm workspaces you list `"workspaces": ["apps/*", "packages/*"]` in the root `package.json` and use the version `"*"` instead.

```bash
pnpm install                                # install everything, link workspaces
pnpm --filter @bloodbridge/web dev          # run a script in one package
pnpm --filter @bloodbridge/api add zod      # add a dependency to one package
npm run build --workspace=apps/web          # the npm equivalent
```

### Turborepo: running tasks in the right order, once

In a monorepo, `apps/web` cannot build until `packages/shared` has built. **Turborepo** reads each package's dependencies, runs tasks in topological order (Chapter 7), runs independent tasks in parallel, and **caches** results: if nothing in a package changed, its build output is restored instead of rebuilt.

```json
{
  "$schema": "https://turborepo.com/schema.json",
  "tasks": {
    "build": {
      "dependsOn": ["^build"],
      "outputs": ["dist/**", ".next/**", "!.next/cache/**"]
    },
    "lint": {},
    "test": { "dependsOn": ["^build"] },
    "dev": { "cache": false, "persistent": true }
  }
}
```

| Key | Meaning |
|---|---|
| `"dependsOn": ["^build"]` | Before building a package, build the packages **it depends on** (the `^` means dependencies) |
| `outputs` | Which files to cache and restore |
| `"cache": false` | Never cache this task (dev servers) |
| `"persistent": true` | A long-running task that does not finish |

```bash
npx turbo run build          # build everything in dependency order, with caching
npx turbo run test --filter=@bloodbridge/api...   # the api and everything it depends on
```

```text
$ npx turbo run build        (second run, nothing changed)
@bloodbridge/shared:build: cache hit, replaying logs 73a938b0756080d6
@bloodbridge/web:build: cache hit, replaying logs b7572bdd0f03faa4
Cached:    2 cached, 2 total
```

> **Tip:** Turborepo decides whether a package changed by hashing its files, skipping those ignored by Git. If build output such as `dist/` is not in `.gitignore`, every build changes the inputs of the next one and you never get a cache hit. When the cache keeps missing, check `.gitignore` first.

> **Difference:** **monorepo vs polyrepo.** A monorepo keeps related projects in one repository: shared code changes in one commit, one lock file, one CI setup, and atomic changes across the API and the client. The cost is more tooling (workspaces, Turborepo or Nx) and CI that must avoid rebuilding everything. A polyrepo keeps each project separate: simple, independent permissions and releases, but sharing code requires publishing packages and coordinating versions. For a solo developer or small team building one product such as BloodBridge, a monorepo with pnpm workspaces is usually the easier option.

> **Real-world example:** In a BloodBridge monorepo, `packages/shared` exports `nearbyQuerySchema = z.object({ lat, lon, radiusKm, group })`. The NestJS API validates incoming requests with it, the Next.js dashboard validates its search form with it, and both infer their TypeScript types from it with `z.infer`. Renaming a field breaks the type-check of both apps in the same pull request, before anything reaches production. The Flutter app cannot import TypeScript, so its Dart models are generated from the API's OpenAPI document instead (Chapter 23).

> **In one line:** A monorepo holds related packages in one repository; workspaces link them locally, and Turborepo builds them in dependency order and caches the results.

> **From the past:** **Lerna** was one of the first popular JavaScript monorepo tools, created around 2015 to manage the many packages of the Babel compiler in one repository. For years it was the standard way to link and publish packages together, and large projects such as Jest used it. By 2022 its volunteer maintainers had stopped working on it, and the README warned users that Lerna was no longer maintained. In May 2022 the company behind the Nx build tool took over the project and revived it. The lesson for you: the basic idea, workspaces built into the package manager, outlived the tool that made it popular, so learn the standard layer first and treat tools like Lerna or Turborepo as replaceable.

## 8.16 How a build works

A **build** turns the source you write into the output a machine runs. Each part of your stack builds differently:

| Project | Command | Input | Output | What happens |
|---|---|---|---|---|
| Next.js | `npm run build` (`next build`) | `src/`, `public/`, config | `.next/` | Compile and bundle TS/JSX with Turbopack, minify client code, type-check, pre-render static pages. Since Next.js 16 it no longer lints, so run `npm run lint` separately. |
| NestJS | `npm run build` (`nest build`) | `src/` | `dist/` | `tsc` (or SWC) compiles each `.ts` to `.js`; no bundling by default |
| Flutter Android | `flutter build appbundle` | `lib/`, `android/`, assets | `build/app/outputs/bundle/release/app-release.aab` | Dart AOT-compiled to ARM machine code, Gradle packages and signs it (Chapter 1) |
| Flutter APK | `flutter build apk --release` | same | `build/app/outputs/flutter-apk/app-release.apk` | same, as an installable APK |
| FastAPI | none for running; `uv build` for a package | `app/` | `dist/*.whl` | Python is interpreted, so you ship source plus the locked dependencies |

```text
src/donors/donors.service.ts
        │   tsc / SWC: remove types, rewrite modules for the target
        ▼
dist/donors/donors.service.js    +   dist/donors/donors.service.js.map
        │
        ▼   node --enable-source-maps dist/main.js
Running process: errors are reported with .ts file names and line numbers
```

### Source maps

Compiled and minified code is unreadable: an error at `main.js:1:48213` tells you nothing. A **source map** (`.js.map`) is a JSON file that maps each position in the output back to a file, line and column in your original source. Debuggers and browsers' developer tools read it automatically. Node.js needs `--enable-source-maps` (or the `source-map-support` package, which a NestJS project includes) to use it in stack traces.

```bash
npx tsc --sourceMap                       # or "sourceMap": true in tsconfig.json
node --enable-source-maps dist/main.js    # stack traces now show .ts lines
```

> **Warning:** Public source maps let anyone read your original frontend source code in the browser. That is acceptable for most sites (the code runs in the browser anyway), but never put secrets in frontend code in the first place. Next.js does not serve browser source maps in production unless you enable `productionBrowserSourceMaps`; error-tracking tools such as Sentry upload maps privately instead (Chapter 35).

### Build-time vs runtime configuration

Some configuration is fixed **when you build**; some is read **when the program starts**.

| Configuration | When it is read | Changing it requires |
|---|---|---|
| `NEXT_PUBLIC_*` variables in Next.js | Build time: inlined into the JavaScript | A rebuild and redeploy |
| Server-side `process.env.X` in Next.js and NestJS | Runtime (when the code runs on the server) | A restart |
| Flutter `--dart-define` / `--dart-define-from-file` | Build time: compiled into the app | A new build and store release |
| FastAPI `Settings` from env vars | Runtime | A restart |

> **Difference:** **build-time vs runtime configuration.** Build-time values are baked into the output, so one build artefact can only ever point to one API URL; a mistake means rebuilding. Runtime values are read from the environment when the program starts, so the **same** artefact can run in staging and production with different settings, which is the principle behind "build once, deploy many times" (Chapter 35). Keep secrets runtime-only and server-side, and use build-time values only for public settings.

> **Common mistake:** Changing `NEXT_PUBLIC_API_URL` in Vercel's settings and wondering why the site still calls the old URL. The value was inlined during the last build. Redeploy to rebuild. The equivalent Flutter mistake is changing a `--dart-define` value and expecting already installed apps to pick it up.

> **In one line:** A build compiles source into output in `dist/`, `.next/` or `build/`, source maps link that output back to your code, and values baked in at build time need a rebuild to change.

> **Looking ahead:** Build tools are being rewritten in faster languages: Turbopack and Rolldown in Rust, and the TypeScript compiler in Go. Builds that took minutes are already taking seconds in many projects. Expect the gap between development and production builds to shrink, with the same fast bundler used for both, and expect remote build caches, which share build results across a team and CI, to become common outside large companies. The concepts in this section will not change: source goes in, output comes out, and some values are fixed at build time. What to learn now: understand what your build actually produces and which configuration is baked in, so that switching to a faster tool is easy.

## 8.17 Putting it all together: from `git clone` to a running BloodBridge

Here is every file from this chapter working together, from the moment you clone the BloodBridge monorepo on a new laptop to the moment the dashboard shows nearby donors.

```bash
git clone git@github.com:willaye/bloodbridge.git && cd bloodbridge
nvm use                         # reads .nvmrc → switches to Node.js 24
corepack enable                 # reads "packageManager" → uses the pinned pnpm
pnpm install --frozen-lockfile  # reads pnpm-workspace.yaml, every package.json, pnpm-lock.yaml
cp apps/api/.env.example apps/api/.env      # then fill in DATABASE_URL and JWT_SECRET
cp apps/web/.env.example apps/web/.env.local
pnpm --filter @bloodbridge/api exec prisma migrate dev   # reads schema.prisma and .env
pnpm turbo run dev              # turbo.json: builds packages/shared, then starts api and web
```

```text
                      .nvmrc ── which Node.js
                package.json ── packageManager, workspaces, scripts
         pnpm-workspace.yaml ── which folders are packages
              pnpm-lock.yaml ── exact versions of everything
                         │
                pnpm install
                         ▼
 node_modules/ (generated) ◄── @bloodbridge/shared linked from packages/shared
                         │
                 turbo run dev   (turbo.json: shared builds first, "^build")
          ┌──────────────┴───────────────┐
          ▼                              ▼
     apps/api (NestJS)              apps/web (Next.js)
     tsconfig.json: nodenext        tsconfig.json: bundler, paths "@/*"
     nest-cli.json → dist/          next.config.ts → .next/
     .env: DATABASE_URL,            .env.local: NEXT_PUBLIC_API_URL
           JWT_SECRET (runtime)       (inlined at build time)
     prisma/schema.prisma           eslint.config.mjs, .prettierrc
          │                              │
          ▼                              │  fetch(NEXT_PUBLIC_API_URL
     PostgreSQL ◄────── /donors/nearby ──┘        + "/donors/nearby")

     apps/mobile (Flutter): pubspec.yaml, pubspec.lock, analysis_options.yaml,
     --dart-define-from-file=config/dev.json for the API URL
```

Each common failure maps to one file:

| Symptom | File to check |
|---|---|
| `The engine "node" is incompatible` or odd syntax errors | `.nvmrc`, `engines` |
| CI fails with "lockfile is not up to date" | `pnpm-lock.yaml` not committed after changing `package.json` |
| `Cannot find module '@bloodbridge/shared'` | `pnpm-workspace.yaml`, the dependency in `apps/*/package.json`, or shared not built |
| `Cannot find module '@/components/DonorCard'` | `paths` in `tsconfig.json`, or the alias used in code Node.js runs directly |
| `ERR_REQUIRE_ESM` / `__dirname is not defined` | `"type"` in `package.json`, file extensions, `module` in `tsconfig.json` |
| `Cannot find name 'process'` after upgrading TypeScript | `"types": ["node"]` in `tsconfig.json` |
| `Environment variable not found: DATABASE_URL` | `.env` missing; compare with `.env.example` |
| The web app calls the wrong API in production | `NEXT_PUBLIC_API_URL` was wrong at **build** time; redeploy |
| `Unable to load asset` in Flutter | `flutter.assets` in `pubspec.yaml` |
| `.env` appears in `git status` | `.gitignore` |

> **Key idea:** When something "does not work on this machine", do not change code first. Walk the chain: runtime version (`.nvmrc`), package manager and lock file, workspace links, TypeScript and module settings, environment files, build-time values. Configuration problems are found by reading configuration.

## Project files cheat sheet

| File | Read by | Commit? | One-line purpose |
|---|---|---|---|
| `package.json` | npm/pnpm, Node.js, tools | Yes | Name, module type, scripts, dependencies, engines |
| `package-lock.json` / `pnpm-lock.yaml` | Package manager | Yes | Exact versions of every package |
| `node_modules/` | Node.js | No | Installed packages (generated) |
| `tsconfig.json` | `tsc`, editors, bundlers | Yes | Files, strictness, module resolution, output |
| `eslint.config.mjs` | ESLint | Yes | Lint rules |
| `.prettierrc` | Prettier | Yes | Formatting choices |
| `.editorconfig` | Editors | Yes | Indentation, line endings, charset |
| `.gitignore` | Git | Yes | What never to track |
| `.gitattributes` | Git | Yes | Line endings and binary files |
| `.env.example` | Humans | Yes | Names of all required variables |
| `.env`, `.env.local` | Your app, frameworks | **No** | Real values and secrets |
| `.nvmrc` / `.python-version` | nvm, fnm / pyenv, uv | Yes | Runtime version |
| `next.config.ts` | Next.js | Yes | Framework options |
| `nest-cli.json` | Nest CLI | Yes | Source root, build options |
| `pubspec.yaml` / `pubspec.lock` | Dart, Flutter | Yes / Yes for apps | Packages, assets, fonts, version / exact versions |
| `analysis_options.yaml` | Dart analyzer | Yes | Lint and strictness rules |
| `pyproject.toml` / `uv.lock` | uv, pip, tools | Yes | Python project, dependency ranges / exact versions |
| `.venv/` | Python | No | Project's private packages (generated) |
| `turbo.json`, `pnpm-workspace.yaml` | Turborepo, pnpm | Yes | Monorepo tasks and packages |
| `dist/`, `.next/`, `build/` | Runtime, hosting | No | Build output (generated) |
| `README.md`, `LICENSE` | Humans | Yes | How to use the project, who may use it |

## Chapter summary

- Every project has **source** (yours), **configuration** (instructions for tools) and **generated** files (recreated by commands). Commit the first two, never the third.
- `package.json` holds the project's identity, `"type"` (ES modules or CommonJS), entry points (`exports` for libraries), **scripts** with `pre`/`post` hooks, the four dependency kinds, `engines`, `packageManager`, `workspaces` and `overrides`.
- Put runtime packages in `dependencies` and tools in `devDependencies`; libraries such as UI kits declare frameworks as `peerDependencies`. Install scripts of dependencies run on your machine, so be careful what you add.
- **Semver** is MAJOR.MINOR.PATCH. `^` allows minor updates, `~` only patches, and below 1.0 both are stricter. Many applications pin exact versions.
- **Lock files** record exact versions and hashes. Commit them, use `npm install` when changing dependencies and `npm ci` (or `--frozen-lockfile`) everywhere else, and never mix package managers.
- Node.js finds bare imports by walking up to `node_modules`; hoisting saves space but allows **phantom dependencies**. pnpm's strict layout and shared store prevent that and save disk space.
- **CommonJS** uses `require`; **ES modules** use `import`, support top-level `await` and `import.meta`, and are the standard. The file extension and `"type"` decide which one Node.js uses.
- `tsconfig.json` controls files, `target`/`lib`, `module`/`moduleResolution`, output folders, the **strict** family and `paths`. From TypeScript 6, `strict` is on by default, `types` defaults to `[]` and `rootDir` to the config folder; TypeScript 7 removed `baseUrl`, `moduleResolution: node` and ES5 output. `paths` does not rewrite compiled imports.
- **ESLint** (flat config only since v10) finds bugs, **Prettier** formats, **EditorConfig** sets editor basics; faster tools such as oxlint and Biome follow the same idea.
- `.gitignore` keeps generated files and secrets out of Git; it does not untrack files already committed. `.gitattributes` normalises line endings.
- Keep secrets in uncommitted `.env` files and document names in a committed `.env.example`. `NEXT_PUBLIC_` values and Flutter `--dart-define` values are public and fixed at build time.
- `pubspec.yaml` lists Dart packages, assets, fonts and the `name+build` version; `analysis_options.yaml` configures the analyzer; native settings live in `android/` and `ios/`.
- Python projects use a `.venv`, describe themselves in `pyproject.toml`, lock with `uv.lock`, and run through `uv`.
- Follow each framework's folder conventions and prefer **feature-first** organisation.
- **Monorepos** use workspaces to link local packages and Turborepo to build them in dependency order with caching.
- A **build** turns source into `dist/`, `.next/` or `build/`; **source maps** link output back to source; build-time configuration needs a rebuild, runtime configuration only a restart.

## Key terms

| Term | Simple meaning |
|---|---|
| Project root | The top folder of a project, where most configuration lives |
| Convention over configuration | Tools assume standard names and places, so you configure less |
| `package.json` | The description file of a JavaScript/TypeScript project |
| Script | A named command in `package.json`, run with `npm run` |
| Lifecycle hook | A `pre<name>`/`post<name>` script that runs around another script |
| Dependency / devDependency | A package needed at runtime / only for building and testing |
| Peer dependency | A package the host app must provide, so only one copy exists |
| `exports` map | The list of entry points a package allows others to import |
| Semantic versioning | MAJOR.MINOR.PATCH, where each number signals the kind of change |
| Caret / tilde range | `^`: allow minor updates / `~`: allow patch updates |
| Lock file | A file recording the exact version and hash of every installed package |
| `npm ci` | A clean install that follows the lock file exactly |
| Hoisting | Placing shared packages at the top of `node_modules` |
| Phantom dependency | A package you import without declaring it |
| Bare specifier | An import name without `./` or `/`, such as `"zod"` |
| Workspace | A package inside a monorepo, linked locally |
| Monorepo | One repository containing several related projects |
| CommonJS | Node's original module system: `require` and `module.exports` |
| ES module | The JavaScript standard module system: `import` and `export` |
| Tree shaking | Removing unused exports from a bundle |
| `tsconfig.json` | The TypeScript compiler and editor configuration |
| `target` / `lib` | Output syntax version / built-in APIs TypeScript assumes exist |
| Module resolution | The rules for finding the file an import refers to |
| Path alias | A short import prefix such as `@/` mapped to a folder |
| Linter | A tool that finds likely bugs and rule violations without running code |
| Formatter | A tool that rewrites code into a consistent layout |
| Environment variable | A named setting passed to a process from outside the code |
| Build-time configuration | Values baked into the output during the build |
| Runtime configuration | Values read when the program starts |
| `pubspec.yaml` | The description file of a Dart/Flutter project |
| Build number | The `+N` in a Flutter version, which must increase for each store upload |
| Virtual environment | A private folder of Python packages for one project |
| `pyproject.toml` | The standard description file of a Python project |
| Build | Turning source files into runnable output |
| Source map | A file mapping compiled code positions back to the original source |

## Exercises

1. Open your portfolio's `package.json`. For each script, write what it runs and which config file that tool reads. Explain why the versions have no `^`.
2. Create a folder, run `npm init -y`, and add `prebuild`, `build` and `postbuild` scripts that print messages. Run `npm run build` and confirm the order.
3. Use `npx semver -r` to check which of `1.2.3`, `1.3.0`, `2.0.0` and `0.9.9` satisfy `^1.2.3`, `~1.2.3` and `>=1.2.3 <2`. Then do the same for `^0.2.3`.
4. In a test project, install a package, delete `node_modules`, and compare `npm install` with `npm ci` after you manually change a version in `package.json` without updating the lock file. Explain the difference in behaviour.
5. Run `npm ls` and `npm explain` on one package in your portfolio project. Find one package that appears more than once in the tree, and explain why.
6. Write the same two-function module as CommonJS (`.cjs`) and as an ES module (`.mjs`). Import each from the other kind and note what works on your Node.js version.
7. Create a TypeScript project with TypeScript 7, `src/index.ts` and `"outDir": "./dist"`. Run `tsc` without `rootDir` and read the error, then fix it. Add `"noUncheckedIndexedAccess": true` and fix the new errors.
8. In the same project, add a `paths` alias, compile, and run the output with Node.js. Explain the error, then replace the alias with a `package.json` `"imports"` entry and make it run.
9. Fix the `.gitignore` of a Next.js project so that `.env.example` is committed while all other `.env*` files stay ignored. Verify with `git check-ignore -v`.
10. Write an `.env.example` and a Zod schema that validates `process.env` at startup for the BloodBridge NestJS API (`DATABASE_URL`, `JWT_SECRET` with at least 32 characters, `PORT` as a number with default 3000).
11. Add an image and a custom Urdu font to a Flutter app through `pubspec.yaml`, and turn on `strict-casts` and `strict-inference` in `analysis_options.yaml`. Run `flutter analyze` and fix what it reports.
12. Create a FastAPI project with `uv init`, add `fastapi[standard]` and a `dev` group with `pytest`, and compare the generated `pyproject.toml` and `uv.lock` with `package.json` and `package-lock.json`.
13. Build a small pnpm (or npm) workspace with `packages/shared` exporting a Zod schema and `apps/api` importing it. Add a `turbo.json` so `shared` builds first, then run the build twice and confirm the second run is a cache hit.
14. Draw the file-connection diagram for one of your own projects (NOX, Pillpoint or ScamShield AI), like the one in section 8.17, and list which files contain build-time and which contain runtime configuration.

## Interview questions

> **Interview:** What is the difference between `dependencies`, `devDependencies` and `peerDependencies`?

`dependencies` are packages the application or library needs at runtime, so they are installed in every environment, including production installs with `npm ci --omit=dev`. `devDependencies` are needed only for development, building and testing, such as TypeScript, ESLint, Vitest and type packages, and are skipped in production installs. `peerDependencies` are declared by plugins and libraries that must share a single copy of a framework with the host application, such as a React component library declaring `react`; the host provides the package, and npm 7 or later installs missing peers automatically and warns about conflicts. Putting a runtime package in `devDependencies` is a common cause of `Cannot find module` errors in Docker images.

> **Interview:** Explain semantic versioning and the difference between `^1.2.3` and `~1.2.3`.

Semantic versioning uses MAJOR.MINOR.PATCH: the major number changes for breaking changes, the minor for backwards-compatible features, and the patch for backwards-compatible fixes. `^1.2.3` allows any version from 1.2.3 up to, but not including, 2.0.0, so minor and patch updates. `~1.2.3` allows only patch updates, from 1.2.3 up to 1.3.0. For versions below 1.0.0 the caret is stricter: `^0.2.3` allows only 0.2.x, because pre-1.0 minor versions may break. Ranges say what is acceptable, but the lock file decides what is actually installed.

> **Interview:** Why do we commit lock files, and when do you use `npm ci`?

A lock file records the exact version, source and integrity hash of every package in the dependency tree, including transitive dependencies. Committing it means every developer, CI run and production build installs the same code, and tampered downloads are rejected because the hash does not match. `npm ci` deletes `node_modules` and installs exactly what the lock file says, failing if it disagrees with `package.json`, without modifying anything. It is the right command for CI, Docker builds and any automated install, while `npm install` is for developers deliberately adding or updating dependencies.

> **Interview:** What is the difference between CommonJS and ES modules?

CommonJS is Node's original module system: `require()` loads a module synchronously when that line runs, exports are assigned to `module.exports`, and `__dirname` and `__filename` are available. ES modules are the language standard: `import` and `export` are static declarations resolved before code runs, which allows tree shaking and static analysis, and they support top-level `await` and `import.meta`. They work in browsers and Node.js. Node.js decides per file using the extension (`.mjs`, `.cjs`) or the `type` field in the nearest `package.json`. Modern Node.js versions can `require()` ES modules without top-level `await`, which removed most of the old interop pain, but new projects should simply use ES modules.

> **Interview:** Your TypeScript project uses `paths` aliases. The editor is happy, but `node dist/main.js` fails with "Cannot find module". Why?

`paths` only tells the TypeScript type checker how to resolve imports; `tsc` does not rewrite import specifiers in the emitted JavaScript. The compiled file still contains `import ... from "@/lib/geo.js"`, and Node.js has no idea what `@/` means. Bundlers such as Next.js, Vite and esbuild read `paths` and rewrite imports, which is why aliases work in frontend apps. For Node.js services, the options are to use Node's native subpath imports in `package.json` with names like `#src/*`, which TypeScript also understands, to use a bundler or alias-rewriting build step, or to use relative imports.

> **Interview:** What does `"strict": true` do in `tsconfig.json`, and what would you add beyond it?

It enables a family of checks at once: `strictNullChecks`, `noImplicitAny`, `strictFunctionTypes`, `strictBindCallApply`, `strictPropertyInitialization`, `useUnknownInCatchVariables` and `alwaysStrict`, so `null` and `undefined` must be handled, nothing becomes `any` silently, and caught errors are `unknown`. Since TypeScript 6 it is the default. Beyond it I would add `noUncheckedIndexedAccess`, so array and record lookups include `undefined`, and often `noImplicitReturns`, `noFallthroughCasesInSwitch` and `exactOptionalPropertyTypes`, plus `noEmitOnError` for projects where `tsc` produces the deployed output.

> **Interview:** How do you manage configuration and secrets across environments?

Configuration that varies by environment or is secret is passed in as environment variables, never hard-coded or committed. In development the values come from an uncommitted `.env` file, and a committed `.env.example` documents every variable name. In staging and production they come from the hosting platform's secret store or CI secrets. The application validates all variables at startup with a schema so a missing value fails the deploy immediately. I also distinguish build-time values, such as Next.js `NEXT_PUBLIC_` variables or Flutter `--dart-define` values, which are inlined into client code and therefore public, from runtime server-side values, which is where secrets must live. If a secret is ever committed, I rotate it, because Git history keeps it.

> **Interview:** What is a monorepo, and what problems do workspaces and Turborepo solve?

A monorepo is a single repository containing several related projects, for example a web app, an API and shared packages. Workspaces let the package manager treat each folder as a package and link local packages into each other's `node_modules`, so shared code such as Zod schemas and types is used directly without publishing, and there is one lock file for everything. Turborepo understands the dependency graph between packages, runs tasks such as build and test in topological order and in parallel, and caches outputs by hashing inputs, so unchanged packages are not rebuilt locally or in CI. The trade-off is more tooling and the need to keep CI selective as the repository grows.
