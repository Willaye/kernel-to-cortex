# Chapter 32: Git and GitHub

Every project in this book lives in a Git repository. Your portfolio site, the NOX API, the BloodBridge Flutter app and the ScamShield AI backend are all folders that Git watches. Git remembers every version of every file, lets you try an idea on a branch without breaking the working code, lets three developers change the same project at the same time, and lets you go back to last Tuesday when today's change breaks production. GitHub adds the team layer on top: a shared copy of the repository, pull requests for code review, issues for planning and GitHub Actions for automatic testing and deployment.

Most developers learn five Git commands (`add`, `commit`, `push`, `pull`, `clone`) and then panic the first time they see a merge conflict, a "detached HEAD" warning or a rejected push. The panic comes from not knowing what Git is doing underneath. Once you understand that Git is a small database of snapshots with movable labels pointing into it, every command becomes predictable, and almost every disaster becomes recoverable.

This chapter starts with why version control exists and how Git stores data inside the `.git` folder. Then it walks through the daily commands, branching, merging, conflicts, rebasing and undoing mistakes. The second half covers GitHub: SSH keys, pull requests, code review, branch protection, a first look at GitHub Actions, branching strategies, versioning and releases. It ends with a disaster recovery guide and a complete feature walk-through on BloodBridge, from issue to tagged release.

**What you will learn in this chapter**

- What version control is, and the problem Git solved compared with CVS and Subversion
- How Git works inside: snapshots, blobs, trees, commits, SHA hashes, refs and `HEAD`
- The three areas: working tree, staging area (index) and repository
- Installing and configuring Git properly, including line endings and your default branch
- The daily loop: `init`, `clone`, `status`, `add`, `commit`, `log`, `diff`, `show`, `blame`
- Writing good commit messages and following Conventional Commits
- Undoing work safely with `restore`, `commit --amend`, `reset` (soft, mixed, hard) and `revert`
- `.gitignore` and keeping secrets and build output out of history
- Branches, `switch`, fast-forward and three-way merges, and resolving merge conflicts step by step
- Rebase vs merge, interactive rebase, `cherry-pick`, `stash`, `bisect` and the `reflog`
- Tags, releases, semantic versioning and changelogs
- Remotes: `fetch` vs `pull`, `push`, upstream branches and `--force-with-lease`
- GitHub: SSH keys, the `gh` CLI, pull requests, code review, issues, forks, branch protection and CODEOWNERS
- A preview of GitHub Actions (covered fully in Chapter 34)
- Branching strategies: GitHub flow, Git flow and trunk-based development
- Git hooks with Husky, lint-staged and commitlint
- Removing a committed secret, Git LFS for large files, and recovering from common disasters

> **Analogy:** Think of a Git repository as a photo album of your project. Every commit is a photograph of the whole project at one moment, with a caption (the message), the photographer's name and the date. The staging area is the table where you arrange things before you take the photo. A branch is a sticky note that says "this storyline continues from this photo". `HEAD` is your finger, pointing at the photo you are looking at right now. GitHub is a shared copy of the album in a library, where the whole team can add photos and comment on each other's. We will come back to this album throughout the chapter.

## 32.1 Version control and the problem Git solved

**Version control** is a system that records changes to files over time, so you can see who changed what, when and why, and so you can return to any earlier version. A **version control system** (VCS) is the software that does this. Git is a VCS. GitHub is a website that hosts Git repositories; it is not Git itself.

Without version control, people do this:

```text
pillpoint/
├── pillpoint-final.zip
├── pillpoint-final-2.zip
├── pillpoint-final-REALLY-final.zip
├── pillpoint-working-before-maps.zip
└── pillpoint-ahmed-changes-merged-maybe.zip
```

Nobody knows which zip is the real one, what changed between them, or how to combine Ahmed's changes with yours. Version control replaces all of these with one folder and a complete, searchable history.

> **The problem it solved:** Early version control tools such as RCS tracked single files on one machine. **CVS** (Concurrent Versions System, from the late 1980s) and later **Subversion** (SVN, started in 2000) put the history on one central server. Every commit, log and diff needed a network connection to that server; branches were slow, expensive copies of folders, so teams avoided them; and if the server died, the history died with it. The Linux kernel team had thousands of contributors and used a proprietary distributed tool called **BitKeeper** for free. In 2005 that free licence was withdrawn. **Linus Torvalds**, the creator of Linux, wrote Git in a few weeks in April 2005, with three goals: it had to be very fast, fully distributed (every developer has the full history) and impossible to corrupt silently. **Junio Hamano** took over as maintainer a few months later and still leads the project. **GitHub** launched in 2008 and made Git social: anyone could host a repository, fork someone else's and send changes back with a pull request. Microsoft bought GitHub in 2018. Today Git is the standard version control system almost everywhere.

### Centralised vs distributed

```text
CENTRALISED (CVS, SVN)               DISTRIBUTED (Git)

      ┌───────────────┐              ┌───────────────┐
      │ Central server│              │ GitHub (copy) │
      │ (full history)│              │ (full history)│
      └───┬───────┬───┘              └───┬───────┬───┘
          │       │                      │       │
     ┌────┴──┐ ┌──┴────┐            ┌────┴──┐ ┌──┴────┐
     │ You   │ │ Ahmed │            │ You   │ │ Ahmed │
     │ files │ │ files │            │ full  │ │ full  │
     │ only  │ │ only  │            │history│ │history│
     └───────┘ └───────┘            └───────┘ └───────┘
```

> **Difference:** **Centralised vs distributed version control.** In a centralised system (SVN) there is one true repository on a server; your laptop holds only the files of one version, so most commands need the network. In a distributed system (Git) every clone is a full repository with the complete history. You can commit, branch, view history and diff on a plane with no internet. Sharing happens later with `push` and `pull`. The "central" GitHub repository is central only by team agreement, not by design.

> **Difference:** **Git vs GitHub.** Git is a free, open-source program that runs on your computer and manages a repository. GitHub is a company and a website that stores Git repositories online and adds collaboration features: pull requests, issues, Actions, permissions. GitLab, Bitbucket, Gitea and Azure DevOps are alternatives to GitHub. You can use Git for years without GitHub; you cannot use GitHub's repository features without Git.

### What Git gives you in daily work

- **History:** every change with author, date and reason.
- **Undo:** return any file, or the whole project, to any earlier state.
- **Branches:** work on a feature in isolation, then merge it when it is ready.
- **Collaboration:** several people change the same code and Git combines their work.
- **Blame and search:** find which commit introduced a line or a bug.
- **Backup:** every clone is a full copy; GitHub is an off-site copy.
- **Automation:** CI/CD pipelines start from Git events such as a push or a pull request.

> **In one line:** Git is a distributed version control system that records snapshots of your project so you can track, share, combine and undo changes.

## 32.2 How Git works inside

You can use Git without knowing its internals, but you cannot use it confidently. This section is short and pays for itself many times.

### Snapshots, not differences

Older systems stored each version as a list of changes (deltas) from the previous version. Git thinks in **snapshots**. Each commit records what every tracked file looked like at that moment. If a file did not change, Git does not store it again; it simply points to the same stored copy as before. This makes switching branches and viewing old versions very fast.

```text
Commit 1         Commit 2         Commit 3
─────────        ─────────        ─────────
README  (A)      README  (A) ──── same file, stored once
app.ts  (B)      app.ts  (B2)     app.ts  (B3)
db.ts   (C)      db.ts   (C)      db.ts   (C2)
```

### The `.git` folder

When you run `git init`, Git creates a hidden `.git` folder. That folder **is** the repository. Everything else in your project folder is just the current checked-out copy of the files.

```text
my-project/
├── .git/                 the repository (history, branches, config)
│   ├── HEAD              which branch you are on
│   ├── config            settings for this repository (remotes etc.)
│   ├── index             the staging area (a binary file)
│   ├── objects/          every blob, tree and commit, compressed
│   ├── refs/
│   │   ├── heads/        local branches: one small file per branch
│   │   ├── remotes/      remote-tracking branches (origin/main)
│   │   └── tags/         tags
│   ├── logs/             the reflog: where HEAD and branches have been
│   └── hooks/            sample scripts Git can run on events
├── src/
└── package.json
```

> **Warning:** Deleting the `.git` folder deletes the entire history of the project, every branch and every unpushed commit. Your current files stay, but Git forgets everything about them. Never delete `.git` to "fix" a problem; there is almost always a proper command.

### The four object types

Git stores everything as **objects** in `.git/objects`. There are four kinds.

| Object | What it stores | Album analogy |
|---|---|---|
| **Blob** | The contents of one file (no name, no date) | The printed picture of one item |
| **Tree** | A folder: a list of names, each pointing to a blob or another tree | The layout page saying which pictures go where |
| **Commit** | A pointer to one top-level tree, the parent commit(s), author, committer, date and message | The photo plus its caption and date |
| **Tag** (annotated) | A pointer to a commit with a name, message and tagger | A gold sticker saying "Version 1.0" |

```text
commit 7c1e9a2  "feat: add donor search"
│  author: Willaye  date: ...
│  parent: 3b8f0d4
│
└── tree (project root)
    ├── blob  package.json
    ├── blob  README.md
    └── tree  src/
        ├── blob  main.ts
        └── tree  donors/
            ├── blob  donors.service.ts
            └── blob  donors.controller.ts
```

### SHA hashes: names made from contents

Each object is named by a **hash** of its contents. A hash function turns any data into a fixed-length fingerprint. Git has traditionally used **SHA-1**, which gives a 40-character hexadecimal name such as `7c1e9a2f0b...`. The same content always gives the same hash; changing one byte gives a completely different hash. Newer Git versions also support SHA-256 repositories, but SHA-1 is still the default you will meet on GitHub.

This design has big consequences:

- **Integrity.** If a file in history were corrupted, its hash would no longer match and Git would notice.
- **History cannot be changed silently.** A commit's hash includes its tree and its parent's hash. Changing an old commit changes its hash, which changes every child's hash. This is why "rewriting history" creates *new* commits.
- **Deduplication.** Two identical files anywhere in history are stored once.
- **Short names.** You can use the first 7 or so characters (`7c1e9a2`) as long as they are unique in the repository.

You can see the objects yourself:

```bash
git cat-file -t HEAD            # type of the object HEAD points to: "commit"
git cat-file -p HEAD            # print the commit: tree, parent, author, message
git cat-file -p 'HEAD^{tree}'   # print the root tree: modes, types, hashes, names
git rev-parse HEAD              # the full 40-character hash of the current commit
```

A real commit object looks like this:

```text
tree 5f7b0b56ec1df27f8667b42acb65655ddbfe7c68
parent 3b8f0d41a9e2c7d5b1f0e8a6c4d2b9e7f1a3c5d8
author Willaye Haider <willaye@example.com> 1794071769 +0500
committer Willaye Haider <willaye@example.com> 1794071769 +0500

feat(donors): add 10 km radius search
```

> **Try it:** In a scratch folder run `git init`, create a file, `git add` it and `git commit -m "first"`. Then run `git cat-file -p HEAD` and follow the tree hash with `git cat-file -p <tree-hash>`, then the blob hash. You have just walked the object database by hand.

> **From the past:** In February 2017 researchers from Google and the CWI institute in Amsterdam announced **SHAttered**, the first public SHA-1 collision: two different PDF files with exactly the same SHA-1 hash. It took a huge amount of computing power, but it proved that SHA-1 could no longer be trusted as a unique fingerprint. Git names every object with a hash, so the result worried many people. Within months Git switched to a hardened SHA-1 implementation that detects this kind of collision attack and refuses such objects, and work on SHA-256 repositories sped up. The lesson for you: a security design is only as strong as its oldest building block, and good projects plan their move away from a weak algorithm before attacks on it become cheap.

### Refs and HEAD: labels on commits

Hashes are hard to remember, so Git gives commits human names called **refs** (references). A ref is a tiny file containing a commit hash.

- A **branch** is a ref in `.git/refs/heads/`. The file `.git/refs/heads/main` contains the hash of the latest commit on `main`. When you commit on `main`, Git simply writes the new hash into that file. A branch is a movable label, nothing more.
- A **tag** is a ref in `.git/refs/tags/` that normally never moves.
- A **remote-tracking branch** such as `origin/main` is Git's memory of where `main` was on GitHub the last time you talked to it.
- **`HEAD`** is a special ref that says "where you are". Usually it points to a branch (`ref: refs/heads/main`), and the branch points to a commit.

```text
               HEAD
                │
                ▼
               main            feature/search
                │                    │
                ▼                    ▼
  A ◄──── B ◄──── C            D ◄── E
                  ▲            │
                  └────────────┘
       (each commit points back to its parent)
```

```bash
cat .git/HEAD                # ref: refs/heads/main
cat .git/refs/heads/main     # 7c1e9a2f0b... (may be in .git/packed-refs instead)
git branch -v                # every local branch with its latest commit
```

> **Key idea:** A commit is a permanent snapshot with a parent. A branch is a movable label pointing at one commit. `HEAD` points at the branch you are on. Almost every Git command either creates commits or moves labels.

### Detached HEAD

If you check out a commit directly (`git switch --detach 3b8f0d4`) or a tag, `HEAD` points straight at a commit instead of a branch. Git calls this **detached HEAD**. It is safe for looking around. If you commit in this state, the new commits have no branch label and can be lost when you switch away. To keep them, create a branch: `git switch -c rescue-work`.

> **In one line:** Git is a content-addressed database of snapshots (blobs, trees, commits) named by their hashes, with branches and `HEAD` as small movable labels pointing into it.

> **Looking ahead:** Git already supports repositories that use SHA-256 instead of SHA-1, and the Git project has discussed making SHA-256 the default for new repositories in a future major release. The hard part is not Git itself but the hosts and tools around it, such as GitHub, CI systems and editors, which often assume 40-character hashes. Expect a slow transition over several years, with tools that can handle both formats side by side. What to learn now: never hard-code the length of a commit hash in your scripts, and use `git rev-parse` to turn names into hashes instead of parsing them yourself.

## 32.3 The three areas: working tree, staging area and repository

Every file change passes through three places.

| Area | Also called | What it is |
|---|---|---|
| **Working tree** | Working directory | The real files you see and edit in VS Code |
| **Staging area** | Index, cache | A draft of the next commit, stored in `.git/index` |
| **Repository** | Local repo, commit history | The commits stored in `.git/objects` |

```text
  Working tree          Staging area            Repository
 (your files)           (next commit draft)     (history)
 ─────────────          ────────────────        ──────────────
      │   git add <file>        │                     │
      │ ──────────────────────► │                     │
      │                         │   git commit        │
      │                         │ ──────────────────► │
      │                                               │
      │   git restore <file>    (discard edits)       │
      │ ◄──────────────────────  from staging area    │
      │                                               │
      │   git restore --staged <file> (unstage)       │
      │                         ◄──────────────────── │
      │   git switch / checkout (load a snapshot)     │
      │ ◄──────────────────────────────────────────── │
```

Each file in the working tree is in one of these states:

- **Untracked:** Git has never seen it. New files start here.
- **Tracked and unmodified:** same as in the last commit.
- **Modified:** changed in the working tree but not staged.
- **Staged:** the change is in the index and will go into the next commit.

> **Analogy:** In the photo album, the working tree is your messy room. The staging area is the table where you carefully place only the items you want in the next photo. The commit is pressing the shutter. You can rearrange the table as often as you like before pressing the button.

### Why have a staging area at all?

The staging area lets you make **small, focused commits** from a messy working tree. Suppose you fixed a bug in `donors.service.ts` and also started an unrelated refactor in `auth.module.ts`. You can stage only the bug fix and commit it with a clear message, then continue the refactor. You can even stage part of a file with `git add -p` (section 32.6).

> **Difference:** **Working tree vs staging area vs repository.** The working tree is what is on disk now. The staging area is what *would* be committed if you ran `git commit` now. The repository is what has *been* committed. `git diff` compares working tree to staging area; `git diff --staged` compares staging area to the last commit; `git diff HEAD` compares working tree to the last commit.

> **In one line:** Changes move from the working tree to the staging area with `git add`, and from the staging area into history with `git commit`.

## 32.4 Installing and configuring Git

### Installing

