# Chapter 3: The Terminal and Linux

Every professional developer lives partly inside a terminal. You create projects with it (`npx create-next-app`, `nest new`, `flutter create`), install packages, run servers, read logs, connect to remote machines, deploy, back up databases and fix production problems. Servers in the cloud usually have no screen, no mouse and no desktop at all; the terminal is the only way in.

The terminal looks frightening at first: a black window and a blinking cursor. By the end of this chapter it will feel like the fastest tool you own. We start with the very first command and finish by writing a small script that backs up a PostgreSQL database automatically.

**What you will learn in this chapter**

- The difference between a terminal, a shell and a console, and why they still matter
- How every command is built: command, options and arguments
- Moving around the file system and managing files and folders
- Reading, editing and searching files
- Pipes and redirection: combining small commands into powerful ones
- Users, `sudo` and file permissions
- Environment variables and `PATH`, and how `.env` files relate to them
- Running, stopping and backgrounding processes, and managing services
- Package managers: `apt`, `npm`, `npx`, `pip`, `pub`, and version managers
- SSH: logging in to remote servers securely
- Writing your own shell scripts
- The same commands on Linux, macOS and Windows

> **Analogy:** A graphical interface is a restaurant with a picture menu: easy, but you can only order what is pictured. The terminal is speaking directly to the chef: you need to learn the words, but you can ask for anything, combine requests, and repeat your favourite order with a single word.

## 3.1 Terminal, shell, console and command line

These words are used loosely, but each means something specific.

| Word | What it actually is | Examples |
|---|---|---|
| **Terminal** (terminal emulator) | The **window** program that shows text and sends your keystrokes | GNOME Terminal, Konsole, the VS Code terminal, Windows Terminal, iTerm2 |
| **Shell** | The **program inside** the terminal that reads your commands, runs them and shows the results | `bash`, `zsh`, `fish`, PowerShell |
| **Console** | Originally the physical screen and keyboard attached to a machine; today often used to mean "terminal" | The Linux text console you get with Ctrl+Alt+F3 |
| **Command line** / CLI | The general style of working by typing commands, as opposed to a GUI | "Use the CLI to deploy" |

> **Difference:** **terminal vs shell.** The terminal is the **TV screen**; the shell is the **channel** you are watching. You can run `bash` or `zsh` inside the same terminal window, and the same `bash` inside different terminal programs.

> **The problem it solved:** In the 1960s and 1970s, people used computers through **teletypes**, electric typewriters connected to the machine. You typed a command; the computer printed the answer on paper. This is why Linux still calls terminals **TTY** (from *teletype*). Later, screens replaced paper, and today's terminal windows *emulate* those screens. The first Unix shell was written by Ken Thompson in 1971. The **Bourne shell** (`sh`, 1979) added scripting. **Bash** (the "Bourne Again Shell", 1989, by Brian Fox for the GNU project) became the default on Linux. **Zsh** (1990) is very similar to Bash with extra conveniences and has been the default on macOS since 2019. Everything in this chapter works in both Bash and Zsh.

### Why the command line still matters

- **Servers have no GUI.** A Linux server on Railway, AWS or DigitalOcean is controlled only through a terminal.
- **Automation.** Anything you type can be saved in a script and run again, or run automatically by CI/CD.
- **Speed.** Renaming 500 files, finding every `TODO` in a project or filtering a 2 GB log takes one line.
- **Tooling.** Git, npm, the Flutter SDK, the NestJS CLI, Prisma, Docker and almost every developer tool are command-line programs first.

> **In one line:** The terminal is a window; the shell inside it is a program that turns your typed words into actions.

## 3.2 The anatomy of a command

### The prompt

When the shell is ready, it shows a **prompt**:

```text
willaye@laptop:~/Desktop/Portfolio$ _
   │       │          │            │
 user   computer   current folder  $ = normal user (# = root, the admin)
```

You type after the prompt and press Enter. In this book, lines starting with `$` show a command; you type only what comes after the `$`.

### Command, options and arguments

Every command follows the same pattern:

```text
   ls     -l -a      --human-readable      /var/log
   │      └─┬──┘     └──────┬───────┘      └──┬───┘
command  short options   long option        argument
```

| Part | Meaning | Example |
|---|---|---|
| **Command** | The program to run | `ls`, `git`, `npm`, `flutter` |
| **Short option** | One dash, one letter; can be combined | `-l -a` is the same as `-la` |
| **Long option** | Two dashes, a full word; easier to read in scripts | `--all`, `--human-readable` |
| **Option with a value** | Some options take a value | `-n 20`, `--port 8000`, `--port=8000` |
| **Argument** | What the command works on: files, folders, names | `/var/log`, `README.md` |
| **Subcommand** | Many tools have commands inside the command | `git commit`, `npm install`, `flutter build apk` |

```bash
ls -la ~/Desktop               # long listing of all files, including hidden ones
git commit -m "Add donor search"
npm install --save-dev prisma
flutter build apk --release
docker run -p 5432:5432 -d postgres:16
```

> **Tip:** Separate arguments by spaces. If an argument itself contains a space, wrap it in quotes: `cd "My Projects"` or escape the space with a backslash: `cd My\ Projects`. Without quotes, the shell sees two arguments, `My` and `Projects`.

### Getting help

You never need to memorise every option.

```bash
ls --help            # a short summary of options (most commands)
man ls               # the full manual page; press q to quit, / to search
tldr tar             # short practical examples (install: sudo apt install tldr)
git help commit      # tool-specific help
npm help install
```

### Keyboard shortcuts that save hours

| Keys | Action |
|---|---|
| **Tab** | Auto-complete a command, file or folder name. Press twice to see all options. |
| **↑ / ↓** | Move through previously used commands |
| **Ctrl + R** | Search your command history; type part of an old command |
| **Ctrl + C** | **Stop** the running command (for example, stop `npm run dev`) |
| **Ctrl + D** | End input / log out of the shell or a remote session |
| **Ctrl + L** | Clear the screen (same as `clear`) |
| **Ctrl + A / Ctrl + E** | Jump to the start / end of the line |
| **Ctrl + U** | Delete everything before the cursor |
| **Ctrl + W** | Delete the previous word |
| **Ctrl + Z** | Pause the running command and put it in the background (section 3.10) |
| **Ctrl + Shift + C / V** | Copy / paste inside most Linux terminals (plain Ctrl+C means "stop") |
| `!!` | Repeat the last command; `sudo !!` repeats it with administrator rights |

```bash
history              # your recent commands, numbered
history | grep prisma   # find that long Prisma command you ran last week
```

> **Common mistake:** Pressing Ctrl+C to copy text in a Linux terminal. In a terminal, Ctrl+C sends a "stop" signal to the running program. Use **Ctrl+Shift+C** to copy and **Ctrl+Shift+V** to paste.

> **Looking ahead:** A new kind of tool has arrived in the terminal: AI coding assistants that read your files, suggest commands and can run them for you. Several large AI companies now ship command-line assistants of this kind, and many developers already use them every day. Expect more of your terminal work to start as a plain-English request that an assistant turns into commands. What to learn now: the basics in this chapter, so you can read every command an assistant proposes and refuse the dangerous ones before they run.