```bash
# Ubuntu / Debian / WSL
sudo apt update && sudo apt install git

# macOS (Homebrew); Xcode Command Line Tools also include a Git
brew install git

# Windows: install "Git for Windows" from git-scm.com (includes Git Bash),
# or use Git inside WSL 2 (Chapter 3)

git --version                 # git version 2.43.0 or newer
```

### Who you are

Every commit records a name and an email. Set them once per machine:

```bash
git config --global user.name "Syeda Willaye Haider"
git config --global user.email "willaye@example.com"
```

> **Tip:** Use the same email as your GitHub account, or GitHub's private "noreply" address (Settings → Emails). GitHub links commits to your profile by email, so the green contribution squares on your profile only count commits with an email it recognises.

### Settings worth setting on day one

```bash
git config --global init.defaultBranch main       # new repos start on "main"
git config --global core.editor "code --wait"     # use VS Code for messages
git config --global pull.rebase false             # pull = fetch + merge (explicit)
git config --global push.autoSetupRemote true     # first push sets upstream
git config --global fetch.prune true              # forget deleted remote branches
git config --global rerere.enabled true           # remember conflict fixes
git config --global diff.colorMoved zebra         # show moved lines differently

# Line endings: very important on teams that mix Windows and Linux/macOS
git config --global core.autocrlf input           # Linux / macOS / WSL
# git config --global core.autocrlf true          # Windows (Git for Windows)
```

Each line explained:

| Setting | What it does |
|---|---|
| `init.defaultBranch main` | `git init` creates `main` instead of the old default `master` |
| `core.editor` | Which editor opens for commit messages and interactive rebase. `--wait` makes Git wait until you close the tab |
| `pull.rebase false` | Makes `git pull` merge, and stops Git asking which mode you want. Many teams prefer `true` (section 32.20) |
| `push.autoSetupRemote true` | The first `git push` of a new branch creates it on the remote and links them, so you do not need `-u origin <branch>` |
| `fetch.prune true` | When a branch is deleted on GitHub, your `origin/<branch>` copy is removed on the next fetch |
| `rerere.enabled true` | "Reuse recorded resolution": if you solve the same conflict again, Git applies your earlier fix |
| `core.autocrlf` | Converts Windows line endings (CRLF) to Unix line endings (LF) when committing, so diffs do not show every line changed |

### Where configuration lives

| Level | File | Command flag | Applies to |
|---|---|---|---|
| System | `/etc/gitconfig` | `--system` | Every user on the machine |
| Global | `~/.gitconfig` | `--global` | All your repositories |
| Local | `.git/config` | `--local` (default) | This repository only |

Local overrides global, and global overrides system.

```bash
git config --list --show-origin        # every setting and which file it came from
git config user.email                  # the value Git will actually use here
git config --global --edit             # open ~/.gitconfig in your editor
```

Your `~/.gitconfig` ends up looking like this. It uses the INI format:

```ini
[user]
	name = Syeda Willaye Haider
	email = willaye@example.com
[init]
	defaultBranch = main
[core]
	editor = code --wait
	autocrlf = input
[pull]
	rebase = false
[push]
	autoSetupRemote = true
[fetch]
	prune = true
[rerere]
	enabled = true
[alias]
	st = status -sb
	lg = log --oneline --graph --decorate --all
	last = log -1 --stat
	unstage = restore --staged
```

The `[alias]` section creates shortcuts: `git lg` now draws the whole branch graph.

> **Tip:** If you use one laptop for client work and personal projects, you can switch identity per folder with `includeIf`. Add `[includeIf "gitdir:~/work/"]` with `path = ~/.gitconfig-work` to `~/.gitconfig`, and put the work email in `~/.gitconfig-work`. Every repository under `~/work/` then commits with the client email automatically.

### Line endings with `.gitattributes`

`core.autocrlf` depends on each developer's machine. A `.gitattributes` file in the repository makes the rule the same for everyone:

```text
# .gitattributes
# Normalise text files to LF in the repository and on disk
* text=auto eol=lf
# Windows scripts keep CRLF
*.bat text eol=crlf
# Never touch binary files
*.png binary
*.jpg binary
```

Comments in `.gitattributes` must be on their own line; text after a pattern on the same line is read as more attributes.

> **In one line:** Set your name, email, default branch, editor and line-ending rules once, and Git behaves the same way in every project.

## 32.5 Starting a repository: `init` and `clone`

There are two ways to get a repository: create a new one, or copy an existing one.

### `git init`: a new repository

```bash
mkdir bloodbridge-api && cd bloodbridge-api
git init                         # creates .git/ and starts on branch main
git status                       # "No commits yet"
```

Most project generators run `git init` for you. `npx create-next-app@latest`, `nest new` and `flutter create` all create a repository (Flutter only creates the `.gitignore`; run `git init` yourself), usually with a sensible `.gitignore` and sometimes a first commit.

> **Common mistake:** Running `git init` in your home folder or on the Desktop by accident. Git then treats every file in that folder and below as part of one giant repository, and `git status` in any project shows thousands of untracked files. Check with `git rev-parse --show-toplevel`, which prints the root of the current repository. If it says `/home/willaye`, remove that stray repository with `rm -rf ~/.git` after checking that it is not one you need.

### `git clone`: copy an existing repository

```bash
git clone git@github.com:willaye/bloodbridge-api.git          # over SSH
git clone https://github.com/willaye/bloodbridge-api.git      # over HTTPS
git clone git@github.com:willaye/bloodbridge-api.git api      # into folder "api"
git clone --depth 1 https://github.com/vercel/next.js.git     # only the latest commit
```

`clone` does four things:

1. Creates a folder and a `.git` inside it.
2. Downloads every object (the full history).
3. Adds a remote called `origin` pointing at the URL.
4. Creates a local `main` branch tracking `origin/main` and checks it out.

> **Difference:** **`git init` vs `git clone`.** `init` creates an empty repository with no history and no remote; you use it for a brand-new project. `clone` copies an existing repository with all its history and sets up `origin` for you; you use it to start working on a project that already exists on GitHub.

> **Difference:** **Full clone vs shallow clone.** A normal clone downloads the whole history. `--depth 1` downloads only the latest snapshot, which is much faster for huge repositories and in CI, but `git log`, `blame` and `bisect` cannot see older commits. You can deepen it later with `git fetch --unshallow`.

### A first commit, end to end

```bash
cd ~/Desktop
mkdir git-practice && cd git-practice
git init
echo "# Git practice" > README.md
git status                       # README.md is untracked
git add README.md                # stage it
git status                       # "Changes to be committed"
git commit -m "docs: add README"
git log --oneline                # a1b2c3d (HEAD -> main) docs: add README
```

> **In one line:** `git init` starts a new history in the current folder; `git clone` copies an existing history and connects it to its remote.

## 32.6 The everyday loop: `status`, `add` and `commit`

Ninety per cent of your Git time is this loop:

```text
   edit files
       │
       ▼
   git status        (what changed?)
       │
       ▼
   git diff          (exactly how?)
       │
       ▼
   git add ...       (choose what goes in)
       │
       ▼
   git commit        (save the snapshot with a message)
       │
       ▼
   git push          (share it, section 32.20)
```

### `git status`

```bash
git status            # full explanation, with hints for what to do next
git status -sb        # short form with branch info
```

The short form uses two columns: the left is the staging area, the right is the working tree.

```text
## main...origin/main [ahead 1]
M  src/donors/donors.service.ts    staged change
 M src/auth/auth.module.ts         modified, not staged
MM src/app.module.ts               staged, then modified again
A  src/donors/dto/search.dto.ts    new file, staged
D  src/old.ts                      deleted, staged
?? notes.txt                       untracked
```

> **Tip:** Run `git status` before and after every Git command while you are learning. It tells you which branch you are on, whether you are ahead of or behind GitHub, what is staged, and it prints the exact command to undo most things.

### `git add`

```bash
git add src/donors/donors.service.ts    # stage one file
git add src/donors/                     # stage a whole folder
git add .                               # stage everything in this folder and below
git add -A                              # stage everything in the repo, incl. deletions
git add -p                              # choose hunk by hunk (patch mode)
git add -u                              # stage changes to tracked files only
```

`git add -p` shows each changed block (**hunk**) and asks what to do:

| Key | Meaning |
|---|---|
| `y` | Stage this hunk |
| `n` | Do not stage this hunk |
| `s` | Split it into smaller hunks |
| `e` | Edit the hunk by hand |
| `q` | Quit; keep what you chose so far |
| `?` | Help |

> **Common mistake:** Using `git add .` without looking first. This is how `.env` files, `node_modules`, a 300 MB video or a half-finished debug `console.log` end up in history. The fix is a habit: run `git status` and `git diff --staged` before every commit, and keep a proper `.gitignore` (section 32.10).

### `git commit`

```bash
git commit -m "fix(donors): exclude donors inside the 90-day cooldown"
git commit                       # opens your editor for a longer message
git commit -am "chore: bump version"   # stage modified TRACKED files and commit
git commit --amend               # replace the last commit (section 32.9)
git commit --amend --no-edit     # add staged changes to it, keep the message
git commit -v                    # show the diff in the editor while you write
```

> **Difference:** **`git commit -a` vs `git add -A && git commit`.** `commit -a` stages modifications and deletions of files Git already tracks, but it ignores new untracked files. `git add -A` stages new files too. If you create `search.dto.ts` and run `git commit -am "..."`, the new file is silently left out.

### What makes a good commit

- **One logical change.** "Add the radius filter" is one commit; "radius filter, fix typo in login, upgrade Prisma" is three.
- **It builds and passes tests.** Each commit should leave the project working, so `git bisect` (section 32.18) and reverts stay useful.
- **Small enough to review.** A few dozen to a few hundred lines is easy to read; 3,000 lines is not.
- **A clear message** that says why (section 32.7).

> **Real-world example:** In NOX you fix a bug where devices that lose GPS for two minutes are wrongly marked "offline", and in the same session you rename some variables in the alerts module. Commit them separately: `fix(tracking): use 5-minute heartbeat timeout before marking offline` and `refactor(alerts): rename deviceRef to deviceId`. Weeks later, if the timeout causes a new problem, you can revert the fix alone without undoing the rename.

> **In one line:** Check with `status` and `diff`, choose with `add`, save with `commit`, and keep each commit to one logical change.

## 32.7 Writing good commit messages and Conventional Commits

The code says **what** changed; the commit message must say **why**. In a year, `git log` and `git blame` are how you and your teammates will understand decisions.

### The shape of a message

```text
fix(donors): skip donors inside the 90-day cooldown       ← subject line

The search returned donors who gave blood less than 90 days ago,
so hospitals were contacting people who cannot donate yet.

Filter on lastDonationAt in the Prisma query and add a unit test
for the boundary (exactly 90 days).                         ← body

Closes #42                                                   ← footer
```

Rules most teams follow:

1. Subject line of about 50 characters, at most around 72.
2. Imperative mood: "add", "fix", "remove", as if completing "If applied, this commit will ...". Not "added" or "adding".
3. No full stop at the end of the subject.
4. A blank line between subject and body.
5. Body lines wrapped at about 72 characters; explain why and any trade-offs.
6. Footers for references: `Closes #42`, `Refs #17`, `Co-authored-by: Name <email>`.

| Bad message | Why it is bad | Better |
|---|---|---|
| `fix` | Fix what? | `fix(auth): refresh token before it expires` |
| `changes` | Says nothing | `feat(search): add blood group filter` |
| `WIP` | Unfinished work in shared history | Squash it before merging (section 32.15) |
| `Fixed the bug Ahmed found yesterday in the thing` | Depends on memory; vague | `fix(map): stop pharmacy markers flickering on zoom` |
| `Update donors.service.ts` | GitHub's default; the diff already shows the file | `perf(donors): add index-backed radius query` |

### Conventional Commits

> **The problem it solved:** Free-form messages are fine for humans but useless for tools. Large projects wanted to generate release notes automatically and decide whether a release was a patch, a feature or a breaking change. The Angular team's commit message convention (`type(scope): subject`) became popular for this, and the Conventional Commits specification grew out of it as a general, tool-independent standard.

**Conventional Commits** is a widely used specification for commit messages. It makes the type of each change machine-readable, so tools can generate changelogs and choose the next version number automatically (section 32.19).

```text
<type>(<optional scope>): <description>

[optional body]

[optional footer(s)]
```

| Type | Use it for | Version effect |
|---|---|---|
| `feat` | A new feature for users | Minor (1.**4**.0) |
| `fix` | A bug fix | Patch (1.4.**1**) |
| `docs` | Documentation only | None |
| `style` | Formatting, whitespace; no logic change | None |
| `refactor` | Code change that neither fixes a bug nor adds a feature | None |
| `perf` | Performance improvement | Patch (usually) |
| `test` | Adding or fixing tests | None |
| `build` | Build system or dependencies (`package.json`, Dockerfile) | None |
| `ci` | CI configuration (GitHub Actions workflows) | None |
| `chore` | Maintenance that does not touch src or tests | None |
| `revert` | Reverts an earlier commit | Depends |

A **breaking change** (one that forces users of your API or package to change their code) is marked with `!` after the type or scope, or with a `BREAKING CHANGE:` footer. It means a major version bump (**2**.0.0).

```text
feat(api)!: return donors as a paginated object

BREAKING CHANGE: GET /donors now returns { items, nextCursor }
instead of a plain array. The Flutter app must be updated to 2.0.
```

Real examples from the reader's projects:

```text
feat(alerts): send FCM push when a matching donor is within 10 km
fix(lock): retry remote unlock command when the socket reconnects
perf(search): use PostGIS ST_DWithin instead of filtering in Node
docs(readme): explain how to set NEXT_PUBLIC_SITE_URL
refactor(scam): move prompt templates into prompts/ folder
test(cooldown): cover donors exactly 90 days after last donation
build(deps): upgrade prisma to the latest 7.x release
ci: run flutter analyze on every pull request
```

> **Tip:** Write the subject so that it completes the sentence "This commit will ...". "This commit will add blood group filter" reads well; "This commit will added filter" does not. That one test fixes most messages.

> **Note:** Section 32.29 shows how to enforce Conventional Commits automatically with commitlint and a Git hook, so a badly formed message is rejected before the commit is created.

> **In one line:** A commit message is a short imperative subject that says what, and a body that says why; Conventional Commits adds a type such as `feat` or `fix` so tools can read it.

## 32.8 Looking at history: `log`, `show`, `diff` and `blame`

### `git log`

```bash
git log                                   # full log, newest first (q to quit)
git log --oneline                         # one line per commit
git log --oneline --graph --all           # draw every branch as a graph
git log -5                                # last five commits
git log --stat                            # which files changed, and how much
git log -p src/donors/donors.service.ts   # every change to one file, with diffs
git log --follow -- src/utils.ts          # keep following across renames
git log --author="Willaye"                # commits by one author
git log --since="2 weeks ago"             # by date
git log --grep="cooldown"                 # search commit messages
git log -S "ST_DWithin"                   # commits that added/removed this text
git log main..feature/search              # commits on feature not yet on main
git log --format="%h %an %ar %s"          # custom format: hash, author, age, subject
```

A graph looks like this:

```text
*   e4f1a90 (HEAD -> main) Merge branch 'feature/search'
|\
| * 9b2c7d1 (feature/search) feat(search): add blood group filter
| * 51ad3e2 feat(search): add radius query
* | 0c88f2e fix(auth): refresh token before it expires
|/
* 3b8f0d4 chore: initial NestJS project
```

> **Tip:** The `-S` option is called the **pickaxe**. `git log -S "passwordHash" -p` finds the exact commit that first introduced or removed that string, which is often faster than reading `blame` line by line.

### Naming commits: relative references

| Expression | Meaning |
|---|---|
| `HEAD` | The current commit |
| `HEAD~1` or `HEAD~` | The parent of HEAD (one step back) |
| `HEAD~3` | Three commits back, following first parents |
| `HEAD^2` | The second parent of a merge commit |
| `main` | The commit the `main` branch points to |
| `origin/main` | Where `main` was on GitHub at the last fetch |
| `v1.2.0` | The commit a tag points to |
| `7c1e9a2` | A commit by short hash |
| `main@{yesterday}` | Where `main` pointed yesterday (from the reflog) |
| `A..B` | Commits reachable from B but not from A |

### `git show`

```bash
git show                      # the last commit: message and diff
git show 9b2c7d1              # a specific commit
git show HEAD~2:package.json  # the file package.json as it was two commits ago
git show v1.0.0 --stat        # what a release contained
```

### `git diff`

```bash
git diff                      # working tree vs staging area (unstaged changes)
git diff --staged             # staging area vs last commit (what you will commit)
git diff HEAD                 # working tree vs last commit (all changes)
git diff main feature/search  # between two branches
git diff main...feature/search  # what feature changed since it left main
git diff HEAD~3 -- src/       # limit to a folder
git diff --stat               # summary only
git diff --word-diff          # show changed words, not whole lines
```

Reading a diff:

```text
diff --git a/src/donors/donors.service.ts b/src/donors/donors.service.ts
index 4b1d2c3..9a8e7f6 100644
--- a/src/donors/donors.service.ts          ← old version
+++ b/src/donors/donors.service.ts          ← new version
@@ -18,7 +18,8 @@ export class DonorsService {
     return this.prisma.donor.findMany({
       where: {
         bloodGroup,
-        available: true,                    ← removed line
+        isActive: true,                     ← added line
+        lastDonationAt: { lt: cutoff },     ← added line
       },
     });
```

`@@ -18,7 +18,8 @@` means: in the old file this block starts at line 18 and has 7 lines; in the new file it starts at line 18 and has 8 lines.

> **Difference:** **`A..B` (two dots) vs `A...B` (three dots).** In `git log`, `main..feature` lists commits on `feature` that are not on `main`. In `git diff`, `main...feature` shows changes on `feature` since the point where it branched from `main`, ignoring new commits on `main`. That three-dot diff is exactly what a GitHub pull request shows you.

### `git blame`

```bash
git blame src/donors/donors.service.ts            # who last changed each line
git blame -L 40,60 src/donors/donors.service.ts   # only lines 40 to 60
git blame -w -C src/app.module.ts                 # ignore whitespace, detect moved code
```

VS Code shows the same information inline with the GitLens extension, and GitHub has a "Blame" button on every file.

> **Note:** "Blame" sounds negative, but its purpose is finding the commit, and therefore the message, the pull request and the reason, behind a line. Read the commit before judging the code; the decision often made sense at the time.

> **In one line:** `log` lists commits, `show` displays one, `diff` compares any two states, and `blame` tells you which commit last touched each line.

## 32.9 Undoing small things: `restore`, `rm`, `mv` and `--amend`

This section covers everyday undo before you push. Bigger tools (`reset`, `revert`, `reflog`) come in sections 32.17 and 32.18.

### `git restore`: discard or unstage changes

`git restore` and `git switch` were added in Git 2.23 (2019) to split the overloaded `git checkout` into two clearer commands.

```bash
git restore src/app.module.ts            # discard unstaged edits to this file
git restore .                            # discard ALL unstaged edits (careful)
git restore --staged src/app.module.ts   # unstage, but keep the edits on disk
git restore --staged --worktree file.ts  # unstage AND discard
git restore --source=HEAD~2 package.json # bring back the version from 2 commits ago
git restore -p src/app.module.ts         # discard hunk by hunk
```

> **Warning:** `git restore <file>` (without `--staged`) overwrites your working-tree file with the staged or committed version. Uncommitted edits are gone and Git cannot bring them back, because they were never stored as objects. If in doubt, `git stash` first (section 32.16).

> **Difference:** **`git restore` vs `git checkout`.** In old Git, `git checkout` did two unrelated jobs: switching branches (`git checkout main`) and overwriting files (`git checkout -- file.ts`). One typo could destroy work. `git switch` now handles branches and `git restore` handles files. `checkout` still works and you will see it in older tutorials, but prefer the new pair.

### Removing and renaming tracked files

```bash
git rm src/old.ts                 # delete the file and stage the deletion
git rm --cached .env              # stop tracking a file but keep it on disk
git rm -r --cached node_modules   # stop tracking a folder committed by mistake
git mv src/util.ts src/utils.ts   # rename and stage the rename
```

Git does not store renames. It sees "file deleted" plus "file added" and detects that they are similar. `git mv` is a convenience; renaming in VS Code and then running `git add -A` gives the same result.

### `git commit --amend`: fix the last commit

```bash
# You committed, then noticed a typo in the message
git commit --amend -m "fix(auth): refresh token before it expires"

# You forgot to add a file
git add src/auth/dto/refresh.dto.ts
git commit --amend --no-edit
```

`--amend` does not edit the old commit; commits cannot change. It creates a **new** commit with a new hash and moves the branch label to it. The old commit is left behind (and is still in the reflog for a while).

> **Common mistake:** Amending a commit you have already pushed and that others may have pulled. Your amended commit has a different hash, so your branch and the remote branch have diverged, and a normal `git push` is rejected. On your own feature branch you can push with `git push --force-with-lease`. On a shared branch such as `main`, never amend pushed commits; make a new commit instead.

> **In one line:** `restore` discards or unstages file changes, `rm --cached` stops tracking a file, and `--amend` replaces the last commit with a corrected one.

## 32.10 `.gitignore`: what never goes into Git

A `.gitignore` file lists patterns of files Git should not track. Ignored files do not appear in `git status` and are skipped by `git add .`.

### What to ignore

- **Dependencies** you can reinstall: `node_modules/`, `.venv/`, `.dart_tool/`, `Pods/`.
- **Build output**: `dist/`, `.next/`, `build/`, `out/`, `coverage/`.
- **Secrets and local config**: `.env`, `.env.local`, `*.pem`, `key.properties`, service account JSON files.
- **Editor and OS files**: `.DS_Store`, `Thumbs.db`, `.idea/`.
- **Logs and caches**: `*.log`, `.cache/`, `__pycache__/`.

What you **should** commit: source code, lock files (`package-lock.json`, `pubspec.lock` for apps, `uv.lock` or `requirements.txt`), configuration without secrets, `.env.example` with placeholder values, migrations (`prisma/migrations/`) and documentation.

### Pattern syntax

Comment lines start with `#`. As with `.gitattributes`, put comments on their own line, because text after a pattern becomes part of the pattern.

```text
# A folder anywhere in the project
node_modules/

# A file name anywhere
.env

# Any file ending in .log, in any folder
*.log

# Only at the repository root (leading slash)
/dist

# Any .env.* file ...
.env.*
# ... except the example, which SHOULD be committed (! negates)
!.env.example

# Any folder named build, at any depth
**/build/

# Files inside logs/ but not the folder itself
logs/*
!logs/.gitkeep
```

| Pattern | Matches |
|---|---|
| `name` | A file or folder called `name` at any depth |
| `name/` | Only folders called `name` |
| `/name` | Only at the repository root |
| `*.ext` | Any file ending in `.ext` |
| `**/x` | `x` in any folder |
| `a/**/b` | `b` anywhere below `a` |
| `!pattern` | Do not ignore this, even if an earlier rule did |

### A `.gitignore` for a NestJS + Prisma API

```text
# Dependencies
node_modules/

# Build output
dist/
coverage/

# Environment and secrets
.env
.env.*
!.env.example
*.pem

# Logs
*.log
npm-debug.log*

# Editors and OS
.vscode/*
!.vscode/extensions.json
!.vscode/settings.json
.idea/
.DS_Store

# Prisma: generated client if you output it inside the project
src/generated/prisma/
```

### A `.gitignore` for a Flutter app

`flutter create` writes one for you. The important lines are:

```text
.dart_tool/
build/
.flutter-plugins-dependencies
*.iml

# Android signing: NEVER commit these
android/key.properties
android/app/*.jks
android/app/*.keystore

# iOS
ios/Pods/
ios/Flutter/Generated.xcconfig
```

> **Note:** For BloodBridge and NOX, `google-services.json` (Android) and `GoogleService-Info.plist` (iOS) contain Firebase project identifiers and API keys that are meant to ship inside the app, so many teams commit them. They are not server secrets. Your Firebase **Admin SDK service account JSON**, used by the NestJS backend to send FCM messages, is a real secret and must never be committed.

### Ignoring files that are already tracked

`.gitignore` only affects untracked files. If `.env` was committed before you added it to `.gitignore`, Git keeps tracking it.

```bash
echo ".env" >> .gitignore
git rm --cached .env                  # stop tracking; the file stays on disk
git commit -m "chore: stop tracking .env"
```

> **Warning:** `git rm --cached .env` removes the file from **future** commits only. The secret is still in every earlier commit and on GitHub. If the file contained real keys, treat them as leaked: rotate them and follow section 32.27.

### Global ignore and local exclude

```bash
# Your personal OS/editor junk, for every repository on this machine
git config --global core.excludesFile ~/.gitignore_global
echo ".DS_Store" >> ~/.gitignore_global

# Ignore something in ONE repository without committing a rule
echo "my-notes.md" >> .git/info/exclude

# Why is this file ignored? Shows the rule and the file it came from.
git check-ignore -v .env.local
```

> **Tip:** github.com/github/gitignore has maintained templates for Node, Dart/Flutter, Python and many more. GitHub also offers them when you create a new repository.

> **In one line:** `.gitignore` keeps dependencies, build output, logs and secrets out of Git, but it has no effect on files already committed.

## 32.11 Branches: `branch` and `switch`

A **branch** is an independent line of work. You create one for each feature or fix, commit freely on it, and merge it into `main` when it is finished and reviewed. Because a branch is only a 41-byte file holding a commit hash, creating one is instant, even in a huge repository.

> **Analogy:** Back to the photo album. `main` is the official storyline. When you start a new feature, you put a new sticky note (`feature/radius-search`) on the current photo and keep adding photos after it. The official storyline is untouched until you decide to join the two.

### Creating and moving between branches

```bash
git branch                          # list local branches; * marks the current one
git branch -a                       # include remote-tracking branches (origin/...)
git branch -vv                      # with latest commit and upstream status

git switch -c feature/radius-search # create a branch here and switch to it
git switch main                     # switch back
git switch -                        # switch to the previous branch (like cd -)
git switch -c hotfix/login v1.2.0   # create a branch starting at a tag or commit
git switch feature/payments         # if only origin/feature/payments exists,
                                    # Git creates a local tracking branch for you

git branch -m feature/radius        # rename the current branch
git branch -d feature/radius-search # delete a branch that has been merged
git branch -D experiment            # force-delete an unmerged branch (careful)
git branch --merged main            # branches already merged into main
```

Older equivalents you will still see: `git checkout -b name` (create and switch) and `git checkout name` (switch).

### What happens when you commit on a branch

```text
Before: both labels on C, HEAD on feature

  A ◄── B ◄── C   ◄── main
                  ◄── feature  ◄── HEAD

After one commit on feature: only the current label moves

  A ◄── B ◄── C   ◄── main
               ▲
               └── D   ◄── feature  ◄── HEAD
```

### Switching with uncommitted changes

When you switch, Git rewrites your working tree to match the target branch. If you have uncommitted changes:

- If they do not conflict with the target branch, Git carries them across.
- If they would be overwritten, Git refuses: "Your local changes to the following files would be overwritten by checkout". Commit them, stash them (section 32.16) or discard them first.

> **Common mistake:** Starting work while on `main`, committing three times, and only then realising you should have used a branch. The fix is easy if you have not pushed: `git switch -c feature/new-thing` (the branch now has your commits), then `git switch main` and `git reset --hard origin/main` to put `main` back where GitHub has it. Section 32.17 explains `reset`.

### Naming branches

Use a type prefix and a short description in kebab-case, sometimes with an issue number:

```text
feature/donor-radius-search
feat/42-blood-group-filter
fix/token-refresh-loop
hotfix/1.4.1-crash-on-login
chore/upgrade-prisma
docs/api-readme
release/2.0.0
```

> **In one line:** A branch is a cheap movable label for a line of work; create one for every change with `git switch -c`, and delete it after it is merged.

## 32.12 Merging: fast-forward and three-way

**Merging** combines the work of two branches. You switch to the branch that should receive the work, then merge the other branch into it.

```bash
git switch main
git merge feature/radius-search
```

What Git does depends on the shape of the history.

### Fast-forward merge

If `main` has not moved since the feature branch was created, the feature is simply "ahead" of `main`. Git can just slide the `main` label forward. No new commit is created.

```text
Before:
  A ◄── B ◄── C          ◄── main
               ▲
               └── D ◄── E   ◄── feature

After  git merge feature  (fast-forward):
  A ◄── B ◄── C ◄── D ◄── E  ◄── main, feature
```

Git prints `Fast-forward`.

### Three-way merge

If both branches have new commits, Git cannot just slide a label. It finds the **merge base** (the last common ancestor, `C` below), compares both tips against it, combines the changes and creates a new **merge commit** with two parents.

```text
Before:
  A ◄── B ◄── C ◄── F           ◄── main
               ▲
               └── D ◄── E      ◄── feature

After  git merge feature  (three-way):
  A ◄── B ◄── C ◄── F ◄────── M  ◄── main
               ▲             │
               └── D ◄── E ◄─┘  ◄── feature
                         (M has two parents: F and E)
```

It is called three-way because Git looks at three snapshots: the merge base, `main`'s tip and `feature`'s tip. For each file:

| Merge base | main | feature | Result |
|---|---|---|---|
| X | X | X | X (nobody changed it) |
| X | Y | X | Y (only main changed it) |
| X | X | Z | Z (only feature changed it) |
| X | Y | Z, different lines | Both changes combined automatically |
| X | Y | Z, same lines | **Conflict**: you must decide (section 32.13) |

```bash
git merge-base main feature        # print the common ancestor's hash
git merge --no-ff feature          # always create a merge commit, even if FF works
git merge --ff-only feature        # only merge if it can fast-forward, else fail
git merge --squash feature         # stage all feature changes as ONE new commit
git merge --abort                  # cancel a merge in progress
```

> **Difference:** **Fast-forward vs three-way merge.** A fast-forward moves the branch label forward because there is nothing to combine; history stays a straight line and no merge commit appears. A three-way merge happens when both branches moved; Git combines the changes using the common ancestor and records a merge commit with two parents. `--no-ff` forces a merge commit so you can always see where a feature started and ended; `--ff-only` refuses anything but a fast-forward.

> **Difference:** **Merge commit vs squash merge.** A normal merge keeps every commit from the feature branch and adds a merge commit. A squash merge (`git merge --squash`, or "Squash and merge" on GitHub) combines all the feature's changes into one new commit on `main`; the individual feature commits do not appear in `main`'s history. Squash gives a tidy `main` with one commit per pull request; normal merges keep detailed history. After a squash merge, Git does not consider the branch "merged", so delete it with `-D` or let GitHub delete it.

> **In one line:** Merging joins two branches: a fast-forward just moves the label, a three-way merge creates a merge commit from the common ancestor and both tips.

## 32.13 Merge conflicts step by step

A **merge conflict** happens when two branches changed the same lines of the same file differently (or one changed a file the other deleted). Git cannot know which version is right, so it stops and asks you. Conflicts are normal. They are not errors and nothing is broken.

### A realistic conflict

On `main`, Ahmed changed the BloodBridge search radius to be configurable. On your branch, you changed the cooldown filter on the same lines.

```bash
git switch main
git merge feature/cooldown
```

```text
Auto-merging src/donors/donors.service.ts
CONFLICT (content): Merge conflict in src/donors/donors.service.ts
Automatic merge failed; fix conflicts and then commit the result.
```

### Step 1: see what is conflicted

```bash
git status
```

```text
On branch main
You have unmerged paths.
  (fix conflicts and run "git commit")
  (use "git merge --abort" to abort the merge)

Unmerged paths:
  (use "git add <file>..." to mark resolution)
	both modified:   src/donors/donors.service.ts
```

### Step 2: read the conflict markers

Git writes both versions into the file between markers:

```typescript
const donors = await this.prisma.donor.findMany({
  where: {
    bloodGroup,
<<<<<<< HEAD
    radiusKm: { lte: this.config.get<number>('SEARCH_RADIUS_KM') ?? 10 },
=======
    radiusKm: { lte: 10 },
    lastDonationAt: { lt: subDays(new Date(), 90) },
>>>>>>> feature/cooldown
  },
});
```