## 3.3 Moving around the file system

Recall the Linux folder tree from Chapter 1: one tree starting at `/`, with your personal files under `/home/willaye`, also written `~`. At any moment, your shell is "standing" in one folder, called the **current working directory**.

```bash
pwd                  # print working directory: where am I?
ls                   # list what is here
ls -l                # long format: permissions, owner, size, date
ls -a                # include hidden files (names starting with .)
ls -lah              # all of the above, with human-readable sizes (K, M, G)
ls -lt               # sort by modification time, newest first

cd Desktop           # go into Desktop (relative path)
cd /var/log          # go to an absolute path
cd ..                # go up one level
cd ../..             # go up two levels
cd ~                 # go home (plain 'cd' does the same)
cd -                 # go back to the previous folder
tree -L 2            # show the folder tree two levels deep (sudo apt install tree)
```

### Reading `ls -l`

```text
-rw-r--r--  1 willaye willaye  2.1K Nov  7 00:20 package.json
drwxr-xr-x 12 willaye willaye  4.0K Nov  7 00:22 src
│└──┬────┘    └──┬──┘ └──┬──┘  └┬─┘ └─────┬────┘ └────┬─────┘
│ permissions   owner   group   size   last modified     name
└ type: - = file, d = directory, l = link
```

The permission letters are explained in section 3.8.