| Marker | Meaning |
|---|---|
| `<<<<<<< HEAD` | Start of **your current branch's** version (here `main`, the branch you are merging into) |
| `=======` | Divider |
| `>>>>>>> feature/cooldown` | End of the **incoming** branch's version |

### Step 3: decide and edit

You do not have to pick one side. Usually the right answer combines both ideas. Here we want the configurable radius **and** the cooldown:

```typescript
const donors = await this.prisma.donor.findMany({
  where: {
    bloodGroup,
    radiusKm: { lte: this.config.get<number>('SEARCH_RADIUS_KM') ?? 10 },
    lastDonationAt: { lt: subDays(new Date(), 90) },
  },
});
```

Delete every marker line. Then make sure the code compiles and the tests pass.

```bash
npx tsc --noEmit            # type-check
npm test                    # run the tests
```

### Step 4: mark as resolved and commit

```bash
git add src/donors/donors.service.ts     # "this file is resolved"
git status                               # "All conflicts fixed but you are still merging."
git commit                               # Git pre-fills "Merge branch 'feature/cooldown'"
```

### Tools that help

- **VS Code** highlights conflicts and shows buttons: "Accept Current Change", "Accept Incoming Change", "Accept Both Changes", "Compare Changes". It also has a three-way **merge editor** ("Resolve in Merge Editor").
- **Take one side for a whole file** when you are sure:

```bash
git checkout --ours   package-lock.json   # keep the current branch's version
git checkout --theirs package-lock.json   # keep the incoming branch's version
git add package-lock.json
```

- **See the common ancestor too:** `git config --global merge.conflictStyle zdiff3` adds a `|||||||` section showing the original lines, which makes it much easier to see what each side actually changed.

> **Tip:** For conflicts in `package-lock.json`, do not edit it by hand. Resolve `package.json` first, then take either side of the lock file and run `npm install` to regenerate it, and stage the result. The same idea applies to `pubspec.lock` (`flutter pub get`) and `uv.lock` (`uv lock`).

> **Common mistake:** Committing a file that still contains `<<<<<<<` or `>>>>>>>` lines. It happens when someone resolves one conflict in a file and misses another further down. The code may even compile in some languages (in Markdown or JSON it silently breaks). Before committing, search: `git diff --check` (or `git diff --cached --check` after `git add`) reports leftover conflict markers, and `grep -rn "^<<<<<<<" src/` finds them anywhere.

> **Warning:** Never resolve a conflict by blindly accepting "theirs" or "ours" for every file to make the message go away. You can silently delete a teammate's work. If you do not understand both sides, ask the other author, or run `git merge --abort` and come back later.

### Reducing conflicts

- Merge or rebase `main` into your branch often, so differences stay small.
- Keep branches short-lived (days, not weeks).
- Keep pull requests focused on one change.
- Agree on a formatter (Prettier, `dart format`, Ruff) so nobody's editor reformats whole files.
- Do not mix large refactors with features.

> **Real-world example:** In Pillpoint, two developers both add a new route to `app.module.ts` imports in the same week. Git sees two different lines added at the same place and reports a conflict. The correct resolution is to keep both imports and both modules in the `imports` array. This is the most common conflict you will see in NestJS: two people registering something in the same list.

> **In one line:** A conflict means both branches changed the same lines; edit the file to the correct combined result, remove the markers, test, `git add` and `git commit`.

## 32.14 Rebase vs merge

**Rebasing** is the other way to bring two branches together. Instead of joining them with a merge commit, `git rebase` takes your branch's commits and **replays** them, one by one, on top of another commit.

```bash
git switch feature/cooldown
git rebase main            # replay my feature commits on top of the latest main
```

```text
Before:
  A ◄── B ◄── C ◄── F           ◄── main
               ▲
               └── D ◄── E      ◄── feature

After  git rebase main  (on feature):
  A ◄── B ◄── C ◄── F           ◄── main
                     ▲
                     └── D' ◄── E'  ◄── feature

  D' and E' are NEW commits with new hashes: same changes, new parent.
  The old D and E still exist for a while (see the reflog).
```

Now `main` can fast-forward to `E'`, and history is a straight line.

### Conflicts during a rebase

Because commits are replayed one at a time, a conflict can stop the rebase at any commit.

```bash
# fix the files, then:
git add src/donors/donors.service.ts
git rebase --continue          # move on to the next commit
git rebase --skip              # drop the commit that conflicts (rarely right)
git rebase --abort             # cancel everything and go back to before
```

> **Note:** During a rebase, "ours" and "theirs" are reversed compared with a merge. You are replaying your commits onto `main`, so `HEAD` (ours) is the `main` side and "theirs" is your own commit being applied. This confuses everyone at least once.

### Merge vs rebase compared

| | Merge | Rebase |
|---|---|---|
| History shape | Keeps the real shape, with merge commits | Straight line |
| Rewrites commits | No | Yes: new hashes |
| Safe on shared branches | Yes | No, unless everyone agrees |
| Conflicts | Resolved once, in the merge commit | Possibly once per replayed commit |
| Shows when work was integrated | Yes | No |
| Reading `git log` | Can get noisy | Easy to read |

> **Difference:** **`git merge main` vs `git rebase main` on a feature branch.** Both bring the latest `main` into your feature. Merge adds a merge commit to your branch and never changes existing commits. Rebase rewrites your feature commits so they start from the new `main`, giving a clean linear history but new hashes. Use rebase for your own local or personal branches; use merge when other people have based work on your branch.

### The golden rule of rebasing

> **Warning:** Do not rebase commits that other people have already pulled and built on. Rebasing creates new commits with new hashes. Your teammates still have the old ones, and when they pull, Git sees two different histories with the same changes, causing duplicate commits and confusing conflicts. Rebase only your own unshared branches, or a shared feature branch when everyone on it agrees and knows to re-sync.

After rebasing a branch you had already pushed (your own pull request branch), a normal push is rejected because the remote has the old commits. Use:

```bash
git push --force-with-lease
```

`--force-with-lease` overwrites the remote branch **only if** it is still where you last saw it. If a teammate pushed something in the meantime, it refuses instead of deleting their work. Plain `--force` would overwrite it without asking.

### Keeping a feature branch up to date

```bash
# Option A: rebase (clean history, your own branch)
git fetch origin
git rebase origin/main
git push --force-with-lease

# Option B: merge (safe on shared branches)
git fetch origin
git merge origin/main
git push
```

> **In one line:** Merge joins histories with a merge commit and never rewrites; rebase replays your commits on a new base for a straight line, so only use it on commits nobody else has.

## 32.15 Interactive rebase: cleaning up your commits

Before opening a pull request, your branch often looks like this:

```text
f3c91a0 fix typo
a2b7c44 WIP
9e1d0b2 actually fix the test
71fa3c8 feat(search): add blood group filter
5c0e2d1 oops forgot file
```

**Interactive rebase** lets you rewrite this local history: reorder, combine, edit, reword or delete commits, before anyone else sees them.

```bash
git rebase -i HEAD~5         # edit the last five commits
git rebase -i main           # edit every commit on this branch since main
```

Git opens your editor with a **todo list**, oldest commit first:

```text
pick 5c0e2d1 oops forgot file
pick 71fa3c8 feat(search): add blood group filter
pick 9e1d0b2 actually fix the test
pick a2b7c44 WIP
pick f3c91a0 fix typo

# Commands:
# p, pick <commit> = use commit
# r, reword <commit> = use commit, but edit the commit message
# e, edit <commit> = use commit, but stop for amending
# s, squash <commit> = use commit, but meld into previous commit
# f, fixup [-C | -c] <commit> = like "squash" but keep only the
#                    previous commit's log message
# x, exec <command> = run command (the rest of the line) using shell
# d, drop <commit> = remove commit
```

You edit the words and the order, then save and close:

```text
pick 71fa3c8 feat(search): add blood group filter
fixup 5c0e2d1 oops forgot file
fixup 9e1d0b2 actually fix the test
fixup f3c91a0 fix typo
drop a2b7c44 WIP
```

Git replays the commits in the new order. The result is one clean commit: `feat(search): add blood group filter`.

| Command | Effect |
|---|---|
| `pick` | Keep the commit as it is |
| `reword` | Keep it, but edit the message |
| `edit` | Stop after this commit so you can change files, then `git commit --amend` and `git rebase --continue` |
| `squash` | Combine with the previous commit and edit the combined message |
| `fixup` | Combine with the previous commit and throw this message away |
| `exec` | Run a shell command at this point, e.g. `exec npm test` |
| `drop` | Delete the commit |

> **Difference:** **`squash` vs `fixup`.** Both melt a commit into the one above it. `squash` opens the editor with both messages so you can write a combined one. `fixup` keeps only the earlier commit's message and discards the fixup's message. Use `fixup` for "typo", "forgot file" and "fix test" commits.

### Fixup commits and autosquash

You can mark a fix for an earlier commit at the moment you make it:

```bash
git commit --fixup 71fa3c8           # creates "fixup! feat(search): add ..."
git rebase -i --autosquash main      # Git moves and marks fixups automatically
```

Set `git config --global rebase.autoSquash true` to make `--autosquash` the default.

### Running tests on every commit

```bash
git rebase -i --exec "npm test" main     # stop at the first commit that fails tests
```

> **Common mistake:** Deleting a line from the todo list to "skip looking at it". In a rebase todo list, a removed line means that commit is **dropped**. If that happens, `git rebase --abort` (while still rebasing) or the reflog (afterwards, section 32.18) gets it back.

> **In one line:** `git rebase -i` rewrites your unpushed commits with pick, reword, edit, squash, fixup and drop, so your pull request tells a clean story.

> **Looking ahead:** New version control tools are being built on top of Git's storage instead of replacing it. **Jujutsu** (`jj`), started by Martin von Zweigbergk and now developed at Google, works inside an ordinary Git repository, treats your working copy as a commit and makes rewriting a series of commits much less error-prone than interactive rebase. Tools for "stacked" pull requests, where one large change becomes a chain of small dependent PRs, are also gaining users. Expect Git's object format and GitHub to stay the standard while the commands people type on top of them keep changing. What to learn now: understand commits, trees and refs well, because all of these tools are built on the same model.

## 32.16 `cherry-pick`, `stash` and `worktree`

### `git cherry-pick`: copy one commit to another branch

Sometimes you need one specific commit, not a whole branch. Typical case: a bug fix landed on `main`, and you need the same fix on the `release/1.4` branch that is already in production.

```bash
git switch release/1.4
git cherry-pick 0c88f2e            # apply that commit here as a new commit
git cherry-pick -x 0c88f2e         # add "(cherry picked from commit ...)" to the message
git cherry-pick A^..B              # a range of commits, A to B inclusive
git cherry-pick --continue         # after resolving a conflict
git cherry-pick --abort            # give up
```

```text
main:        ... ◄── F ◄── G(fix) ◄── H
release/1.4: ... ◄── R1 ◄── R2 ◄── G'   (G' = same change, new hash)
```

> **Tip:** Use `-x` when cherry-picking between long-lived branches. The note in the message records where the change came from, so anyone reading the release branch history can find the original commit and its pull request.

> **Common mistake:** Using cherry-pick as a substitute for merging, copying ten commits one by one from a feature branch. You end up with duplicate commits (same change, different hashes) in two branches, which makes later merges conflict-prone. Cherry-pick is for a few specific commits; for a whole branch, merge or rebase.

### `git stash`: put work aside for a moment

You are halfway through a change on `feature/map-clustering` in Pillpoint, and a production bug needs fixing now. Your work is not ready to commit. **Stash** saves your uncommitted changes onto a stack and cleans your working tree.

```bash
git stash push -m "map clustering half done"   # save and clean
git stash push -u -m "with new files"          # -u also stashes untracked files
git stash list                                 # stash@{0}: On feature/...: map ...
git switch main                                # fix the bug, commit, push...
git switch feature/map-clustering
git stash pop                                  # re-apply the latest stash and drop it
git stash apply stash@{1}                      # re-apply a specific one, keep it
git stash show -p stash@{0}                    # see what is in a stash
git stash drop stash@{0}                       # delete one
git stash branch map-retry stash@{0}           # new branch from a stash
```

> **Difference:** **`stash pop` vs `stash apply`.** `pop` applies the stash and removes it from the list if it applied cleanly. `apply` applies it and keeps it, which is safer if you might need it again or want to apply it on another branch too.

> **Common mistake:** Using the stash as long-term storage. After a few weeks you have eight entries called "WIP on main" and no idea what they are. Stashes are also local only; they are not pushed to GitHub. For anything you want to keep longer than a day, make a commit on a branch (even a "wip" commit you squash later) and push it.

### `git worktree`: two branches checked out at once

A **worktree** is a second working folder attached to the same repository. You can have `main` open in one folder and a feature in another, without stashing or cloning again.

```bash
git worktree add ../bloodbridge-hotfix hotfix/login   # check out a branch there
cd ../bloodbridge-hotfix                              # work, commit, push as normal
git worktree list
git worktree remove ../bloodbridge-hotfix
```

> **In one line:** `cherry-pick` copies specific commits, `stash` shelves uncommitted work for a short time, and `worktree` lets you work on two branches in two folders at once.

## 32.17 Undoing commits: `reset` vs `revert`

### `git reset`: move the branch label back

`git reset <commit>` moves the **current branch label** to another commit. The three modes decide what happens to the staging area and the working tree.

```text
Starting point: main is at C. You run  git reset <mode> B

  A ◄── B ◄── C          C still exists, but main no longer points to it
        ▲
        └── main, HEAD

                   branch moves   staging area     working tree
  --soft              yes          kept (C's)       kept
  --mixed (default)   yes          reset to B       kept
  --hard              yes          reset to B       reset to B (edits LOST)
```

```bash
git reset --soft HEAD~1    # undo the last commit, keep its changes staged
git reset HEAD~1           # undo the last commit, keep changes unstaged (--mixed)
git reset --hard HEAD~1    # undo the last commit AND throw away its changes
git reset --hard origin/main   # make my branch exactly match GitHub's main
git reset src/app.ts       # with a file path: unstage it (like restore --staged)
```

Common uses:

| Situation | Command |
|---|---|
| "I committed too early; let me add more and redo the message" | `git reset --soft HEAD~1` |
| "Squash my last 4 commits into one, quickly" | `git reset --soft HEAD~4` then `git commit` |
| "Undo the last commit but let me re-stage the files differently" | `git reset HEAD~1` |
| "My local branch is a mess; match the remote" | `git fetch` then `git reset --hard origin/main` |
| "Throw away every uncommitted change" | `git reset --hard` (plus `git clean -fd` for new files) |

> **Warning:** `git reset --hard` destroys uncommitted changes in the working tree with no confirmation and no undo. Committed work is recoverable through the reflog (section 32.18); uncommitted edits are not. Run `git status` and consider `git stash` before any `--hard`.

`git clean` removes **untracked** files, which `reset` never touches:

```bash
git clean -n         # dry run: show what would be deleted
git clean -fd        # delete untracked files and folders
git clean -fdx       # ALSO delete ignored files (node_modules, .env, dist!)
```

### `git revert`: undo with a new commit

`git revert <commit>` creates a **new** commit that applies the opposite of an earlier commit. History is not rewritten; it only grows.

```bash
git revert 0c88f2e               # new commit that undoes 0c88f2e
git revert --no-edit HEAD        # undo the last commit, default message
git revert -m 1 e4f1a90          # revert a merge commit, keeping parent 1 (main)
git revert HEAD~2..HEAD          # revert the last two commits, one revert each
```

```text
Before:   A ◄── B ◄── C(bug) ◄── D          ◄── main

After  git revert C:
          A ◄── B ◄── C(bug) ◄── D ◄── C⁻¹  ◄── main
                                       (C⁻¹ removes C's changes)
```

> **Difference:** **`git reset` vs `git revert`.** `reset` moves a branch label backwards, so the later commits disappear from the branch: it rewrites history and is only safe on commits you have not shared. `revert` adds a new commit that cancels an old one: history stays intact, so it is safe on `main` and any shared branch. Rule of thumb: before pushing, `reset`; after pushing, `revert`.

> **Difference:** **`--soft` vs `--mixed` vs `--hard`.** All three move the branch. `--soft` keeps your changes staged, ready to commit again. `--mixed` (the default) keeps your changes in the files but unstaged. `--hard` makes the staging area and files match the target commit and discards everything else.

> **Real-world example:** The NOX team merges a pull request that changes the Socket.IO room naming, and devices stop receiving remote lock commands in production. Nobody resets `main`, because the CI system, the deployment and three developers already have that commit. Instead someone runs `git revert -m 1 <merge-hash>`, pushes, and the deployment pipeline ships the previous behaviour within minutes. The broken change is investigated calmly on a branch and merged again later.

> **In one line:** `reset` rewrites the branch to an earlier commit (soft keeps staged, mixed keeps files, hard discards); `revert` safely undoes a commit by adding its opposite.

## 32.18 The reflog and `bisect`: recovering and hunting

### The reflog: Git's safety net

The **reflog** (reference log) records every time `HEAD` or a branch moved on your machine: commits, checkouts, resets, rebases, merges, amends. Even if a commit is no longer on any branch, the reflog still knows its hash, and the commit object is still in the database.

```bash
git reflog                   # where HEAD has been, newest first
git reflog show feature/x    # where one branch has been
```

```text
9a1f2c3 (HEAD -> main) HEAD@{0}: reset: moving to HEAD~3
e4f1a90 HEAD@{1}: commit: feat(alerts): add SMS fallback
b77c0d1 HEAD@{2}: commit: test(alerts): cover retry logic
51ad3e2 HEAD@{3}: commit: feat(alerts): retry FCM sends
9a1f2c3 HEAD@{4}: checkout: moving from feature/x to main
```

You ran `git reset --hard HEAD~3` by mistake and lost three commits. They are at `HEAD@{1}`:

```bash
git reset --hard HEAD@{1}          # put the branch back where it was
# or, more cautiously, rescue them onto a new branch:
git branch rescue e4f1a90
```

Other rescues:

```bash
# Undo a bad rebase: find the entry before "rebase (start)"
git reflog
git reset --hard HEAD@{5}

# Recover a deleted branch: find its last commit
git reflog | grep "feature/payments"
git branch feature/payments <hash>

# Undo an amend: the previous version of the commit is HEAD@{1}
git reset --soft HEAD@{1}
```

> **Key idea:** In Git it is very hard to lose something you have **committed**. Reset, rebase, amend and branch deletion only move labels; the commits stay in `.git/objects` and are listed in the reflog. By default reflog entries are kept for about 90 days (30 days for commits no longer reachable from any branch) before `git gc` may delete them. Uncommitted changes, however, are not protected. Commit often.

> **Note:** The reflog is local. It lives in `.git/logs/` on your machine only; it is not pushed or cloned. A fresh clone has an empty reflog.

### `git bisect`: find the commit that broke something

The ScamShield AI API returned correct verdicts in release `v1.3.0` and returns wrong ones now, 60 commits later. `git bisect` does a **binary search** through history (Chapter 7, Algorithms and Complexity): you mark one good and one bad commit, Git checks out the middle, you test and say good or bad, and it halves the range each time. 60 commits take about 6 steps.

```bash
git bisect start
git bisect bad                    # the current commit is broken
git bisect good v1.3.0            # this tag was fine
# Git checks out a commit in the middle. Test it, then:
git bisect good                   # or: git bisect bad
# ...repeat until Git prints "<hash> is the first bad commit"
git bisect reset                  # go back to where you started
```

If you have a script or test that exits with 0 for good and non-zero for bad, Git can run it for you:

```bash
git bisect start HEAD v1.3.0
git bisect run pytest tests/test_verdict.py -q
git bisect reset
```

> **Tip:** `bisect` only works well if every commit builds and passes its tests. This is one more reason for small, complete commits (section 32.6).

> **In one line:** The reflog lets you get back any commit your branches pointed to recently, and `bisect` binary-searches history to find the commit that introduced a bug.

## 32.19 Tags, releases, semantic versioning and changelogs

### Tags

A **tag** is a name for one specific commit that, unlike a branch, does not move. Tags mark releases: `v1.0.0`, `v2.3.1`.

```bash
git tag                                     # list tags
git tag -a v1.4.0 -m "BloodBridge 1.4.0"    # annotated tag on HEAD (recommended)
git tag v1.4.0-local                        # lightweight tag (just a name)
git tag -a v1.3.1 9b2c7d1 -m "Hotfix"       # tag an older commit
git show v1.4.0                             # tag info and the commit
git push origin v1.4.0                      # tags are NOT pushed by default
git push origin --tags                      # push all tags
git push --follow-tags                      # push commits plus annotated tags for them
git tag -d v1.4.0                           # delete locally
git push origin --delete v1.4.0             # delete on GitHub
git describe --tags                         # e.g. v1.4.0-3-g7c1e9a2: 3 commits after v1.4.0
```

> **Difference:** **Annotated tag vs lightweight tag.** An annotated tag is a full Git object with the tagger's name, a date, a message and optionally a signature; use it for releases. A lightweight tag is only a ref file pointing at a commit, like a branch that never moves; use it for private, temporary markers. `git describe` and `--follow-tags` only consider annotated tags by default.

> **Difference:** **Tag vs branch.** Both are refs pointing at a commit. A branch moves forward every time you commit on it. A tag stays fixed on one commit forever (unless deleted and recreated, which you should avoid once it is pushed). Branches are for ongoing work; tags are for "this exact code was released".

### Semantic versioning

> **The problem it solved:** Version numbers used to mean whatever each project wanted. Upgrading a library from 3.2 to 3.3 might add a feature or might break your app, and you could not tell without reading the code. Tom Preston-Werner, a GitHub co-founder, wrote the Semantic Versioning specification (semver.org) so that the number itself tells you whether an upgrade is safe. npm, pub and most package managers now rely on it.

**Semantic versioning** (SemVer) gives version numbers a meaning: `MAJOR.MINOR.PATCH`.

```text
   2   .   4   .   1
   │       │       │
   │       │       └── PATCH: backward-compatible bug fixes
   │       └────────── MINOR: new features, backward compatible
   └────────────────── MAJOR: breaking changes

  1.4.1 → 1.4.2   fix: wrong cooldown boundary
  1.4.2 → 1.5.0   feat: blood group filter (old clients still work)
  1.5.0 → 2.0.0   feat!: GET /donors returns a paginated object
```

Extra rules:

- `0.y.z` means initial development; anything may change at any time.
- Pre-releases add a hyphen: `2.0.0-beta.1`, `2.0.0-rc.1`. They sort before `2.0.0`.
- Build metadata adds a plus: `1.4.0+42`. Flutter uses this in `pubspec.yaml`: `version: 1.4.0+42` means version name `1.4.0` and build number `42` (Chapter 21).
- npm ranges use SemVer: `^1.4.0` allows `1.x.x` at least `1.4.0`; `~1.4.0` allows `1.4.x` (Chapter 8, Anatomy of a Project).

With Conventional Commits, the version bump follows from the commits since the last tag: any breaking change gives a major bump, otherwise any `feat` gives a minor bump, otherwise a `fix` or `perf` gives a patch.

### Changelogs

A **changelog** is a human-readable list of notable changes per version, usually in `CHANGELOG.md`. A common format is "Keep a Changelog":

```text
# Changelog

## [1.5.0] - 2026-11-02
### Added
- Blood group filter on donor search (#42)
### Fixed
- Donors exactly 90 days after donation are now eligible (#45)

## [1.4.1] - 2026-10-20
### Fixed
- Crash on login when the refresh token expired offline (#39)
```

You can write it by hand, or generate it from Conventional Commits with tools such as **release-please** (opens a "release PR" that bumps the version and updates the changelog), **semantic-release** or **Changesets** (popular in monorepos). Chapter 34 automates this with GitHub Actions.

### GitHub Releases

A **GitHub Release** is a page attached to a tag, with notes and downloadable files (an Android APK, a desktop build, a zip).

```bash
gh release create v1.5.0 --title "BloodBridge 1.5.0" --generate-notes
gh release create v1.5.0 build/app/outputs/flutter-apk/app-release.apk --notes-file NOTES.md
gh release list
```

`--generate-notes` builds release notes from the merged pull requests since the previous release.

> **Real-world example:** For your portfolio site, versioning is not very important because nobody depends on it as a library; every merge to `main` deploys on Vercel. For the BloodBridge NestJS API, which the Flutter app calls, tags matter: the app version `1.5.0+57` in the Play Store was built against API `v1.5.0`, and a breaking API change must become `v2.0.0` with the old endpoints kept until most users update the app.

> **In one line:** Tags permanently name released commits, SemVer's MAJOR.MINOR.PATCH tells users what kind of change each release contains, and changelogs and GitHub Releases explain it to humans.

## 32.20 Remotes: `fetch`, `pull` and `push`

A **remote** is a named URL of another copy of the repository, usually on GitHub. The default name for the one you cloned from is `origin`.

```bash
git remote -v                                         # list remotes and URLs
git remote add origin git@github.com:willaye/pillpoint.git
git remote set-url origin git@github.com:willaye/pillpoint-web.git   # change URL
git remote add upstream git@github.com:original/project.git          # for forks
git remote rename origin github
git remote remove upstream
git remote show origin                                # branches, tracking details
```

### Remote-tracking branches

Your repository keeps a read-only copy of where each remote branch was the last time you talked to the remote: `origin/main`, `origin/feature/search`. They update only when you `fetch`, `pull` or `push`.

```text
  Your laptop                                       GitHub
  ─────────────────────────────────────────         ──────────────
  main          (your branch, you move it)
  origin/main   (memory of GitHub's main)  ◄─fetch── main
                                           ──push──►
```

An **upstream** (tracking) branch links a local branch to a remote branch, so `git pull`, `git push` and `git status` know what to compare with. `git status` then says "Your branch is ahead of 'origin/main' by 2 commits".

```bash
git branch -u origin/main             # set upstream for the current branch
git push -u origin feature/search     # push and set upstream in one step
git branch -vv                        # show each branch's upstream and ahead/behind
```

### `git fetch`

```bash
git fetch                  # download new commits from origin; change NO local branch
git fetch --all --prune    # every remote; drop branches deleted on the remote
git log main..origin/main --oneline   # what arrived that I do not have yet
git diff main origin/main             # how it differs
```

Fetching is always safe. It never touches your working tree or your local branches.

### `git pull`

`git pull` is two commands in one: `git fetch` and then integrate the remote branch into your current branch, by merge (default) or rebase.

```bash
git pull                   # fetch + merge origin/<branch> into <branch>
git pull --rebase          # fetch + rebase my local commits on top
git pull --ff-only         # fetch + fast-forward only; fail if histories diverged
```

> **Difference:** **`git fetch` vs `git pull`.** `fetch` only downloads; your branches and files stay exactly as they were, so you can inspect what changed first. `pull` downloads and immediately merges (or rebases) into your current branch, which can create a merge commit or a conflict. When you are unsure what others pushed, fetch first, look, then merge.

> **Difference:** **`git pull` (merge) vs `git pull --rebase`.** If you and a teammate both committed on the same branch, a merging pull creates a small "Merge branch 'main' of github.com:..." commit every time. A rebasing pull replays your unpushed local commits on top of theirs, giving a straight line with no extra merge commits. Rebasing is safe here because your local commits have not been shared yet. Many teams set `git config --global pull.rebase true`.

### `git push`

```bash
git push                              # push the current branch to its upstream
git push origin main                  # explicit remote and branch
git push -u origin feature/search     # first push of a new branch
git push origin --delete feature/old  # delete a branch on GitHub
git push --force-with-lease           # after rebase/amend on YOUR branch
git push --tags                       # push tags
```

### "Rejected: non-fast-forward"

The most common push error:

```text
 ! [rejected]        main -> main (fetch first)
error: failed to push some refs to 'github.com:willaye/pillpoint.git'
hint: Updates were rejected because the remote contains work that you do
hint: not have locally.
```

It means someone pushed commits you do not have. Git refuses to overwrite them. The fix is to integrate their work first:

```bash
git pull --rebase       # or git pull
# resolve any conflicts, run tests
git push
```

> **Warning:** Never "fix" a rejected push on a shared branch with `git push --force`. It replaces the remote branch with yours and deletes your teammates' commits from GitHub. If you must force-push your own branch, use `--force-with-lease`, and protect `main` so that nobody can force-push it at all (section 32.24).

> **Common mistake:** Thinking `origin/main` is live. It is a snapshot from your last fetch. `git status` saying "Your branch is up to date with 'origin/main'" only means "up to date with what I knew at the last fetch". Run `git fetch` first if you need the real answer.

> **In one line:** Remotes are named URLs; `fetch` downloads safely, `pull` downloads and integrates, and `push` uploads your commits, refusing to overwrite work you have not seen.

> **Looking ahead:** Repositories keep growing, especially monorepos and AI projects that keep data and model files next to the code. Git already has partial clone (`git clone --filter=blob:none`), which skips old file contents until you need them, and sparse checkout, which puts only some folders on disk. Expect hosting services and CI systems to use these options by default for large repositories, so that a fresh clone downloads only what a job needs. What to learn now: try a blob-less clone of a big open-source project and compare its size and speed with a full clone.

## 32.21 GitHub: repositories, SSH keys and the `gh` CLI

### Repositories on GitHub

A GitHub **repository** is a Git repository on GitHub's servers, plus a web interface and collaboration features. Each one has an owner (your account or an **organisation**) and a visibility:

- **Public:** anyone can see and clone it. Good for open source and portfolio projects.
- **Private:** only people you invite. Good for client work and anything with business logic you do not want to publish.
- **Internal:** visible to everyone in an enterprise organisation.

Important tabs: **Code** (files, branches, tags, README), **Issues**, **Pull requests**, **Actions**, **Projects**, **Security** (Dependabot, secret scanning), **Settings** (collaborators, branch rules, secrets, webhooks, Pages).

### Authenticating: SSH or HTTPS

GitHub no longer accepts your account password for Git operations. You use either an SSH key or a token over HTTPS.

> **Difference:** **SSH vs HTTPS remotes.** An SSH URL (`git@github.com:willaye/nox.git`) authenticates with your SSH key pair (Chapter 3, The Terminal and Linux): set it up once and it never expires. An HTTPS URL (`https://github.com/willaye/nox.git`) authenticates with a personal access token or a credential helper such as Git Credential Manager or `gh auth setup-git`; it works through strict corporate firewalls that block port 22. Both give the same repository.

Setting up SSH:

```bash
ssh-keygen -t ed25519 -C "willaye@example.com"   # press Enter for the default path;
                                                 # set a passphrase
eval "$(ssh-agent -s)"                           # start the agent
ssh-add ~/.ssh/id_ed25519                        # load the key (asks passphrase once)
cat ~/.ssh/id_ed25519.pub                        # copy this PUBLIC key
# GitHub → Settings → SSH and GPG keys → New SSH key → paste
ssh -T git@github.com
# Hi willaye! You've successfully authenticated, but GitHub does not
# provide shell access.
```

> **Warning:** Only the `.pub` file goes to GitHub. The file without `.pub` (`id_ed25519`) is your private key: it must stay on your machine with permissions `600`, never in a repository, a chat or a cloud note.

### Signing commits

Anyone can set `user.name` to your name, so a commit's author is only a claim. A **signed commit** carries a cryptographic signature; GitHub shows it as "Verified". You can sign with your SSH key (Git 2.34 or newer):

```bash
git config --global gpg.format ssh
git config --global user.signingkey ~/.ssh/id_ed25519.pub
git config --global commit.gpgsign true
git config --global tag.gpgsign true
# Add the same public key on GitHub again, this time as a "Signing key".
git log --show-signature -1
```

### The GitHub CLI: `gh`

`gh` is GitHub's official command-line tool. It does from the terminal what you would otherwise click on the website.

```bash
# install: sudo apt install gh   |   brew install gh
gh auth login                      # log in through the browser, choose SSH
gh auth status

# Create a GitHub repository from the current folder and push it
gh repo create bloodbridge-api --private --source=. --remote=origin --push

gh repo clone willaye/pillpoint    # clone by owner/name
gh repo view --web                 # open the repository in the browser
gh browse src/app/page.tsx         # open one file on GitHub
```

### Publishing an existing local project, by hand