> **Tip:** Drag a folder from the file manager into the terminal window and its full path is pasted automatically. In VS Code, the built-in terminal (Ctrl+`) opens directly in your project folder.

## 3.4 Creating, copying, moving and deleting

```bash
mkdir notes                      # create a folder
mkdir -p src/users/dto           # create nested folders in one go (-p = parents)
touch README.md                  # create an empty file (or update its time)

cp a.txt b.txt                   # copy a file
cp -r src backup-src             # copy a folder and everything in it (-r = recursive)
mv old.txt new.txt               # rename
mv report.pdf ~/Documents/       # move into another folder

rm file.txt                      # delete a file
rm -r old-folder                 # delete a folder and everything in it
rmdir empty-folder               # delete a folder only if it is empty
rm -i *.log                      # ask before deleting each file
```

> **Warning:** `rm` does **not** move files to the Trash. Deleted files are gone. `rm -rf` (recursive + force, no questions) on the wrong path can erase a whole project or system, and a typo such as an extra space in `rm -rf / home/me/tmp` is catastrophic. Before using `rm -r`, run `ls` with the same path to see exactly what will be removed. On a desktop, `gio trash file.txt` moves a file to the Trash instead, so it can be restored.

### Wildcards (globbing)

The shell expands special characters into matching file names **before** the command runs.

| Pattern | Matches | Example |
|---|---|---|
| `*` | Any number of any characters | `*.ts` → every TypeScript file here |
| `?` | Exactly one character | `file?.txt` → `file1.txt`, `fileA.txt` |
| `[abc]` | One of the listed characters | `[A-Z]*.md` → Markdown files starting with a capital |
| `{a,b}` | Each alternative in turn | `mkdir -p src/{users,donors,auth}` → three folders |
| `**` | Any depth of folders (Zsh, or Bash with `shopt -s globstar`) | `ls **/*.spec.ts` |

```bash
mkdir -p src/{controllers,services,dto}     # three folders in one command
cp *.png ~/Pictures/                        # copy every PNG here
echo src/*.ts                               # see what a pattern expands to before using it
```

> **From the past:** On 31 January 2017 an engineer at **GitLab** was working late to fix a problem with database replication. He meant to delete a data folder on a broken secondary server, but ran `rm -rf` in a terminal connected to the main production database instead. He stopped the command within seconds, but a large part of the data was already gone. When the team turned to its backups, they found that several of the backup methods had not been working. GitLab restored from a copy taken about six hours earlier and lost the changes made in between. The lesson for you: before any `rm -rf`, check which machine and which folder you are in, and test that your backups can actually be restored.

## 3.5 Reading and editing files

```bash
cat package.json             # print the whole file
less server.log              # scroll through a long file (q to quit, / to search, G to end)
head -n 20 data.csv          # first 20 lines
tail -n 50 error.log         # last 50 lines
tail -f /var/log/syslog      # follow: keep showing new lines as they are written
wc -l src/app.module.ts      # count lines (-w words, -c bytes)
diff old.json new.json       # show the differences between two files
```

> **Real-world example:** While your NestJS app runs in production, `tail -f logs/app.log` (or `journalctl -u myapp -f`, section 3.10) shows every new log line live. Reproduce the bug in the app and watch the error appear in real time.

### Editing in the terminal

On a server you often have no VS Code, so you edit in the terminal.

**nano** is the easiest. The shortcuts are shown at the bottom of the screen (`^` means Ctrl).

```bash
nano .env          # Ctrl+O then Enter to save, Ctrl+X to exit
```

**vim** is everywhere and very powerful, but confusing at first because it has **modes**. The minimum you must know:

| Keys | Action |
|---|---|
| `i` | Enter **insert** mode to type text |
| `Esc` | Return to **normal** mode |
| `:w` then Enter | Save |
| `:q` then Enter | Quit |
| `:wq` | Save and quit |
| `:q!` | Quit **without** saving |
| `/word` | Search for "word" |
| `dd` | Delete the current line (normal mode) |
| `u` | Undo |

> **Tip:** Git sometimes opens vim for a commit message. If you are stuck, press `Esc`, type `:wq` and press Enter. To make Git use nano instead: `git config --global core.editor nano`.

## 3.6 Finding things

```bash
# Find files by name, type, size or date
find . -name "*.dto.ts"                   # all DTO files under the current folder
find . -type d -name node_modules -prune  # list node_modules folders
find ~ -size +500M                        # files bigger than 500 MB in your home
find . -mtime -1                          # changed in the last 24 hours

# Search INSIDE files
grep "DATABASE_URL" .env                   # lines containing the text
grep -rn "TODO" src/                       # recursive, with line numbers
grep -rni "socket" src/ --include="*.ts"   # case-insensitive, only .ts files
grep -v "DEBUG" app.log                    # lines that do NOT contain DEBUG
rg "useEffect" src/                        # ripgrep: much faster, respects .gitignore

# Find programs
which node                                 # the full path of the program that would run
type flutter                               # also explains aliases and functions
```

> **Difference:** **`find` vs `grep`.** `find` searches for **files** by their name, type, size or date. `grep` searches for **text inside** files. To find every file that mentions `PrismaService`, use `grep -rl PrismaService src/` (`-l` lists only file names).

> **Tip:** `which node` is a quick answer to "which version am I really running?". If it shows `/usr/bin/node`, it is the system Node; if it shows `~/.nvm/versions/node/v22.../bin/node`, it is the one managed by nvm (section 3.11).

## 3.7 Pipes and redirection: the real power of the shell

### The Unix philosophy

> **The problem it solved:** Early programs tried to do everything themselves, and every program did it differently. The creators of Unix chose a different philosophy, summarised by Doug McIlroy in 1978: **write programs that do one thing well, and write programs that work together, using text as the common language.** In 1973 McIlroy added the **pipe** (`|`) to Unix, which sends the output of one program directly into the input of another. Small tools could now be combined like building blocks, which is still how the terminal works today.

### Three standard streams

Every process starts with three channels:

| Stream | Number | Default | Used for |
|---|---|---|---|
| **stdin** (standard input) | 0 | The keyboard | Data coming in |
| **stdout** (standard output) | 1 | The screen | Normal results |
| **stderr** (standard error) | 2 | The screen | Errors and warnings |

`console.log` in Node.js writes to stdout and `console.error` writes to stderr. Python's `print` writes to stdout. Keeping errors separate means you can save results to a file while still seeing errors on screen.

### Redirection

| Syntax | Meaning |
|---|---|
| `cmd > file` | Send stdout to a file, **replacing** its contents |
| `cmd >> file` | **Append** stdout to the end of a file |
| `cmd 2> file` | Send stderr to a file |
| `cmd > file 2>&1` | Send both stdout and stderr to the same file |
| `cmd < file` | Use the file as stdin |
| `cmd > /dev/null` | Throw the output away (`/dev/null` is a black hole) |

```bash
ls -la > listing.txt                   # save a listing
echo "PORT=3000" >> .env               # add a line to .env
npm run build > build.log 2>&1         # save everything, errors included
psql mydb < schema.sql                 # run an SQL file against a database
```

> **Warning:** A single `>` **overwrites** the file without asking. `echo "X=1" > .env` deletes every other line in `.env`. Use `>>` to add.

### Pipes

The pipe `|` connects stdout of the command on the left to stdin of the command on the right.

```bash
ps aux | grep node                         # only the node processes
history | grep "docker run"                # find an old command
cat access.log | grep " 500 " | wc -l      # how many 500 errors?
du -sh * | sort -h                         # folder sizes, smallest to largest
cat package.json | jq '.dependencies'      # pretty JSON queries (sudo apt install jq)
curl -s https://api.github.com/users/octocat | jq '.name'
```

**A real example, built step by step:** "Which IP addresses sent the most requests to my server today?"

```bash
cat access.log                                  # 1. every line of the web server log
cat access.log | awk '{print $1}'               # 2. keep only the first column (the IP)
cat access.log | awk '{print $1}' | sort        # 3. sort them so equal IPs are together
cat access.log | awk '{print $1}' | sort | uniq -c        # 4. count each IP
cat access.log | awk '{print $1}' | sort | uniq -c | sort -nr | head -10   # 5. top 10
```

Each tool does one small job. Together, they answer a question that would need a custom program in most other environments.

```bash
npm run build 2>&1 | tee build.log         # tee: show on screen AND save to a file
```

### Running commands one after another

| Syntax | Meaning |
|---|---|
| `a ; b` | Run `a`, then run `b` regardless |
| `a && b` | Run `b` **only if** `a` succeeded |
| `a \|\| b` | Run `b` **only if** `a` failed |

```bash
npm install && npm run build && npm start   # stop at the first failure
mkdir backups || echo "Could not create folder"
```

Every command finishes with an **exit code**: `0` means success, anything else means failure. `&&` and `||` read this code, and so do CI/CD systems: a failing test command makes the whole pipeline fail.

```bash
ls /does-not-exist
echo $?          # 2 → the last command failed
```

> **Analogy:** A pipe is a factory assembly line. One worker cuts the metal and passes it straight to the next worker, who bends it, and passes it to the next, who paints it. Nobody needs to store half-finished parts in between.

> **Real-world example:** Imagine a food delivery app like foodpanda writes a line such as `ORDER_FAILED restaurant=482 reason=timeout` to its log each time an order fails. One pipeline lists the five restaurants with the most failures today: `grep ORDER_FAILED app.log | grep -o 'restaurant=[0-9]*' | sort | uniq -c | sort -rn | head -5`. Each command does one small job, and together they answer the question in a second, without writing a program.

## 3.8 Users, sudo and permissions

### Users and root

Linux is a **multi-user** system. Every file and every process belongs to a **user**. Users can belong to **groups**. One special user, **root** (user ID 0), can do anything: read any file, kill any process, delete the whole system.

```bash
whoami           # your user name
id               # your user ID and groups
sudo apt update  # run ONE command as root (asks for your password)
sudo -i          # open a root shell (use rarely; type exit to leave)
```

> **The problem it solved:** On early shared Unix machines, many people used one computer. If everyone had full power, one person's mistake or curiosity could destroy everyone's work. Unix gave each user their own files and limited rights, with one administrator account. **sudo** ("superuser do", created in 1980) lets a normal user borrow administrator power for a single command, and records who did what. This way you work safely as a normal user and become powerful only when you deliberately ask for it.

> **Key idea:** **Principle of least privilege.** Every user, process and service should have only the permissions it needs, nothing more. Your NestJS app should not run as root. Your database user for the app should not be a superuser. If something is hacked, the damage stays small.

> **From the past:** In January 2021 the security company **Qualys** disclosed a bug in sudo that it named **Baron Samedit**. A mistake in how sudo handled backslashes in command-line arguments let any local user overflow a memory buffer and become root, even users who were not allowed to use sudo at all. The bug had been in sudo for about ten years before anyone reported it. Linux distributions shipped fixed versions within days. The lesson for you: the tool that guards administrator power is itself code that can have bugs, so keep servers updated and give accounts no more access than they need.

### Reading permissions

Each file has three sets of permissions, for three kinds of people:

```text
 -  rwx  r-x  r--
 │   │    │    └── others: everyone else  → read only
 │   │    └─────── group: members of the file's group → read + execute
 │   └──────────── owner: the user who owns the file → read + write + execute
 └──────────────── type: - file, d directory
```

| Letter | On a file | On a directory |
|---|---|---|
| `r` (read) | View the contents | List the files inside |
| `w` (write) | Change the contents | Create, rename or delete files inside |
| `x` (execute) | Run it as a program | Enter it with `cd` |

### Changing permissions with chmod

Permissions are often written as three digits, one for owner, group and others. Each digit adds: **read = 4, write = 2, execute = 1**.

| Number | Letters | Meaning |
|---|---|---|
| 7 | `rwx` | 4+2+1: everything |
| 6 | `rw-` | 4+2: read and write |
| 5 | `r-x` | 4+1: read and execute |
| 4 | `r--` | read only |
| 0 | `---` | nothing |

| Mode | Typical use |
|---|---|
| `644` (`rw-r--r--`) | Normal files: you edit, others read |
| `755` (`rwxr-xr-x`) | Folders and scripts: you edit, everyone can run/enter |
| `600` (`rw-------`) | Secrets: `.env`, SSH private keys. Only you can read them |
| `700` (`rwx------`) | Private folders such as `~/.ssh` |

```bash
chmod +x deploy.sh             # make a script executable
chmod 600 .env                 # only you can read or write .env
chmod 755 scripts/
chmod -R 755 public/           # -R = apply to everything inside
chown willaye:willaye file.txt # change owner and group (usually needs sudo)
```

> **Common mistake:** "Fixing" a `Permission denied` error with `chmod 777` (everyone can do everything) or by putting `sudo` in front of everything. This hides the real problem and opens a security hole. Find out *who* owns the file (`ls -l`) and *who* is trying to use it (`whoami`), and give exactly the needed permission.

> **Common mistake:** Running `sudo npm install -g <package>`. It installs files owned by root inside your Node folder, and later normal `npm` commands fail with `EACCES` permission errors. Install Node with **nvm** (section 3.11), which keeps everything inside your home folder, so you never need `sudo` for npm.

> **Real-world example:** SSH refuses to use a private key that other users can read, with the error `WARNING: UNPROTECTED PRIVATE KEY FILE!`. The fix is `chmod 600 ~/.ssh/id_ed25519`. Here, a strict permission is a deliberate safety feature.

> **In one line:** Every file has read, write and execute permissions for its owner, its group and everyone else; give each user and program only the access it needs, and use `sudo` only for the commands that need it.

> **Looking ahead:** Many core Linux tools, including sudo and the basic commands such as `ls` and `cp`, are written in C, where memory bugs like Baron Samedit are easy to make. Projects have rewritten them in Rust, a memory-safe language: **sudo-rs** replaces sudo, and **uutils** replaces the core commands. Ubuntu has announced a move to both. Expect more distributions to follow, while the commands you type stay the same. What to learn now: learn the standard options well, and when something behaves slightly differently on a new system, check which version of the tool you are running.

## 3.9 Environment variables and PATH

### What environment variables are

An **environment variable** is a named value that a process carries with it and passes on to every process it starts. They configure programs without changing their code.

```bash
env                      # list all environment variables
echo $HOME               # /home/willaye
echo $USER               # willaye
echo $SHELL              # /bin/bash or /usr/bin/zsh

NAME="Willaye"           # a shell variable: only this shell sees it
export API_URL="http://localhost:3000"   # an environment variable: child processes see it too
PORT=4000 npm run start  # set a variable for ONE command only
unset API_URL            # remove it
```

Your programs read them like this:

```typescript
// Node.js / NestJS
const port = Number(process.env.PORT ?? 3000);
```

```python
# Python / FastAPI
import os
db_url = os.environ["DATABASE_URL"]           # error if missing
debug = os.getenv("DEBUG", "false") == "true"  # with a default
```

```dart
// Dart (server or command-line programs)
import 'dart:io';
final home = Platform.environment['HOME'];

// Flutter apps receive build-time values instead:
// flutter run --dart-define=API_URL=https://api.example.com
const apiUrl = String.fromEnvironment('API_URL', defaultValue: 'http://10.0.2.2:3000');
```

### PATH: how the shell finds programs

When you type `node`, how does the shell know where the `node` program is? It looks through the folders listed in the **`PATH`** variable, in order, and runs the first match.

```bash
echo $PATH
# /home/willaye/.nvm/versions/node/v22.11.0/bin:/usr/local/bin:/usr/bin:/bin:/home/willaye/flutter/bin
```

The folders are separated by `:`. If a program's folder is not in `PATH`, you get `command not found`, even if the program is installed.

```bash
export PATH="$HOME/flutter/bin:$PATH"     # add Flutter to the front of PATH (this shell only)
```

> **Common mistake:** You install Flutter or Android tools, it works in one terminal, and then `flutter: command not found` appears in a new terminal tomorrow. The `export PATH=...` line was typed in one shell only, and was lost when it closed. To make it permanent, add the line to your shell's startup file (below).

### Shell startup files

Every new interactive shell runs a startup file from your home folder:

| Shell | File |
|---|---|
| Bash | `~/.bashrc` (and `~/.profile` or `~/.bash_profile` for login shells) |
| Zsh | `~/.zshrc` |

```bash
echo 'export PATH="$HOME/flutter/bin:$PATH"' >> ~/.bashrc   # save it permanently
echo 'alias gs="git status"' >> ~/.bashrc                    # a personal shortcut
source ~/.bashrc                                             # reload without opening a new terminal
```

### `.env` files

A `.env` file is a plain text file of `KEY=value` lines in a project folder:

```bash
# .env  (NEVER commit this file)
DATABASE_URL="postgresql://app:secret@localhost:5432/bloodbridge"
JWT_SECRET="a-long-random-string"
PORT=3000
```

> **Difference:** **environment variables vs `.env` file.** Real environment variables live in the **process** and are given to it by the shell, Docker or the hosting platform. A `.env` file is just a **text file**; the shell does not read it automatically. A library (`dotenv`, NestJS's `@nestjs/config`, Prisma, Next.js, or `python-dotenv`) reads the file when your app starts and copies the values into the process's environment. In production you usually do not upload a `.env` file at all; you set the variables in the hosting dashboard (Vercel, Railway) instead.

> **Warning:** Add `.env` to `.gitignore` before your first commit. Bots scan GitHub constantly for leaked database passwords and API keys, and leaked cloud keys are often abused within minutes. Commit a `.env.example` file that has the variable names with no real values, so other developers know what to set.

> **Common mistake:** In Next.js, only variables starting with `NEXT_PUBLIC_` are available in browser code, and their values become **visible to anyone** who opens your site. Never put secrets in a `NEXT_PUBLIC_` variable. In Flutter, any value compiled into the app (`--dart-define`) can also be extracted from the APK. Real secrets belong only on the server.

> **Real-world example:** A hospital system could keep its database password and the API key for its lab-results service in environment variables on each server, never in Git. The test server points `DATABASE_URL` at a database of fake patients, and the production server points it at the real one. The code is identical on both; only the environment changes, so a developer's laptop can never touch real patient records by accident.

> **From the past:** In September 2014 the researcher **Stéphane Chazelas** found a bug in Bash that became known as **Shellshock**. Bash allowed functions to be passed to child shells inside environment variables, and it would also run any extra commands written after such a function. Many web servers passed parts of an HTTP request, such as the User-Agent header, into environment variables before running a script, so an attacker anywhere on the internet could run commands on the server. The flaw had been in Bash for decades, and attackers began scanning for it within hours of the announcement. The lesson for you: environment variables are input like any other, and values from users should never reach a shell without being checked.

## 3.10 Processes, jobs and services

Chapter 1 explained processes. Here is how you manage them in daily work.

### Foreground and background jobs

```bash
npm run dev            # runs in the FOREGROUND: the terminal is busy until you press Ctrl+C
npm run dev &          # runs in the BACKGROUND: you get the prompt back immediately
jobs                   # list background jobs of this shell
fg %1                  # bring job 1 back to the foreground
# While a program runs: Ctrl+Z pauses it, then:
bg                     # continue it in the background
```

A background job still stops when you close the terminal. To keep something running after you log out:

```bash
nohup node dist/main.js > app.log 2>&1 &     # ignore the hang-up signal, log to a file
```

> **Tip:** For long-running work on a remote server, use **tmux** (`sudo apt install tmux`). It keeps terminal sessions alive on the server even if your connection drops. Run `tmux`, start your command, press `Ctrl+B` then `D` to detach, and later `tmux attach` to return.

### Services with systemd

Real servers do not start apps by hand. On most Linux distributions, **systemd** starts programs at boot, restarts them if they crash, and collects their logs. Programs managed this way are called **services** (or *daemons*).

```bash
systemctl status postgresql          # is PostgreSQL running?
sudo systemctl start postgresql      # start it
sudo systemctl stop postgresql       # stop it
sudo systemctl restart nginx         # restart it (after changing configuration)
sudo systemctl enable postgresql     # start automatically at every boot
journalctl -u postgresql -f          # follow the service's logs live
journalctl -u myapp --since "1 hour ago"
```

A minimal service file for a NestJS app (`/etc/systemd/system/bloodbridge.service`):

```ini
[Unit]
Description=BloodBridge API
After=network.target postgresql.service

[Service]
User=deploy
WorkingDirectory=/home/deploy/bloodbridge-api
EnvironmentFile=/home/deploy/bloodbridge-api/.env
ExecStart=/usr/bin/node dist/main.js
Restart=always

[Install]
WantedBy=multi-user.target
```

```bash
sudo systemctl daemon-reload && sudo systemctl enable --now bloodbridge
```

> **Difference:** **process manager options.** **systemd** is built into Linux and manages any program. **PM2** is a Node.js-specific process manager (`pm2 start dist/main.js`) with clustering and a simple dashboard. **Docker** runs the app inside a container that a platform restarts for you. Platforms such as Railway, Render and Vercel handle all of this automatically, which is why you rarely see it, but it is still happening underneath.

## 3.11 Package managers

> **The problem it solved:** Installing software used to mean downloading source code, compiling it, and discovering it needed five other libraries, each needing others, in exact versions that conflicted with each other. Developers called this **"dependency hell"**. **Package managers** solve it: they download software from a trusted central **registry**, install the right version of every dependency automatically, and can update or remove everything cleanly. Debian's **apt** (1998) did this for operating systems; **npm** (2010) did it for JavaScript; **pip** for Python; **pub** for Dart.

### System packages: apt

On Ubuntu and Debian:

```bash
sudo apt update                  # refresh the list of available packages
sudo apt upgrade                 # install newer versions of everything installed
sudo apt install postgresql git curl htop   # install packages
sudo apt remove htop             # uninstall
apt search redis                 # search
apt list --installed | grep node
```

> **Difference:** **`apt update` vs `apt upgrade`.** `update` only downloads the latest **catalogue** of what is available; it installs nothing. `upgrade` actually **installs** newer versions. You almost always run `update` first, then `upgrade` or `install`.

Other systems have their own: `dnf` (Fedora, Red Hat), `pacman` (Arch), `brew` (macOS), `winget` or `choco` (Windows), and `snap` or `flatpak` (cross-distribution Linux apps).

> **From the past:** In March 2024 **Andres Freund**, a Microsoft engineer who works on PostgreSQL, noticed that SSH logins on his Debian test machine were using more CPU and taking about half a second longer than usual. He traced it to **xz**, a small compression library installed on almost every Linux system. Over about two years, a contributor using the name "Jia Tan" had earned the trust of the tired lone maintainer, become a co-maintainer, and then hidden a backdoor in new releases that targeted the SSH server. It was caught before it reached the stable versions of most major distributions. The lesson for you: the packages you install with apt are only as safe as the people maintaining them, and noticing small, odd behaviour can stop a large attack.

### Language package managers

| Ecosystem | Package manager | Registry | Project file | Lock file | Installed into |
|---|---|---|---|---|---|
| JavaScript / TypeScript | `npm` (also `pnpm`, `yarn`, `bun`) | npmjs.com | `package.json` | `package-lock.json` | `node_modules/` |
| Python | `pip` (also `uv`, `poetry`) | pypi.org | `requirements.txt` / `pyproject.toml` | `requirements.txt` with pins / `uv.lock` / `poetry.lock` | a virtual environment (`.venv/`) |
| Dart / Flutter | `dart pub` / `flutter pub` | pub.dev | `pubspec.yaml` | `pubspec.lock` | a shared cache (`~/.pub-cache`) |

```bash
# npm
npm install                       # install everything listed in package.json
npm install axios                 # add a runtime dependency
npm install -D typescript         # add a development-only dependency
npm uninstall axios
npm run build                     # run a script from package.json
npm outdated                      # what can be updated?
npm ci                            # clean, exact install from the lock file (CI servers)

# npx: run a package's command without installing it permanently
npx create-next-app@latest my-site
npx prisma migrate dev
npx @nestjs/cli new bloodbridge-api

# Python
python3 -m venv .venv             # create an isolated environment for this project
source .venv/bin/activate         # activate it (the prompt shows (.venv))
pip install fastapi "uvicorn[standard]"
pip freeze > requirements.txt     # record exact versions
pip install -r requirements.txt   # install them on another machine
deactivate

# Dart / Flutter
flutter pub add dio flutter_riverpod go_router
flutter pub get                   # install everything in pubspec.yaml
flutter pub outdated
flutter pub upgrade
```

> **Difference:** **`npm` vs `npx`.** `npm install x` **downloads and keeps** package `x` in your project. `npx x` **runs** the command that package `x` provides; if it is not installed, npx downloads it temporarily, runs it and discards it. Use `npx` for one-off generators like `create-next-app`, and for project tools already installed locally (`npx prisma`, `npx tsc`).

> **Difference:** **`npm install` vs `npm ci`.** `npm install` may update `package-lock.json` to satisfy `package.json`. `npm ci` deletes `node_modules` and installs **exactly** what the lock file says, failing if the two files disagree. Use `npm ci` on servers and in CI so every build is identical.

> **Difference:** **global vs local install.** `npm install -g x` installs `x` once for your whole user and puts its command in `PATH`. A **local** install (the default) puts it in this project's `node_modules`, with its version recorded in `package.json`, so every developer and server uses the same version. Prefer local installs plus `npx`.

> **Common mistake:** Installing Python packages globally with `sudo pip install`. It can break system tools that depend on specific versions, and newer Ubuntu versions block it with an "externally managed environment" error. Always create a **virtual environment** per project.

### Version managers

Different projects need different versions of Node.js, Python or Flutter. **Version managers** let you install several versions side by side and switch per project.

```bash
# nvm: Node Version Manager (install script from github.com/nvm-sh/nvm)
nvm install 22                 # install Node 22
nvm use 20                     # switch this shell to Node 20
nvm alias default 22           # default for new shells
node -v                        # check the active version
echo "22" > .nvmrc             # pin the version for a project; then just run: nvm use

# Python: pyenv or uv
uv python install 3.12

# Flutter: fvm (Flutter Version Management)
fvm install 3.24.0
fvm use 3.24.0
```

> **Tip:** `flutter doctor` checks your entire Flutter setup (SDK, Android toolchain, Xcode, connected devices, licences) and tells you exactly what is missing. Run it first whenever Flutter misbehaves after an installation or update.

> **Looking ahead:** Python has long needed several separate tools: pyenv for versions, venv for environments, pip for packages and more for publishing. **uv**, released by the company Astral in 2024 and written in Rust, does all of these jobs and is much faster than pip, and it has spread quickly through Python projects. JavaScript shows a similar trend, with fast all-in-one tools such as Bun appearing next to npm. Expect fewer, faster tools per language, with one command that installs the language version and the packages together. What to learn now: understand the ideas behind them (registry, lock file, virtual environment, version pinning), because those stay the same whichever tool wins.

## 3.12 Remote servers: SSH, scp and rsync

> **The problem it solved:** Before 1995, people logged in to remote machines with **Telnet** and **rlogin**, which sent everything, including passwords, as readable text over the network. In 1995, after a password-sniffing attack at his university in Finland, **Tatu Ylönen** created **SSH** (Secure Shell), which encrypts the whole session. Today SSH is how developers log in to servers, how Git pushes to GitHub, and how files are copied securely.

### Logging in

```bash
ssh deploy@203.0.113.10            # log in as user 'deploy' on that server
ssh -p 2222 deploy@203.0.113.10    # if SSH runs on a non-standard port
exit                               # or Ctrl+D to log out
```

### SSH keys: passwordless and safer

Instead of a password, SSH can use a **key pair** (the asymmetric cryptography from Chapter 2). The **private key** stays on your computer and must never be shared. The **public key** is copied to every server or service you want to access.

```bash
ssh-keygen -t ed25519 -C "willayedev@gmail.com"   # create a key pair
# → ~/.ssh/id_ed25519       (PRIVATE: never share, chmod 600)
# → ~/.ssh/id_ed25519.pub   (PUBLIC: safe to share)

ssh-copy-id deploy@203.0.113.10     # install your public key on a server
cat ~/.ssh/id_ed25519.pub           # copy this into GitHub → Settings → SSH keys
ssh -T git@github.com               # test the GitHub connection
```

On the server, accepted public keys are listed in `~/.ssh/authorized_keys`.

> **From the past:** In 2006 a **Debian** maintainer removed two lines from the OpenSSL package because a code-checking tool had warned about them. Those lines fed randomness into the key generator. For almost two years, every SSH key and TLS key made on Debian and Ubuntu came from a tiny set of possible values, small enough for an attacker to try them all. The researcher **Luciano Bello** discovered the problem in May 2008, and administrators everywhere had to throw away and regenerate their keys. The lesson for you: a key is only as strong as the randomness behind it, so generate keys with standard tools on up-to-date systems and replace them when a flaw is announced.

### Shortcuts with ~/.ssh/config

```text
# ~/.ssh/config
Host bb-prod
    HostName 203.0.113.10
    User deploy
    Port 22
    IdentityFile ~/.ssh/id_ed25519
```

Now `ssh bb-prod` is enough.

### Copying files

```bash
scp backup.sql bb-prod:/home/deploy/            # copy a file to the server
scp bb-prod:/var/log/nginx/access.log .         # copy a file from the server to here
rsync -avz --exclude node_modules ./ bb-prod:~/app/   # sync a folder, sending only changes
```

> **Difference:** **`scp` vs `rsync`.** `scp` copies files completely every time, simply and securely. `rsync` compares both sides and transfers only what changed, can resume, and can delete files that were removed locally. For deploying or backing up folders, `rsync` is much faster.

> **Warning:** On a public server, disable password logins and root login in `/etc/ssh/sshd_config` (`PasswordAuthentication no`, `PermitRootLogin no`) once your key works. Bots try thousands of passwords against every public SSH server every day.

> **In one line:** SSH gives you an encrypted terminal on another computer, and key-based login makes it both easier and safer than typing a password.

> **Looking ahead:** A private key stored as a file can be copied by malware or leaked in a backup. Since 2020 OpenSSH has supported keys kept on hardware security keys, such as a YubiKey, with types like `ed25519-sk`, where the secret never leaves the device and you touch it to log in. GitHub accepts these keys, and many companies now use short-lived SSH certificates instead of long-lived keys. Expect hardware-backed and short-lived credentials to become the normal way to reach production servers. What to learn now: master ordinary SSH keys first, then try generating an `-sk` key or reading how your cloud provider issues temporary SSH access.

## 3.13 Archives and disk space

```bash
tar -czf backup.tar.gz src/ prisma/      # create a compressed archive (c=create z=gzip f=file)
tar -xzf backup.tar.gz                   # extract it (x=extract)
tar -tzf backup.tar.gz                   # list what is inside without extracting
zip -r project.zip . -x "node_modules/*" # zip, excluding node_modules
unzip project.zip -d project/

df -h                                    # free space per disk
du -sh *                                 # size of each item in this folder
du -sh ~/.cache ~/.gradle ~/.pub-cache   # common developer space-eaters
npx npkill                               # interactively find and delete old node_modules folders
```

> **Tip:** Developer machines fill up quickly. Old `node_modules` folders, Gradle caches (`~/.gradle`), Android emulator images, Docker images (`docker system df`) and Flutter build folders (`flutter clean`) are usually the biggest culprits.

## 3.14 Writing shell scripts

A **shell script** is a text file containing commands. Anything you type more than twice is a candidate for a script.

### A first script

```bash
#!/usr/bin/env bash
# hello.sh: the first line (the "shebang") says which program runs this file

name="Willaye"
echo "Hello, $name"
echo "Today is $(date +%A)"        # $( ... ) inserts the output of a command
echo "You are in $(pwd)"
```

```bash
chmod +x hello.sh      # make it executable
./hello.sh             # run it (./ means "the file in this folder")
```

### The building blocks

```bash
#!/usr/bin/env bash
set -euo pipefail      # stop on errors, on unset variables, and on failures inside pipes

# Variables (no spaces around =)
app="bloodbridge-api"
count=3

# Arguments: $1 is the first, $2 the second, $# the count, $@ all of them
env="${1:-development}"          # use the first argument, or "development" if missing

# Conditions
if [[ "$env" == "production" ]]; then
  echo "Deploying to PRODUCTION"
elif [[ "$env" == "staging" ]]; then
  echo "Deploying to staging"
else
  echo "Local build"
fi

# File tests
if [[ ! -f .env ]]; then
  echo "Missing .env file" >&2   # >&2 writes to stderr
  exit 1                         # a non-zero exit code means failure
fi

# Loops
for file in src/*.ts; do
  echo "Checking $file"
done

for i in $(seq 1 "$count"); do
  echo "Attempt $i"
done

# Functions
log() {
  echo "[$(date +%H:%M:%S)] $*"
}
log "Build started for $app"
```

> **Key idea:** Always put `set -euo pipefail` near the top of a script. Without it, Bash continues happily after a failed command, so a failed `cd` followed by `rm -rf *` can delete files in the wrong folder. With it, the script stops at the first error.

> **Common mistake:** Writing `name = "Willaye"` with spaces. In Bash, that means "run a command called `name` with the arguments `=` and `Willaye`". Variable assignments must have **no spaces** around `=`. Also always wrap variables in double quotes, `"$file"`, so names with spaces do not break your script.

### A real script: daily PostgreSQL backup

```bash
#!/usr/bin/env bash
# backup-db.sh: dump the database, compress it, keep the last 7 days
set -euo pipefail

DB_NAME="bloodbridge"
BACKUP_DIR="$HOME/backups"
STAMP="$(date +%Y-%m-%d_%H-%M)"
FILE="$BACKUP_DIR/${DB_NAME}_${STAMP}.sql.gz"

mkdir -p "$BACKUP_DIR"

echo "Backing up $DB_NAME to $FILE"
pg_dump "$DB_NAME" | gzip > "$FILE"

# Delete backups older than 7 days
find "$BACKUP_DIR" -name "${DB_NAME}_*.sql.gz" -mtime +7 -delete

echo "Done. Current backups:"
ls -lh "$BACKUP_DIR"
```

### Running scripts on a schedule with cron

**cron** runs commands at fixed times. Edit your schedule with `crontab -e`:

```text
# ┌ minute (0-59)
# │ ┌ hour (0-23)
# │ │ ┌ day of month (1-31)
# │ │ │ ┌ month (1-12)
# │ │ │ │ ┌ day of week (0-6, Sunday = 0)
# │ │ │ │ │
  0 2 * * *  /home/deploy/backup-db.sh >> /home/deploy/backup.log 2>&1
```

This runs the backup every day at 02:00. `crontab -l` lists your scheduled jobs. The website crontab.guru explains any schedule in plain English.

> **Difference:** **shell script vs npm script.** A shell script is a standalone file run by Bash. An **npm script** is a short command stored in the `scripts` section of `package.json` and run with `npm run <name>`. npm scripts are perfect for project tasks (`dev`, `build`, `test`, `lint`) because they run with `node_modules/.bin` already in `PATH` and work the same for every developer. Longer, system-level tasks such as backups and server setup belong in shell scripts.

> **Real-world example:** A school or university LMS keeps students, courses and exam results in its database. A script like `backup-db.sh` above, scheduled by cron for 02:00 when nobody is using the system, could dump that database every night and keep a week of copies. If a bad update deletes a semester's results on Thursday, the admin restores Wednesday night's file instead of asking teachers to enter every mark again.

## 3.15 Linux, macOS and Windows

Most developer tooling is built for Unix-like systems. Linux and macOS are both Unix-like and share almost every command in this chapter. Windows is different.

| Task | Linux / macOS (bash, zsh) | Windows PowerShell | Windows CMD |
|---|---|---|---|
| List files | `ls -la` | `Get-ChildItem` (alias `ls`) | `dir` |
| Current folder | `pwd` | `Get-Location` (alias `pwd`) | `cd` |
| Copy | `cp a b` | `Copy-Item a b` (alias `cp`) | `copy a b` |
| Delete | `rm file` | `Remove-Item file` (alias `rm`) | `del file` |
| Show file | `cat file` | `Get-Content file` (alias `cat`) | `type file` |
| Find text | `grep text file` | `Select-String text file` | `findstr text file` |
| Set env variable | `export X=1` | `$env:X = "1"` | `set X=1` |
| Path separator | `/` | `\` (PowerShell also accepts `/`) | `\` |
| PATH separator | `:` | `;` | `;` |
| Line endings | LF (`\n`) | CRLF (`\r\n`) | CRLF |

> **Tip:** On Windows, install **WSL 2** (Windows Subsystem for Linux). It runs a real Ubuntu inside Windows, so every command in this book works exactly as written. Git Bash is a lighter alternative that provides Bash and the common Unix tools.

> **Common mistake:** A shell script written on Windows fails on Linux with `/bin/bash^M: bad interpreter`. The `^M` is the Windows carriage return (`\r`) at the end of each line. Convert the file to LF line endings (`dos2unix script.sh`, or click "CRLF" in the VS Code status bar and choose "LF"), and add `* text=auto eol=lf` to a `.gitattributes` file in the project.

> **Looking ahead:** Microsoft has moved steadily toward Linux for developers: WSL 2 runs a real Linux kernel, Windows Terminal is the default terminal, and in 2025 Microsoft made WSL open source. Cloud development environments such as GitHub Codespaces also give you a Linux terminal in the browser. Expect the Linux command line to become the shared working environment for developers on every operating system. What to learn now: practise the commands in this chapter until they feel natural, because they will work the same on your laptop, your server and your containers.

## 3.16 The terminal in a full-stack developer's day

Here is a preview of the commands you will use to create and run each part of the stack. Each is explained fully in its own Part.

```bash
# Frontend: Next.js (Part II)
npx create-next-app@latest bloodbridge-web
cd bloodbridge-web && npm run dev                 # http://localhost:3000

# Mobile: Flutter (Part III)
flutter create bloodbridge_app
cd bloodbridge_app && flutter devices && flutter run

# Backend: NestJS (Part IV)
npx @nestjs/cli new bloodbridge-api
cd bloodbridge-api
npx nest generate resource donors                 # controller + service + module + DTOs
npm run start:dev                                 # watch mode: restarts on every save

# Backend: FastAPI (Part IV)
python3 -m venv .venv && source .venv/bin/activate
pip install fastapi "uvicorn[standard]"
uvicorn main:app --reload --host 0.0.0.0 --port 8000

# Database: PostgreSQL and Prisma (Part V)
sudo -u postgres psql                             # open the PostgreSQL shell as the postgres user
createdb bloodbridge
npx prisma init
npx prisma migrate dev --name init
npx prisma studio                                 # a browser UI for your data

# Tools: Git and Docker (Part VI)
git status && git add . && git commit -m "Add donor search" && git push
docker compose up -d                              # start PostgreSQL, Redis and the API together
docker compose logs -f api
```

## Terminal cheat sheet

| Goal | Command |
|---|---|
| Where am I? | `pwd` |
| What is here, including hidden files? | `ls -lah` |
| Go to my project | `cd ~/Desktop/Portfolio` |
| Make nested folders | `mkdir -p src/users/dto` |
| Copy / move / rename | `cp -r a b` · `mv a b` |
| Delete safely | `ls path` first, then `rm -r path` (or `gio trash path`) |
| Follow a log | `tail -f app.log` |
| Find a file | `find . -name "*.module.ts"` |
| Find text in code | `grep -rn "PrismaService" src/` or `rg PrismaService` |
| What uses port 3000? | `lsof -i :3000` or `ss -tulpn` |
| Stop a process | `kill <PID>` (last resort `kill -9 <PID>`) |
| Save output and errors | `cmd > out.log 2>&1` |
| Is a service running? | `systemctl status postgresql` |
| Service logs | `journalctl -u postgresql -f` |
| Which program will run? | `which node` |
| Check a version | `node -v` · `python3 --version` · `flutter --version` |
| Folder sizes | `du -sh * \| sort -h` |
| Log in to a server | `ssh user@host` |
| Make a script runnable | `chmod +x script.sh` |

## Chapter summary

- The **terminal** is the window; the **shell** (Bash, Zsh) is the program that runs your commands.
- Every command is a **command** followed by **options** (`-l`, `--all`) and **arguments** (files, names). Use `--help`, `man` and `tldr` for help.
- **Tab** completes, **Ctrl+R** searches history, **Ctrl+C** stops a program.
- Navigate with `pwd`, `ls`, `cd`; manage files with `mkdir -p`, `cp -r`, `mv` and `rm`. `rm` is permanent.
- Read files with `cat`, `less`, `head`, `tail -f`; edit with `nano` or `vim`.
- `find` searches for files; `grep` (or `rg`) searches inside files.
- Every process has **stdin, stdout and stderr**. Redirect with `>`, `>>`, `2>&1`; connect commands with pipes `|`; chain with `&&` and `||`. Exit code `0` means success.
- Linux has **users**, **groups** and **root**. Use `sudo` only when needed. Permissions are read, write and execute for owner, group and others; `644`, `755` and `600` are the common modes. Never "fix" errors with `chmod 777`.
- **Environment variables** configure processes. **PATH** tells the shell where programs live. Make changes permanent in `~/.bashrc` or `~/.zshrc`. `.env` files are read by libraries, not by the shell, and must never be committed.
- Manage processes with Ctrl+C, `&`, `jobs`, `fg`, `kill`, and services with `systemctl` and `journalctl`.
- **Package managers** (`apt`, `npm`, `pip`, `pub`) install software and dependencies; **lock files** make installs reproducible; **version managers** (nvm, pyenv/uv, fvm) switch runtime versions per project.
- **SSH** gives secure remote access; use **key pairs**, keep private keys at `600`, and copy files with `scp` or `rsync`.
- **Shell scripts** automate repeated work; start them with a shebang and `set -euo pipefail`, and schedule them with **cron**.
- Linux and macOS share the same commands; on Windows, use **WSL 2**.

## Key terms

| Term | Simple meaning |
|---|---|
| Terminal | The window program for typing commands |
| Shell | The program that reads and runs your commands (Bash, Zsh) |
| Prompt | The text shown when the shell is waiting for a command |
| Option / flag | A setting that changes a command's behaviour (`-l`, `--all`) |
| Argument | What a command works on, such as a file name |
| Working directory | The folder the shell is currently in |
| Glob / wildcard | A pattern such as `*.ts` that the shell expands to file names |
| stdin / stdout / stderr | Standard input, normal output, error output |
| Redirection | Sending a stream to or from a file (`>`, `>>`, `<`) |
| Pipe | Sending one command's output into another's input (`\|`) |
| Exit code | A number a command returns: 0 = success |
| root / sudo | The all-powerful administrator / run one command as root |
| Permissions | Read, write and execute rights for owner, group and others |
| Environment variable | A named setting passed to a process and its children |
| PATH | The list of folders the shell searches for programs |
| `.bashrc` / `.zshrc` | Files that run every time a new shell starts |
| Service / daemon | A background program managed by the system, such as PostgreSQL |
| systemd | The Linux system that starts and supervises services |
| Package manager | A tool that installs software and its dependencies from a registry |
| Lock file | A file recording exact versions of every installed dependency |
| Virtual environment | An isolated Python package folder for one project |
| SSH | Encrypted remote login and command execution |
| Key pair | A private key you keep and a public key you share |
| Shebang | The `#!` first line of a script naming its interpreter |
| cron | The Linux scheduler for running commands at set times |

## Exercises

1. Open a terminal and use only commands to: go to your Desktop, create a folder `terminal-practice`, create `src/users`, `src/donors` and `src/auth` inside it with one command, and create an empty `README.md`. Then show the tree.
2. Run `ls -l` in your Portfolio project. For `package.json`, write down the owner, the permissions in letters and in numbers, and the size.
3. Use `grep` to find every line containing `site.` in `src/` of your Portfolio project, with line numbers. Then count how many such lines there are using a pipe.
4. Run `npm run build` (in any project) so that all output, including errors, is saved to `build.log` and also shown on screen.
5. Explain the difference between `echo "A=1" > test.env` and `echo "A=1" >> test.env`. Prove it by running each twice and showing the file with `cat`.
6. Print your `PATH` one folder per line. (Hint: `echo $PATH | tr ':' '\n'`.) In which folder does your `node` program live?
7. Create a `.env` file and set its permissions so only you can read and write it. Show the result with `ls -l`.
8. Start any development server, find its PID, stop it with `kill`, and confirm the port is free again.
9. Create a Python virtual environment, install `fastapi`, save the dependencies to `requirements.txt`, and look at the file.
10. Generate an ED25519 SSH key (if you do not have one) and add the public key to your GitHub account. Test it with `ssh -T git@github.com`.
11. Write a script `new-feature.sh` that takes a feature name as its first argument and creates `src/<name>/` containing `<name>.controller.ts`, `<name>.service.ts` and `<name>.module.ts`. It must exit with an error message if no name is given.
12. Write a cron line that runs `~/backup-db.sh` every Sunday at 03:30.

## Interview questions

> **Interview:** What is the difference between a terminal and a shell?

The terminal (terminal emulator) is the application that displays text and captures keyboard input. The shell is the command interpreter running inside it, such as Bash or Zsh, which parses commands, expands variables and wildcards, starts programs and returns their output. The same shell can run in different terminals, and one terminal can run different shells.

> **Interview:** What does `chmod 755` mean?

Each digit sets permissions for the owner, the group and others, where read is 4, write is 2 and execute is 1. 7 (4+2+1) gives the owner read, write and execute; 5 (4+1) gives the group and others read and execute. It is typical for directories and executable scripts that everyone may run but only the owner may modify.

> **Interview:** What is the PATH variable?

PATH is an environment variable containing a colon-separated list of directories. When you type a command without a path, the shell searches these directories in order and runs the first executable with that name. If the program's directory is not in PATH, the shell reports "command not found".

> **Interview:** Explain stdout, stderr and the meaning of `2>&1`.

Every process has a standard output stream (file descriptor 1) for normal output and a standard error stream (file descriptor 2) for errors. `2>&1` redirects stderr to wherever stdout currently points, so `cmd > file 2>&1` writes both normal output and errors to the same file.

> **Interview:** What is the difference between `kill` and `kill -9`?

`kill` sends SIGTERM by default, which asks a process to terminate; the process can catch it and shut down gracefully, for example by closing database connections and finishing current requests. `kill -9` sends SIGKILL, which cannot be caught or ignored; the kernel stops the process immediately without any clean-up. SIGKILL should be a last resort.

> **Interview:** How do SSH keys work?

SSH key authentication uses public-key cryptography. The user keeps a private key and installs the matching public key in the server's `authorized_keys` file. During login, the server sends a challenge that only the holder of the private key can sign correctly; the server verifies the signature with the public key. The private key never leaves the client, which makes key authentication stronger than passwords and resistant to brute-force attacks.

> **Interview:** What is the difference between `npm install` and `npm ci`?

`npm install` installs dependencies according to `package.json` and may update `package-lock.json`. `npm ci` removes `node_modules` and installs exactly the versions in `package-lock.json`, failing if it does not match `package.json`. `npm ci` is faster and reproducible, so it is used in CI pipelines and production builds.

> **Interview:** Why should you not run your application as root?

Because of the principle of least privilege. If an attacker exploits a vulnerability in an application running as root, they gain full control of the whole server. Running the application as a dedicated unprivileged user limits the damage to what that user can access.