```bash
cd ~/Desktop/Portfolio
git init                                     # skip if already a repository
git add -A
git commit -m "chore: initial commit"
# Create an EMPTY repository on github.com (no README, no .gitignore)
git remote add origin git@github.com:willaye/portfolio.git
git push -u origin main
```

> **Common mistake:** Creating the GitHub repository with "Add a README" ticked, and then trying to push an existing local project. GitHub's repository now has a commit yours does not, so the push is rejected, and `git pull` says "refusing to merge unrelated histories". Create the repository empty when you already have local code. If it already happened, run `git pull origin main --allow-unrelated-histories --no-rebase`, resolve, and push.

### The README and the repository front page

GitHub renders `README.md` at the root on the front page. A good README answers: what is this, how do I run it, how do I configure it, how do I test and deploy it (Chapter 10, Professional Engineering Practices). Your portfolio README in this book's context is a good example: tech stack, run, build, quality checks, where content lives and trade-offs.

Other files GitHub understands:

```text
.github/
├── workflows/               GitHub Actions pipelines (section 32.25)
├── ISSUE_TEMPLATE/          issue forms (bug report, feature request)
├── pull_request_template.md text pre-filled into every new PR
├── CODEOWNERS               who must review which paths (section 32.24)
└── dependabot.yml           automatic dependency update PRs (Chapter 34)
LICENSE                      the licence shown in the sidebar
CONTRIBUTING.md              how outsiders should contribute
SECURITY.md                  how to report vulnerabilities privately
```

> **In one line:** GitHub hosts your repository online; authenticate with an SSH key (or a token over HTTPS), and use the `gh` CLI to create repositories, pull requests and releases from the terminal.

> **Looking ahead:** Supply-chain attacks have made "who really wrote this commit?" a serious question, and signing keeps getting easier. Git can sign with an ordinary SSH key, and the open-source **Sigstore** project offers `gitsign`, which signs commits with short-lived certificates tied to your login instead of a long-lived key. Expect more organisations to require signed commits on protected branches, and expect developer tools to turn signing on by default instead of treating it as an extra step. What to learn now: set up SSH commit signing on your own machine, add the signing key to GitHub and check that your commits show as Verified.

## 32.22 Pull requests and code review

> **The problem it solved:** Before GitHub, contributing to a project usually meant creating a patch file and emailing it to a mailing list, where maintainers discussed it in long email threads and applied it by hand. The Linux kernel still works this way with `git format-patch` and `git send-email`. GitHub's pull request turned this into a web page: the diff, the discussion, the automated checks and a merge button in one place. This lowered the barrier to contributing so much that it shaped how almost every team now works, open source or not.

A **pull request** (PR; GitLab calls it a **merge request**) is a proposal to merge one branch into another, usually a feature branch into `main`. It is a page that shows the diff, the commits, the automated checks and a discussion, and it is where code review happens.

### The pull request lifecycle

```text
  1. git switch -c feat/42-blood-group-filter
            │
  2. commit, commit, commit
            │
  3. git push -u origin feat/42-blood-group-filter
            │
  4. open a PR: base = main, compare = feat/42-...
            │
  5. CI runs (lint, tests, build)  ◄──────────┐
            │                                 │
  6. reviewers comment / approve              │
            │                                 │
  7. push fixes to the same branch ───────────┘
            │
  8. merge (merge commit, squash or rebase)
            │
  9. branch deleted, issue #42 closed, deploy starts
```

```bash
git push -u origin feat/42-blood-group-filter
gh pr create --fill                      # title/body from your commits
gh pr create --draft --title "feat(search): blood group filter" \
  --body "Closes #42"                    # draft = not ready for review yet
gh pr status                             # PRs involving you
gh pr checks                             # CI status of the current PR
gh pr view --web
```

### Writing a good pull request

A PR description should let a reviewer understand the change without asking you. A template in `.github/pull_request_template.md` keeps everyone consistent:

```text
## What
Adds a blood group filter to GET /donors/search.

## Why
Hospitals were scrolling through every donor nearby. Closes #42.

## How
- New optional `bloodGroup` query param, validated with class-validator
- Prisma query filters on bloodGroup and the 90-day cooldown
- Index on (bloodGroup, lastDonationAt)

## How to test
1. npm run start:dev
2. GET /donors/search?lat=31.52&lng=74.35&bloodGroup=O_NEG

## Screenshots / notes
Migration adds an index only; safe to deploy with zero downtime.

## Checklist
- [x] Tests added
- [x] Docs updated
- [ ] Needs a Flutter app change (no)
```

**Closing keywords** in the PR description or a commit message link and close issues when the PR is merged into the default branch: `Closes #42`, `Fixes #42`, `Resolves #42` (and the forms close, closed, fix, fixed, resolve, resolved).

> **Tip:** Keep pull requests small: ideally under about 400 changed lines. Reviewers find more problems in small PRs and approve them faster. If a feature is large, split it into a chain of PRs (database migration, then service, then controller, then UI), or merge behind a feature flag.

### Reviewing code

As a reviewer, you can comment on any line, suggest an exact change, and finish with one of three outcomes:

| Review outcome | Meaning |
|---|---|
| **Comment** | General feedback, no decision |
| **Approve** | Good to merge |
| **Request changes** | Must be addressed before merging (blocks merge if branch rules require approvals) |

A **suggestion** block in a review comment lets the author apply your fix with one click. In the comment box, open a code fence with the word `suggestion` as its language, write the replacement line or lines, and close the fence. GitHub shows it as a diff with a "Commit suggestion" button. The "Add a suggestion" icon in the comment toolbar inserts the fence for you.

What to look for, in this order: correctness (does it do what the issue asked, edge cases, errors), security (input validation, authorisation, secrets, SQL injection), design (right place, right layer, simple enough), tests, readability and naming, then style (which a formatter should already handle).

```bash
gh pr checkout 57                        # check out PR #57 locally to run it
gh pr diff 57
gh pr review 57 --approve
gh pr review 57 --request-changes -b "The cooldown should use lastDonationAt, see line 31."
gh pr review 57 --comment -b "Looks good; one question on the index."
```

Good review etiquette (more in Chapter 10):

- Review the code, not the person. "This query runs once per donor; could we batch it?" rather than "You wrote a slow query."
- Explain why, and link to docs.
- Mark small preferences as optional: "nit: ...".
- Praise good solutions too.
- As an author, reply to every comment, push fixes as new commits during review (easier to re-review), and do not take feedback personally.

> **Looking ahead:** AI assistants already write code, open pull requests and leave review comments on GitHub, and their share of the work is growing quickly. Expect reviewers to spend less time on style and typos, which tools will catch, and more time judging whether a change is correct, safe and actually needed. Expect pull requests written by AI agents to become common, which makes small PRs, clear descriptions and required human approval more important, not less. What to learn now: practise reading other people's diffs carefully, asking why each change exists, and running the code yourself before you approve it.

### Merging a pull request

GitHub offers three merge buttons (an admin can disable any of them):

| Button | What lands on `main` | Best for |
|---|---|---|
| **Create a merge commit** | All PR commits plus a merge commit | Keeping full detailed history |
| **Squash and merge** | One new commit containing the whole PR | Clean `main`, one commit per PR; most common in product teams |
| **Rebase and merge** | Each PR commit replayed onto `main`, no merge commit | Linear history with carefully crafted commits |

```bash
gh pr merge 57 --squash --delete-branch
gh pr merge 57 --auto --squash           # merge automatically once checks pass
```

After merging, clean up locally:

```bash
git switch main
git pull
git branch -d feat/42-blood-group-filter     # -D if it was squash-merged
git fetch --prune
```

> **Difference:** **Pull request vs merge.** A merge is a Git operation that combines branches. A pull request is a GitHub feature: a discussion and review page around a proposed merge, with CI checks and approvals. A PR ends with a merge, but you can merge without a PR (directly in Git), and a PR can be closed without merging.

> **Difference:** **Draft PR vs ready PR.** A draft PR shows work in progress, runs CI and invites early comments, but cannot be merged and does not request reviewers. Click "Ready for review" (or `gh pr ready`) when it is complete.

> **Real-world example:** You are the only developer on ScamShield AI. Pull requests still help: you open a PR for each feature, GitHub Actions runs `pytest` and `flutter analyze`, you read your own diff on the PR page (you will spot mistakes you missed in the editor), and the merged PR history becomes documentation of every change. When a second developer joins, the process is already in place.

> **In one line:** A pull request is a reviewed, tested proposal to merge a branch; keep it small and well described, review the code kindly, and merge with the strategy your team agreed on.

> **From the past:** In 2021 the Linux kernel maintainers learned that researchers at the **University of Minnesota** had studied whether deliberately flawed patches could slip past code review, for a paper about so-called "hypocrite commits". When a new batch of questionable patches arrived from the same university, **Greg Kroah-Hartman**, a senior kernel maintainer, banned contributions from its addresses and announced that its earlier patches would be reviewed again. The researchers later apologised to the kernel community. The episode showed that review is a human process that can be fooled, and that trust in contributors matters as much as the diff itself. The lesson for you: review code from strangers, and from tools, with care, and never approve a change you do not understand.

## 32.23 Issues, projects and forks

### Issues

An **issue** is a tracked task, bug report or idea, with a number (`#42`), a title, a description, comments, labels, assignees and a milestone.

```bash
gh issue create --title "Donor search ignores blood group" \
  --body "Steps: search O- in Lahore. Expected only O-." --label bug
gh issue list --label bug --assignee @me
gh issue view 42
gh issue close 42 --comment "Fixed in #57"
gh issue develop 42 --checkout          # create a branch linked to the issue
```

Habits that help:

- **Labels**: `bug`, `feature`, `docs`, `good first issue`, `priority: high`.
- **Milestones** group issues for a release: "1.5.0".
- **Issue forms** (`.github/ISSUE_TEMPLATE/bug_report.yml`) ask reporters for steps to reproduce, expected and actual behaviour, device and app version.
- Reference issues everywhere: `#42` in a commit message or comment becomes a link.

**GitHub Projects** is a board or table on top of issues and PRs (columns such as Todo, In progress, In review, Done), useful for planning a sprint or a client project.

### Forks

A **fork** is your own copy of someone else's repository under your account on GitHub. You fork when you do not have permission to push to the original: for example to contribute to an open-source library.

```text
   original/project  (upstream)
          │  fork (on GitHub)
          ▼
   willaye/project   (origin, your copy)
          │  clone
          ▼
   your laptop
```

```bash
gh repo fork original/project --clone        # fork + clone + add "upstream" remote
cd project
git switch -c fix/typo-in-docs
# ... commit ...
git push -u origin fix/typo-in-docs
gh pr create --repo original/project         # PR from your fork to the original

# Later, keep your fork's main up to date with the original
git fetch upstream
git switch main
git merge --ff-only upstream/main
git push origin main
```

> **Difference:** **Fork vs clone vs branch.** A branch is a line of work inside one repository. A clone is a full copy of a repository on your computer. A fork is a copy of a repository on GitHub under a different owner, with a link back to the original so you can open pull requests to it. Team members with write access use branches in the same repository; outside contributors use forks.

> **In one line:** Issues track work, Projects organise it on a board, and forks let you contribute to repositories you cannot push to.

## 32.24 Protecting `main`: branch rules, rulesets and CODEOWNERS

On a team, `main` should always be deployable. GitHub can enforce that with **branch protection rules** or the newer **rulesets** (Settings → Rules → Rulesets). Both let you set rules such as:

| Rule | What it prevents |
|---|---|
| Require a pull request before merging | Direct pushes to `main` |
| Required approvals (e.g. 1) | Merging unreviewed code |
| Dismiss stale approvals when new commits are pushed | Approve, then sneak in a change |
| Require review from Code Owners | Changes to sensitive paths without the right reviewer |
| Require status checks to pass | Merging code that fails lint, tests or build |
| Require branches to be up to date before merging | Merging code that was only tested against an old `main` |
| Require conversation resolution | Merging with open review comments |
| Require signed commits | Unverified authors |
| Require linear history | Merge commits on `main` (only squash or rebase) |
| Block force pushes | Rewriting `main` |
| Restrict deletions | Deleting `main` |

> **Tip:** Even on solo projects, protect `main` with "Require status checks to pass" and "Block force pushes". It stops you from merging a red build at midnight and from wiping history with a mistaken `--force`.

### CODEOWNERS

A `CODEOWNERS` file maps paths to the people or teams responsible for them. GitHub automatically requests their review on PRs that touch those paths, and with the matching rule their approval becomes required.

```text
# .github/CODEOWNERS
# Later lines win over earlier ones for the same file.

# Default owner for everything
*                         @willaye

# Database schema and migrations need the backend lead
/prisma/                  @willaye @ahmed-backend

# Payment and auth code need the security team
/src/auth/                @nox-org/security
/src/payments/            @nox-org/security

# CI configuration
/.github/workflows/       @willaye
```

> **Real-world example:** In NOX, the remote lock/unlock module can physically lock a device in the field. The team adds `/src/device-commands/ @nox-org/security` to CODEOWNERS and turns on "Require review from Code Owners" for `main`. Now no change to that module can reach production without a security reviewer's approval, even if another developer approves it.

> **In one line:** Branch rules and rulesets make `main` reachable only through reviewed pull requests with passing checks, and CODEOWNERS routes each path to its responsible reviewers.

## 32.25 A first look at GitHub Actions

**GitHub Actions** runs automated jobs on GitHub's machines when something happens in your repository: a push, a pull request, a tag, a schedule. It is how most teams do **continuous integration** (CI): every push is linted, type-checked, tested and built automatically. Chapter 34 (CI/CD with GitHub Actions) covers it in full; here is enough to connect it to Git.

A **workflow** is a YAML file in `.github/workflows/`:

```yaml
# .github/workflows/ci.yml
name: CI

on:
  pull_request:            # run on every PR (any target branch)
  push:
    branches: [main]       # and on every push to main

permissions:
  contents: read           # least privilege for the automatic GITHUB_TOKEN

jobs:
  check:
    runs-on: ubuntu-latest # a fresh Linux virtual machine each run
    steps:
      - uses: actions/checkout@v5          # clone the repository at this commit
      - uses: actions/setup-node@v5
        with:
          node-version: 24
          cache: npm                       # cache ~/.npm between runs
      - run: npm ci                        # exact install from package-lock.json
      - run: npm run lint
      - run: npm run typecheck
      - run: npm test
      - run: npm run build
```

> **Note:** Actions are versioned by Git tags such as `@v5`. Check each action's README for its current major version when you set up a new workflow; Chapter 34 explains pinning versions and keeping them updated with Dependabot.

How it connects to Git and GitHub:

- The trigger (`on:`) is a Git event: a push to a branch, a PR, a tag such as `v*`.
- `actions/checkout` clones your repository inside the runner, at the exact commit that triggered the run.
- The result appears as a green tick or red cross next to the commit and on the PR. A branch rule can require it to pass before merging (section 32.24).
- Secrets for deployment live in Settings → Secrets and variables → Actions, never in the YAML.

> **In one line:** GitHub Actions runs workflows from `.github/workflows/` on Git events, and its pass or fail status on each pull request is what branch protection checks before allowing a merge.

## 32.26 Branching strategies

A **branching strategy** is a team agreement about which branches exist, where new work starts, and how code reaches production.

### GitHub flow

The simplest strategy, and the right default for web apps and APIs that deploy continuously.

```text
main ──●────────●──────────●─────────●──────►  (always deployable)
        \      /  \       /  \      /
         ●──●─●    ●──●──●    ●──●─●
       feat/search  fix/token   feat/alerts
       (PR, review, CI, merge, deploy)
```

1. `main` is always deployable.
2. Every change starts on a short-lived branch from `main`.
3. Open a PR, get review and green CI.
4. Merge to `main`, and deploy (often automatically).

### Git flow

An older, heavier model (popularised around 2010) for software with scheduled, versioned releases.

```text
main     ──●───────────────────●──────────●──►  (tagged releases only)
            \                 / \        /
release      \          ●──●─●   \      /       (release/1.5: stabilise)
              \        /          \    /
develop  ──●───●──●───●──────●─────●──●──────►  (integration branch)
            \    /            \  /
feature      ●──●              ●●              (feature/...)
                                hotfix/1.5.1 ─► main and develop
```

Branches: `main` (production releases), `develop` (next release), `feature/*` (from `develop`), `release/*` (stabilising a version), `hotfix/*` (urgent fixes from `main`, merged back into both).

### Trunk-based development

Everyone integrates into `main` (the "trunk") at least daily, through very small PRs or direct commits with strong CI. Unfinished features are hidden behind **feature flags** (configuration switches that turn code paths on or off at runtime), so incomplete code can be merged safely. This is common in high-performing teams with good test coverage.

| | GitHub flow | Git flow | Trunk-based |
|---|---|---|---|
| Long-lived branches | `main` only | `main`, `develop` | `main` only |
| Branch lifetime | Days | Days to weeks | Hours to a day or two |
| Release style | Continuous deploy | Scheduled versions | Continuous, flags for unfinished work |
| Complexity | Low | High | Low process, needs strong CI and flags |
| Good fit | Web apps, APIs, small teams | Mobile apps with store releases, versioned products, several supported versions | Large experienced teams, fast delivery |

> **Difference:** **GitHub flow vs Git flow.** GitHub flow has one long-lived branch and deploys every merge to `main`. Git flow adds a `develop` branch plus release and hotfix branches to manage scheduled versions. Most web teams find Git flow too heavy today; it still suits products where several versions must be supported in parallel.

> **Real-world example:** For your portfolio and Pillpoint (Next.js on Vercel, NestJS on Railway), GitHub flow is ideal: every merge to `main` deploys, and every PR gets a Vercel preview URL. For the BloodBridge Flutter app, store review takes time and users update slowly, so a light variation works well: GitHub flow on `main`, plus a `release/1.5` branch cut when you submit to the stores, where only cherry-picked fixes go, tagged `v1.5.0`, `v1.5.1`.

> **In one line:** GitHub flow (short branches into an always-deployable `main`) suits most web projects; Git flow suits scheduled versioned releases; trunk-based development integrates tiny changes daily behind feature flags.

> **From the past:** In 2010 the Dutch developer **Vincent Driessen** published a blog post called "A successful Git branching model", which introduced Git flow and became one of the most copied diagrams in software. Ten years later, in 2020, he added a note to the top of the same post. He explained that web apps, which are delivered continuously and rarely need several versions supported at once, are usually better served by a simpler workflow such as GitHub flow. He still recommended Git flow for explicitly versioned software. The lesson for you: a process is a tool for a specific situation, so choose your branching model for how you release, not because a popular article recommended it.

## 32.27 Removing a committed secret

You committed `.env` with your OpenAI API key and pushed it to GitHub. This happens to experienced developers too. The order of steps matters.

> **Warning:** Once a secret has been pushed to GitHub, assume it is compromised. Automated bots scan public repositories for keys within minutes, and even a private repository has been cloned to other machines and CI caches. Removing it from history is clean-up; **revoking and replacing the secret is the actual fix**, and it comes first.

### Step 1: rotate the secret immediately

Revoke the leaked key and create a new one: the OpenAI dashboard for API keys, your database provider for a database password, the Firebase console for a service account, GitHub settings for a token. Update the new value in your local `.env`, in Vercel/Railway environment variables and in GitHub Actions secrets. Check the provider's usage logs for unexpected activity.

### Step 2: stop tracking the file

```bash
echo ".env" >> .gitignore
git rm --cached .env
git commit -m "chore: stop tracking .env"
```

### Step 3: remove it from history (if needed)

If the repository is public, or company policy requires it, rewrite history with **git filter-repo** (a separate tool recommended by the Git project; `git filter-branch` is the old, slow, error-prone way). Work on a fresh clone and warn your team first.

```bash
pip install git-filter-repo                     # or: sudo apt install git-filter-repo
git clone git@github.com:willaye/scamshield-api.git clean && cd clean
git filter-repo --invert-paths --path .env      # delete .env from every commit
# or replace the secret text everywhere but keep the files:
#   echo 'sk-proj-abc123==>REMOVED' > replacements.txt
#   git filter-repo --replace-text replacements.txt
git remote add origin git@github.com:willaye/scamshield-api.git   # filter-repo removes it
git push origin --force --all
git push origin --force --tags
```

Every commit hash after the first affected commit changes. Teammates must re-clone (or carefully reset) and must not push their old branches back. GitHub may still show the old commits through cached views or old pull request refs; GitHub Support can purge those.

### Preventing it

- Add `.env*` (with `!.env.example`) to `.gitignore` before the first commit.
- Turn on **secret scanning** and **push protection** (Settings → Code security). Push protection blocks a push that contains a recognised secret format, such as many API key and token formats.
- Run a scanner such as gitleaks in a pre-commit hook or in CI.
- Keep server secrets on the server: never put an OpenAI key in Flutter or in a `NEXT_PUBLIC_` variable (Volume 2, Chapter 6).

> **Common mistake:** Making a new commit that deletes the key from the file and thinking the problem is solved. The key is still in the previous commit, visible to anyone who runs `git log -p` or browses history on GitHub. Deleting it in a new commit hides it only from the current version.

> **In one line:** For a leaked secret, rotate it first, then stop tracking the file, then rewrite history with `git filter-repo` if required, and turn on push protection so it does not happen again.

> **From the past:** In October 2022 **Toyota** disclosed that part of the source code of T-Connect, its connected-car service, had been uploaded to a public GitHub repository by a development contractor in 2017. The code contained an access key to a server holding customer data, and it stayed public for almost five years before anyone noticed. Toyota said customer email addresses and customer numbers may have been exposed, and it replaced the key. The lesson for you: a secret pushed to a public repository is open to anyone who looks for as long as it stays there, so rotate leaked keys at once and let push protection stop them before they leave your laptop.

## 32.28 Large files and Git LFS

Git stores every version of every file forever, and every clone downloads all of it. Committing a 200 MB video, a 50 MB design file that changes weekly, or a 1 GB machine learning model makes the repository slow for everyone, forever, even after you delete the file. GitHub warns about files over 50 MB and rejects files over 100 MB.

> **The problem it solved:** Git was designed for source code: many small text files that compress and diff well. Game studios, design teams and ML engineers needed to version large binaries alongside code, and plain Git made their repositories enormous and slow to clone. GitHub created Git LFS as an open-source extension so large files could be tracked with normal Git commands while their contents live elsewhere.

**Git LFS** (Large File Storage) replaces large files in the repository with tiny text **pointer files** and stores the real content on a separate LFS server. Git LFS downloads only the versions you check out.

```bash
sudo apt install git-lfs          # or: brew install git-lfs
git lfs install                   # once per machine: sets up the Git hooks
git lfs track "*.psd"             # writes a rule to .gitattributes
git lfs track "models/*.onnx"
git add .gitattributes            # commit the tracking rules!
git add design/home.psd models/scam-classifier.onnx
git commit -m "build: track design files and models with LFS"
git lfs ls-files                  # which files are stored in LFS
```

A pointer file in the repository looks like this:

```text
version https://git-lfs.github.com/spec/v1
oid sha256:4d7a214614ab2935c943f9e0ff69d22eadbb8f32b1258daaa5e2ca24d17e2393
size 52428800
```

To move files that were already committed normally into LFS (this rewrites history):

```bash
git lfs migrate import --include="*.psd,*.onnx" --everything
```

> **Note:** GitHub gives each account a limited free LFS storage and bandwidth quota; beyond it you pay. For large ML models and datasets, dedicated storage (object storage such as S3 or R2, or the Hugging Face Hub, Volume 2, Chapter 5) is often better than LFS.

> **Tip:** Many "large file" problems are really "this should not be in Git at all" problems. Build output, APKs, database dumps, `node_modules` and uploaded user images belong in `.gitignore`, CI artifacts, GitHub Releases or object storage, not in the repository.

> **In one line:** Keep big binary files out of normal Git; use Git LFS for large assets that must be versioned with the code, and object storage for everything else.

> **From the past:** In 2017 **Microsoft** announced that it had moved the source code of Windows into Git. The repository held millions of files and hundreds of gigabytes of history, and a plain `git clone` or `git status` on it was far too slow to be usable. Microsoft built the **Git Virtual File System** (GVFS, later renamed VFS for Git), which downloaded a file only when a developer opened it, and it contributed many speed improvements back to Git itself. Its later work moved toward features now built into Git, such as partial clone and sparse checkout. The lesson for you: Git can handle enormous projects, but only if you stop downloading everything, so learn the tools that fetch just what you need.

## 32.29 Git hooks: Husky, lint-staged and commitlint

A **Git hook** is a script that Git runs automatically at certain moments: before a commit (`pre-commit`), after writing the message (`commit-msg`), before a push (`pre-push`). Hooks live in `.git/hooks/`, which is not committed, so teams use a tool that installs shared hooks from the repository.

For Node projects, **Husky** installs the hooks, **lint-staged** runs linters only on the staged files (fast), and **commitlint** checks the message against Conventional Commits.

```bash
npm install --save-dev husky lint-staged @commitlint/cli @commitlint/config-conventional
npx husky init      # creates .husky/pre-commit and adds "prepare": "husky" to package.json
```

```json
{
  "scripts": {
    "prepare": "husky"
  },
  "lint-staged": {
    "*.{ts,tsx}": ["eslint --fix", "prettier --write"],
    "*.{json,md,css}": "prettier --write"
  }
}
```

The `prepare` script runs automatically after `npm install`, so every teammate gets the hooks without doing anything. The `lint-staged` block maps file patterns to commands.

```bash
# .husky/pre-commit  (runs before each commit; a non-zero exit aborts it)
npx lint-staged
```

```bash
# .husky/commit-msg  ($1 is the path to the file holding the message)
npx --no -- commitlint --edit "$1"
```

```javascript
// commitlint.config.js
export default { extends: ['@commitlint/config-conventional'] };
```

Now `git commit -m "fixed stuff"` fails with a message such as "subject may not be empty" and "type may not be empty", while `git commit -m "fix(auth): refresh token before expiry"` passes.

For Python projects such as the ScamShield AI FastAPI backend, the **pre-commit** framework does the same job with a `.pre-commit-config.yaml` file:

```yaml
# .pre-commit-config.yaml
repos:
  - repo: https://github.com/astral-sh/ruff-pre-commit
    rev: v0.14.0          # pin a version; `pre-commit autoupdate` bumps it
    hooks:
      - id: ruff          # lint
        args: [--fix]
      - id: ruff-format   # format
  - repo: https://github.com/gitleaks/gitleaks
    rev: v8.28.0
    hooks:
      - id: gitleaks      # block commits that contain secrets
```

```bash
pip install pre-commit
pre-commit install          # writes the hook into .git/hooks/pre-commit
pre-commit run --all-files  # run every hook on the whole project once
```

> **Note:** Hooks run on the developer's machine and can be skipped with `git commit --no-verify`. They are a fast early warning, not a guarantee. CI (section 32.25) must run the same checks, because CI cannot be skipped.

> **In one line:** Git hooks run checks at commit time; Husky and lint-staged (Node) or pre-commit (Python) share them across the team, and CI repeats them as the real gate.

## 32.30 Common disasters and how to recover

Before trying any fix, stop and run `git status` and `git log --oneline --graph -10`. If you are scared, make a safety copy of the branch first: `git branch backup-before-fix`. A label costs nothing and can save hours.

| Disaster | Recovery |
|---|---|
| Typo in the last commit message (not pushed) | `git commit --amend -m "new message"` |
| Forgot a file in the last commit (not pushed) | `git add file && git commit --amend --no-edit` |
| Committed to `main` instead of a branch (not pushed) | `git switch -c feature/x`, `git switch main`, `git reset --hard origin/main` |
| Committed to the wrong branch | `git switch right-branch`, `git cherry-pick <hash>`, then remove it from the wrong branch with `reset` (unpushed) or `revert` (pushed) |
| Staged a file by mistake | `git restore --staged file` |
| Want to discard all local edits | `git stash -u` (recoverable) or `git restore . && git clean -fd` (permanent) |
| `git reset --hard` deleted commits | `git reflog`, then `git reset --hard HEAD@{n}` |
| Deleted a branch with unmerged work | `git reflog`, find its last commit, `git branch name <hash>` |
| A rebase went wrong (still in progress) | `git rebase --abort` |
| A rebase went wrong (finished) | `git reflog`, find "rebase (start)", reset to the entry before it |
| A merge is full of conflicts you do not understand | `git merge --abort` |
| Pushed a bad commit to `main` | `git revert <hash>` and push |
| Pushed a bad merge to `main` | `git revert -m 1 <merge-hash>` and push |
| Someone force-pushed over your work on GitHub | Your local clone still has your commits; `git push --force-with-lease` them back after agreeing with the team, or the other person's reflog has them |
| Pushed a secret | Section 32.27: rotate first |
| "detached HEAD" and you made commits | `git switch -c rescue` to keep them |
| Push rejected (non-fast-forward) | `git pull --rebase`, resolve, `git push` |
| "refusing to merge unrelated histories" | `git pull origin main --allow-unrelated-histories` |
| Huge file committed and push rejected | If not pushed: `git reset --soft HEAD~1`, unstage it, add to `.gitignore`; if deep in history, `git filter-repo` or `git lfs migrate import` |
| `.git/index.lock` exists | Another Git process crashed; if none is running, delete `.git/index.lock` |
| Line endings changed every line | Add `.gitattributes`, then `git add --renormalize .` and commit |

> **Common mistake:** Deleting the folder and re-cloning whenever Git gets confusing. You lose unpushed commits, stashes, local branches and the reflog, which is exactly what you needed to recover. Almost every situation in the table above is fixable in one or two commands without re-cloning.

> **Key idea:** Committed work is almost never lost, because commits stay in the object database and the reflog. Uncommitted work is easily lost. So the best disaster prevention is simple: commit early, commit often, push your branch, and never run `reset --hard`, `clean -fdx` or `push --force` without checking first.

## 32.31 Putting it all together: a BloodBridge feature from issue to release

This walk-through uses everything in the chapter. The BloodBridge NestJS API is on GitHub with `main` protected (PR required, one approval, CI must pass, no force pushes) and GitHub flow. Hospitals have asked for a blood group filter on donor search.

### 1. Create the issue and a linked branch

```bash
cd ~/projects/bloodbridge-api
gh issue create --title "Filter donor search by blood group" \
  --body "Hospitals need only compatible donors in results." --label feature
# Created issue #42

git switch main
git pull --ff-only                       # start from the latest main
git switch -c feat/42-blood-group-filter
```

### 2. Work in small commits

```bash
# Schema change (Chapter 31, Prisma ORM)
npx prisma migrate dev --name donor_blood_group_index
git add prisma/
git commit -m "feat(db): index donors on bloodGroup and lastDonationAt"

# DTO and service
git add src/donors/dto/search-donors.dto.ts src/donors/donors.service.ts
git commit -m "feat(search): filter donors by blood group"

# Tests
git add src/donors/donors.service.spec.ts
git commit -m "test(search): cover blood group and cooldown filters"

git log --oneline main..HEAD
```

```text
c41e7a2 test(search): cover blood group and cooldown filters
8b0f3d9 feat(search): filter donors by blood group
2d6a915 feat(db): index donors on bloodGroup and lastDonationAt
```

### 3. Stay up to date with `main`

While you worked, a teammate merged an auth change. Rebase your unshared branch on top:

```bash
git fetch origin
git rebase origin/main
# A conflict in src/app.module.ts: both of you added an import.
# Keep both imports, then:
git add src/app.module.ts
git rebase --continue
npm test                                  # make sure everything still passes
```

### 4. Push and open the pull request

```bash
git push -u origin feat/42-blood-group-filter
gh pr create --title "feat(search): filter donors by blood group" \
  --body "Closes #42. Adds optional bloodGroup query param and an index."
gh pr checks --watch                      # wait for CI: lint, typecheck, test, build
```

### 5. Address review feedback

The reviewer asks for validation that rejects unknown blood groups. You fix it as a fixup commit so it can be squashed neatly:

```bash
git add src/donors/dto/search-donors.dto.ts
git commit --fixup 8b0f3d9
git push                                  # reviewers see only the new change
```

After approval, either squash-merge on GitHub (the fixup disappears into one commit), or clean up yourself first:

```bash
git rebase -i --autosquash origin/main
git push --force-with-lease               # safe: your own branch only
```

### 6. Merge and clean up

```bash
gh pr merge --squash --delete-branch
# Issue #42 closes automatically ("Closes #42"); CI on main deploys to Railway.
git switch main
git pull --ff-only
git branch -D feat/42-blood-group-filter  # -D because it was squash-merged
```

### 7. Release

```bash
git log --oneline v1.4.1..HEAD            # what changed since the last release
# feat commits present, no breaking changes → minor bump: 1.5.0
npm version minor -m "chore(release): %s" # bumps package.json, commits, tags v1.5.0
git push --follow-tags
gh release create v1.5.0 --title "BloodBridge API 1.5.0" --generate-notes
```

`npm version minor` updates the `version` field in `package.json` and `package-lock.json`, commits with your message (`%s` becomes the version) and creates an annotated tag `v1.5.0`. On a protected `main` you would do this through a release PR instead, or let a tool such as release-please do it in CI (Chapter 34).

### 8. A hotfix a week later

A crash appears in production in `1.5.0`. You fix it on a branch, merge it through a PR, and release `1.5.1`:

```bash
git switch -c fix/57-null-location main
# ...fix, test, commit "fix(search): handle donors without a location"...
git push -u origin fix/57-null-location
gh pr create --fill
# after approval and merge:
git switch main && git pull --ff-only
npm version patch -m "chore(release): %s" # v1.5.1
git push --follow-tags
```

If instead the release had to be undone immediately, `git revert -m 1 <merge-hash>` on `main` would remove the feature safely, and the deployment pipeline would ship the reverted code.

```text
Summary of the flow

issue #42 ─► branch ─► small commits ─► rebase on main ─► push
   ─► PR + CI ─► review ─► fixups ─► squash merge ─► deploy
   ─► tag v1.5.0 + GitHub Release ─► hotfix v1.5.1
```

## Git cheat sheet

| Goal | Command |
|---|---|
| Set identity | `git config --global user.name "..."` · `user.email "..."` |
| New repository / copy one | `git init` · `git clone <url>` |
| What changed? | `git status -sb` · `git diff` · `git diff --staged` |
| Stage / stage parts | `git add <path>` · `git add -p` |
| Commit | `git commit -m "type(scope): subject"` |
| Fix last commit (unpushed) | `git commit --amend` |
| History graph | `git log --oneline --graph --all` |
| Who changed this line? | `git blame -L 10,20 file` |
| Find commits adding text | `git log -S "text" -p` |
| Discard file edits | `git restore <file>` |
| Unstage | `git restore --staged <file>` |
| Stop tracking a file | `git rm --cached <file>` |
| New branch / switch | `git switch -c name` · `git switch name` |
| Merge / abort | `git merge name` · `git merge --abort` |
| Rebase on main | `git fetch && git rebase origin/main` |
| Clean up commits | `git rebase -i origin/main` |
| Copy one commit | `git cherry-pick -x <hash>` |
| Shelve work | `git stash push -u -m "msg"` · `git stash pop` |
| Undo commits (unpushed) | `git reset --soft HEAD~1` (keep) · `--hard` (discard) |
| Undo commits (pushed) | `git revert <hash>` · merges: `git revert -m 1 <hash>` |
| Recover anything | `git reflog` → `git branch rescue <hash>` |
| Find the bad commit | `git bisect start` · `bad` · `good <ref>` · `reset` |
| Tag a release | `git tag -a v1.5.0 -m "..."` · `git push --follow-tags` |
| Download / integrate / upload | `git fetch` · `git pull --rebase` · `git push` |
| Safe force push (own branch) | `git push --force-with-lease` |
| Open a PR | `gh pr create --fill` |
| Check out a PR | `gh pr checkout 57` |
| Merge a PR | `gh pr merge --squash --delete-branch` |
| Why is it ignored? | `git check-ignore -v <file>` |
| Track big files | `git lfs track "*.psd"` |

## Chapter summary

- **Version control** records every change with who, when and why. Git (Linus Torvalds, 2005) is **distributed**: every clone has the full history, unlike centralised CVS and SVN. **GitHub** hosts Git repositories and adds pull requests, issues and Actions.
- Inside `.git`, Git stores **blobs** (file contents), **trees** (folders) and **commits** (snapshot + parents + author + message), each named by a **SHA hash** of its contents. **Branches** and **tags** are refs: small files holding a commit hash. **HEAD** points at the current branch.
- Changes move from the **working tree** to the **staging area** (`git add`) to the **repository** (`git commit`).
- Configure your name, email, `init.defaultBranch`, editor and line endings once; use `.gitattributes` for team-wide line-ending rules.
- Make **small commits** with **imperative messages**; **Conventional Commits** (`feat`, `fix`, `feat!`) let tools generate changelogs and version numbers.
- Inspect with `log`, `show`, `diff` (`--staged`, two dots vs three dots) and `blame`; find text with `log -S`.
- `.gitignore` keeps dependencies, build output and secrets out, but does not affect already tracked files (`git rm --cached`).
- **Merging** fast-forwards when possible or creates a **merge commit** from the common ancestor. **Conflicts** are resolved by editing the file, removing the markers, testing, `git add` and `git commit`.
- **Rebase** replays commits on a new base for linear history, but rewrites hashes: never rebase commits others have. Interactive rebase cleans up commits; `--force-with-lease` is the safe way to update your own rebased branch.
- `cherry-pick` copies commits, `stash` shelves work briefly, `worktree` gives a second working folder.
- `reset` (soft, mixed, hard) moves a branch back and rewrites history; `revert` undoes safely with a new commit. The **reflog** recovers almost any lost commit; `bisect` finds the commit that introduced a bug.
- **Annotated tags** mark releases; **SemVer** `MAJOR.MINOR.PATCH` signals breaking changes, features and fixes.
- `fetch` downloads safely; `pull` fetches and integrates; `push` uploads and refuses to overwrite unseen work.
- On GitHub: authenticate with **SSH keys**, use the **`gh` CLI**, work through **pull requests** with review, track work in **issues**, contribute with **forks**, protect `main` with **branch rules** and **CODEOWNERS**, and run CI with **GitHub Actions**.
- Choose a **branching strategy**: GitHub flow for most web projects, Git flow for scheduled versioned releases, trunk-based for fast teams with feature flags.
- A leaked secret must be **rotated first**; then remove it from history with `git filter-repo` and enable push protection. Use **Git LFS** for large binaries and **hooks** (Husky, lint-staged, commitlint, pre-commit) for fast local checks.

## Key terms

| Term | Simple meaning |
|---|---|
| Version control | Recording changes to files over time so you can review and undo them |
| Repository | A project's files plus its complete history (the `.git` folder) |
| Distributed VCS | Every copy of the repository has the full history |
| Commit | A permanent snapshot of the project with a message, author and parent |
| Blob | Git's stored contents of one file |
| Tree | Git's record of a folder: names pointing to blobs and trees |
| SHA hash | The fingerprint that names every Git object |
| Ref | A name pointing to a commit (branch, tag, remote-tracking branch) |
| Branch | A movable label for a line of work |
| HEAD | The ref that says which branch or commit you are on |
| Detached HEAD | HEAD pointing directly at a commit, not a branch |
| Working tree | The files on disk you edit |
| Staging area / index | The draft of your next commit |
| Untracked file | A file Git has never been told to track |
| `.gitignore` | Patterns of files Git should not track |
| Fast-forward | A merge that just moves the label forward |
| Merge commit | A commit with two parents that joins two branches |
| Merge base | The last common ancestor of two branches |
| Merge conflict | Both sides changed the same lines; a human must decide |
| Rebase | Replaying commits on top of a new base commit |
| Interactive rebase | Rewriting local commits: reorder, squash, edit, drop |
| Squash | Combining several commits into one |
| Cherry-pick | Copying one commit onto another branch |
| Stash | A temporary shelf for uncommitted changes |
| Reset | Moving a branch to another commit (soft, mixed, hard) |
| Revert | A new commit that undoes an earlier one |
| Reflog | A local log of where HEAD and branches have been |
| Bisect | Binary search through history to find a bad commit |
| Tag | A fixed name for one commit, usually a release |
| Semantic versioning | MAJOR.MINOR.PATCH version numbers with meaning |
| Remote / origin | A named URL of another copy; `origin` is the default |
| Remote-tracking branch | Your local memory of a remote branch, e.g. `origin/main` |
| Upstream | The remote branch a local branch is linked to |
| Fetch / pull / push | Download / download and integrate / upload |
| Force-with-lease | A force push that refuses if the remote changed |
| Pull request | A reviewed proposal to merge one branch into another |
| Fork | Your own GitHub copy of someone else's repository |
| Branch protection / ruleset | GitHub rules that restrict how a branch can change |
| CODEOWNERS | A file assigning required reviewers to paths |
| Conventional Commits | A `type(scope): subject` commit message standard |
| Git hook | A script Git runs automatically at an event, such as pre-commit |
| Git LFS | An extension that stores large files outside the normal repository |
| Feature flag | A runtime switch that hides unfinished code paths |

## Exercises

1. In `/tmp`, create a repository, make two commits, then use `git cat-file -p` to print the latest commit, its tree and one blob. Draw the object graph on paper.
2. Configure Git globally with your name, email, `init.defaultBranch main`, VS Code as editor and the `lg` alias from section 32.4. Show the result with `git config --list --show-origin`.
3. Edit two different parts of one file. Use `git add -p` to stage only one of the changes, then show the difference between `git diff` and `git diff --staged`.
4. Write a `.gitignore` for a Next.js project that ignores `node_modules`, `.next`, `.env*` but keeps `.env.example`. Prove it works with `git status` and `git check-ignore -v`.
5. Rewrite these messages as Conventional Commits: "fixed login", "new map feature", "updated readme", "changed api response (apps must update)".
6. Create a branch, commit on it, and merge it into `main` so that it fast-forwards. Then repeat with commits on both branches so that Git creates a merge commit. Compare the two with `git log --oneline --graph`.
7. Deliberately create a merge conflict in a NestJS-style `app.module.ts` (both branches add a module to `imports`). Resolve it so both modules are kept, using VS Code's merge editor.
8. Make five messy commits on a branch ("wip", "typo", "fix test"...). Use `git rebase -i` to turn them into two clean commits with good messages.
9. Run `git reset --hard HEAD~3` on a scratch branch, then recover the three commits with the reflog.
10. Use `git bisect run` with a small script that fails when a file contains the word `BUG`, across a history of 20 commits where one commit introduces it.
11. Push a project to a new GitHub repository using SSH and `gh repo create`. Open a pull request from a feature branch, review your own diff on GitHub, and squash-merge it with `gh pr merge`.
12. On your GitHub repository, add a ruleset for `main`: require a PR, require a status check from a simple Actions workflow (lint and test), and block force pushes. Try to push directly to `main` and record the error.
13. Add Husky, lint-staged and commitlint to your portfolio project. Show that `git commit -m "stuff"` is rejected and that `git commit -m "docs: explain theme colours"` is accepted.
14. In a scratch repository, commit a fake `.env` containing `API_KEY=fake123`, make three more commits, then remove the file from all of history with `git filter-repo`. Verify with `git log --all -p | grep fake123` that nothing is found. Write down the steps you would take first if the key were real.

## Interview questions

> **Interview:** What is the difference between Git and GitHub?

Git is a distributed version control system: a program that runs locally and stores a project's history as snapshots in a `.git` directory. GitHub is a hosting service for Git repositories that adds collaboration features on top: pull requests and code review, issues, permissions, branch protection, GitHub Actions for CI/CD, and security scanning. You can use Git without GitHub, and alternatives such as GitLab and Bitbucket host Git repositories in the same way.

> **Interview:** How does Git store data internally?

Git is a content-addressed object store. File contents are stored as blobs, directories as trees that map names to blobs and subtrees, and each commit points to one root tree, its parent commit or commits, and author, committer and message metadata. Every object is named by a hash of its contents, so identical content is stored once and any corruption or change to history is detectable. Branches and tags are refs, small files containing a commit hash, and HEAD points to the current branch. Committing writes new objects and moves the current branch ref forward.

> **Interview:** Explain the difference between merge and rebase, and when you would use each.

Both integrate changes from one branch into another. Merge keeps existing commits unchanged and, if both branches diverged, creates a merge commit with two parents; it preserves the true history and is safe on shared branches. Rebase replays a branch's commits on top of another base, producing new commits with new hashes and a linear history. I rebase my own unshared feature branch onto the latest `main` to keep history clean and resolve conflicts commit by commit, then update the remote with `--force-with-lease`. I never rebase commits that others have pulled, and I use merge, or the team's PR merge strategy, for shared branches.

> **Interview:** What is the difference between `git reset` and `git revert`?

`git reset` moves the current branch pointer to another commit, effectively removing later commits from the branch. With `--soft` the changes stay staged, with `--mixed` they stay in the working tree unstaged, and with `--hard` they are discarded. Because it rewrites history, it is only appropriate for commits that have not been shared. `git revert` creates a new commit that applies the inverse of an earlier commit, so history is preserved and it is safe on `main` and other shared branches. For a merge commit you pass `-m 1` to say which parent is the mainline.

> **Interview:** What is the difference between `git fetch` and `git pull`?

`git fetch` downloads new commits and refs from a remote and updates remote-tracking branches such as `origin/main`, without changing local branches or the working tree. `git pull` runs a fetch and then integrates the upstream branch into the current branch, by merging by default or by rebasing with `--rebase`. Fetching first lets you inspect incoming changes with `git log main..origin/main` before integrating them.

> **Interview:** Walk me through resolving a merge conflict.

First I run `git status` to see which files are unmerged. In each file I read the conflict markers: the section between `<<<<<<< HEAD` and `=======` is the current branch's version and the section up to `>>>>>>>` is the incoming one. I decide the correct result, which is often a combination of both, delete the markers, and run the type-checker and tests. Then I `git add` each resolved file and run `git commit` to finish the merge, or `git rebase --continue` during a rebase. If I do not understand one side, I talk to its author or abort with `git merge --abort`. For lock files I resolve the manifest and regenerate the lock file instead of editing it.

> **Interview:** You accidentally ran `git reset --hard` and lost several commits. How do you recover them?

Commits are not deleted by a reset; only the branch pointer moves. I run `git reflog`, which lists every position HEAD has had, find the entry from just before the reset, and run `git reset --hard HEAD@{n}` or, more cautiously, `git branch rescue <hash>` to put a label on the lost commits. This works as long as the reflog entries have not expired and garbage collection has not removed the unreachable objects, which by default takes weeks. Uncommitted changes destroyed by `--hard` cannot be recovered this way, because they were never stored as objects.

> **Interview:** A teammate pushed an API key to GitHub. What do you do?

The first step is to revoke and rotate the key at the provider, because once pushed it must be treated as compromised, and to check the provider's logs for misuse. Then update the new key in every environment that needs it (local `.env`, hosting platform variables, CI secrets). Next, stop tracking the file with `git rm --cached` and add it to `.gitignore`. If the repository is public or policy requires it, rewrite history with `git filter-repo` to remove the file or the string, force-push all branches and tags, ask the team to re-clone, and ask GitHub Support to purge cached views if needed. Finally, prevent a repeat with secret scanning, push protection and a pre-commit secret scanner.

> **Interview:** What branching strategy would you choose for a small team building a Next.js app and a NestJS API?

GitHub flow. `main` is always deployable and protected: changes go through short-lived feature branches, pull requests with at least one review, and required CI checks for lint, type-check, tests and build. Every merge to `main` deploys automatically, with Vercel preview deployments for each PR. Git flow's `develop` and release branches add overhead that continuous web deployment does not need. If the team also ships a mobile app with store releases, I would add short-lived release branches and tags for each app version, and use feature flags for unfinished work so `main` stays releasable.

> **Interview:** What does `git push --force-with-lease` do, and why is it preferred over `--force`?

Both overwrite the remote branch with your local branch, which is needed after rebasing or amending commits that were already pushed. `--force` overwrites unconditionally, so if someone else pushed commits in the meantime, they are removed from the remote. `--force-with-lease` first checks that the remote branch still points where your remote-tracking branch says it was; if it has moved, the push is rejected, so you cannot silently destroy work you have not seen. It should still only be used on your own branches, and `main` should block force pushes entirely.
