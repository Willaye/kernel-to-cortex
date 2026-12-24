# Chapter 1: Python for AI

Almost every AI tool you will use in this book speaks Python first. The OpenAI and Anthropic SDKs, NumPy, pandas, scikit-learn, PyTorch, Hugging Face, LangChain and the code that comes with most research papers are all written for Python. When a new model is released, the example code on its page is almost always a Python snippet. If you can read and write Python comfortably, you can follow any of it.

You do not need to become a Python expert before you start learning AI. You need a working setup, a notebook to experiment in, and a solid grip on the parts of the language that AI code uses all the time: lists and dictionaries, loops and comprehensions, functions with type hints, classes and dataclasses, files in JSON and CSV, and a little `async` for calling models many times at once. That is what this chapter teaches, from your first `print` to a small project that runs as both a notebook and a script.

If you already write Python every day, skim the sections on JupyterLab (1.4 and 1.5), data formats (1.15), speed (1.16) and `asyncio` (1.17), then move on to Chapter 2. If Python is new to you, read the whole chapter and type every example.

**What you will learn in this chapter**

- Why Python became the language of AI, and what it is good and bad at
- Installing Python safely, and why you never install packages into the system Python
- Virtual environments, `pip`, `uv` and `pyproject.toml`
- JupyterLab: installing it, cells, kernels, magics, shortcuts, and a one-word shortcut to start it
- Using notebooks without fooling yourself: hidden state, restart and run all, Colab and VS Code
- Python essentials: values and types, strings, control flow, lists, tuples, dicts and sets
- Comprehensions, iterators and generators for working with large data
- Functions, arguments, type hints, classes, dataclasses and enums
- Exceptions, `with` blocks, modules, packages and the `__main__` check
- Reading and writing files: `pathlib`, JSON, JSONL and CSV
- Why Python loops are slow, what vectorisation means, and the GIL
- `asyncio` for sending many LLM requests at once without breaking rate limits
- Keeping API keys out of your code with environment variables
- Code quality tools: Ruff, type checkers and pytest
- A complete project: a product review analyser that grows from notebook to script

> **Analogy:** Think of this chapter as setting up a kitchen before you cook. **Python** is the language the recipes are written in. A **virtual environment** is your own shelf of ingredients for one recipe, so the spices for biryani do not get mixed with the ones for cake. **JupyterLab** is the counter where you taste as you go, one step at a time. A **script** is the final recipe card that anyone can follow from start to finish. We will come back to this kitchen throughout the chapter.

## 1.1 Why Python is the language of AI

Python is a **general-purpose**, **interpreted**, **dynamically typed** language. Each of those words matters:

- **General-purpose** means it is not limited to one job. The same language runs web servers, automation scripts, data analysis and neural network training.
- **Interpreted** means you run the source file directly with `python app.py`. There is no separate compile step you have to run first.
- **Dynamically typed** means a variable does not have a fixed type. The name `x` can hold a number now and a string later. Optional **type hints** (section 1.11) let tools check types before you run the code.

> **The problem it solved:** In the late 1980s programmers had to choose between fast but hard languages such as C, and quick but messy shell scripts. **Guido van Rossum**, working at the CWI research institute in Amsterdam, started Python as a language in the middle: as easy to read as pseudo-code, but powerful enough for real programs. The first public release came in 1991. Scientists liked it because they could wrap their fast C and Fortran maths code inside friendly Python functions. Libraries such as NumPy (Chapter 2) grew from that idea, and by the time deep learning took off in the 2010s, Python already had the best tools for numbers, data and plotting.

### Python is the glue, not the engine

Here is the most important fact about Python and AI. Python itself is slow at maths. A plain Python loop that adds a million numbers takes far longer than the same loop in C. So how can the language of AI be slow?

The answer is that the heavy work never runs in Python. When you multiply two large matrices with NumPy or train a network with PyTorch, Python only *describes* the work. The actual calculation runs in fast, compiled C, C++ or CUDA code, often on a GPU.

```text
   Your Python code           what you write and read
         │
         ▼
   Library API                numpy, torch, transformers, openai
         │
         ▼
   Compiled core              C, C++, Fortran, Rust
         │
         ▼
   Hardware                   CPU vector units, GPU (CUDA), TPU
```

Python is the steering wheel and the engine is underneath. You get the speed of C with code that reads almost like English.

> **Key idea:** In AI code, Python organises the work and fast compiled libraries do the maths. Your job is to hand big chunks of work to those libraries instead of looping over numbers one by one in Python. Section 1.16 shows how.

### What Python is good and bad at

| Good at | Bad at |
|---|---|
| Fast experiments and readable code | Tight number loops in pure Python |
| A huge set of AI and data libraries | Mobile apps and browser frontends |
| Notebooks, charts and data exploration | Very low-latency systems (games, trading engines) |
| Gluing services, files and APIs together | Catching type mistakes without extra tools |
| Teaching: the code looks like the idea | Running many CPU threads at once (section 1.16) |

> **From the past:** In October 2021 Python reached first place in the **TIOBE index**, a monthly ranking of programming language popularity based on search engine results. Only C and Java had led the index before, since it began in 2001. Much of Python's growth came from data science and machine learning: students and researchers picked it up for NumPy, pandas and deep learning frameworks, and then used it for everything else too. The lesson for you: a language's ecosystem of libraries matters more than its raw speed.

> **In one line:** Python is the readable glue language of AI; the heavy maths runs in fast compiled libraries underneath it.

## 1.2 Installing Python

Check what you already have. Open a terminal and run:

```bash
python3 --version      # want 3.12 or newer for this book
which python3          # where it lives, for example /usr/bin/python3
```

A new Python version comes out every October. Libraries such as PyTorch usually support a new version a few months after its release, so for AI work it is wise to use a version that is one or two years old rather than the newest one.

### Ubuntu and other Linux systems

Ubuntu ships with Python 3 because the operating system itself uses it. Add the tools for virtual environments and pip:

```bash
sudo apt update
sudo apt install -y python3-pip python3-venv
```

### macOS and Windows

On macOS install Python from python.org or with Homebrew (`brew install python`). On Windows, the best choice for AI work is **WSL 2** (Windows Subsystem for Linux), which gives you a real Ubuntu inside Windows, so every command in this book works as written. You can also install Python from python.org; tick "Add python.exe to PATH" in the installer.

> **Warning:** On Linux, never run `sudo pip install` into the system Python. The operating system uses that Python for its own tools, such as `apt`. Installing or upgrading packages there can break your system. Modern Ubuntu blocks it on purpose with an `externally-managed-environment` error. That error is protecting you. Always install packages into a virtual environment (section 1.3).

### The REPL: Python's quick calculator

Type `python3` with no file name and you get the **REPL** (read, evaluate, print, loop). It runs each line as soon as you press Enter:

```text
$ python3
>>> 2 + 3
5
>>> name = "Ayesha"
>>> f"Hello, {name}"
'Hello, Ayesha'
>>> exit()
```

The REPL is good for checking one small thing. For anything longer you will use a notebook (section 1.4) or a `.py` file.

> **Try it:** Open the REPL and type `import this`. Python prints "The Zen of Python", a short list of design rules such as "Readability counts" and "Errors should never pass silently". You will see those rules at work in every section of this chapter.

## 1.3 Virtual environments, pip and uv

AI projects have many dependencies, and they change fast. One project may need an old version of PyTorch that works with your GPU driver, while another needs the newest `transformers`. If both projects share one set of installed packages, upgrading one breaks the other.

A **virtual environment** (venv) solves this. It is a folder, usually called `.venv`, that holds a link to a Python interpreter and its own `site-packages` folder where installed libraries go. Each project gets its own venv.

> **Analogy:** Back in the kitchen, a virtual environment is one shelf per recipe. The cake shelf has its sugar and flour; the biryani shelf has its rice and spices. Changing the rice on one shelf does not touch the other.

### venv and pip, the built-in way

```bash
mkdir -p ~/ai-lab && cd ~/ai-lab
python3 -m venv .venv              # create the environment in a folder named .venv
source .venv/bin/activate          # activate it (Windows: .venv\Scripts\activate)
which python                       # now ~/ai-lab/.venv/bin/python
pip install --upgrade pip
pip install numpy pandas           # installs into .venv only
pip freeze > requirements.txt      # record the exact versions you have
deactivate                         # leave the environment
```

`python3 -m venv` means "run the module called `venv` as a program". The `-m` form makes sure you use the module that belongs to that exact Python.

When the environment is active, your prompt usually starts with `(.venv)`. Every `python` and `pip` command now uses the project's own interpreter and packages.

**pip** downloads packages from **PyPI**, the Python Package Index at pypi.org, which holds hundreds of thousands of packages. `requirements.txt` is a plain list of packages, one per line, that `pip install -r requirements.txt` installs on another machine.

### uv, the modern way

**uv** is a fast Python package and project manager written in Rust by the company Astral. It does the jobs of `pip`, `venv` and Python version managers with one tool, and it is usually many times faster than pip. It keeps your dependencies in `pyproject.toml` and the exact versions in a lock file, `uv.lock`.

```bash
curl -LsSf https://astral.sh/uv/install.sh | sh   # install uv (see docs.astral.sh/uv)
uv --version

uv init ai-lab                  # new project: pyproject.toml, .python-version, main.py
cd ai-lab
uv add numpy pandas matplotlib  # add libraries; creates .venv and uv.lock
uv add --dev jupyterlab ruff pytest   # tools you need only while developing
uv run python main.py           # run a command inside the project's environment
uv sync                         # install exactly what uv.lock says (on a new machine)
uv python install 3.12          # download a specific Python version
```

`uv run` creates `.venv` if it is missing, installs anything that is not there yet, and runs your command inside the environment. You do not have to activate anything.

### pyproject.toml field by field

`pyproject.toml` is the standard configuration file for Python projects. It uses the TOML format (`key = value` lines grouped into `[sections]`).

```ini
[project]
name = "ai-lab"                    # the project's name
version = "0.1.0"                  # your project's own version
requires-python = ">=3.12"         # the oldest Python it supports
dependencies = [                   # runtime libraries, written by `uv add`
    "numpy>=2.0",
    "pandas>=2.2",
    "matplotlib>=3.9",
]

[dependency-groups]
dev = ["jupyterlab>=4", "ruff>=0.6", "pytest>=8"]   # written by `uv add --dev`

[tool.ruff]                        # settings for the Ruff linter (section 1.19)
line-length = 100
```

The version numbers above are only examples. `uv add` writes the current versions for you.

| What you want | pip and venv | uv |
|---|---|---|
| Create an environment | `python3 -m venv .venv` | done for you by `uv add` or `uv run` |
| Add a library | `pip install pandas` | `uv add pandas` |
| Record versions | `pip freeze > requirements.txt` | `uv.lock` is written automatically |
| Install on a new machine | `pip install -r requirements.txt` | `uv sync` |
| Run a command | activate, then `python app.py` | `uv run python app.py` |
| Run a one-off tool | `pipx run ruff` | `uvx ruff` |

> **Difference:** **pip + venv vs uv vs conda.** **pip + venv** come with Python, so they work everywhere, but you manage the environment and versions by hand. **uv** does the same job with one fast tool, a standard `pyproject.toml` and a lock file; it is the default in this book. **conda** (and its faster version **mamba**) manages its own packages from its own channels, including non-Python libraries such as CUDA; some research groups and older tutorials use it. Use uv for your own projects, and know enough conda to follow a paper's setup instructions.

> **Common mistake:** Installing a package in one terminal and running your code from another terminal where the venv is not active. The code fails with `ModuleNotFoundError: No module named 'pandas'` even though "it is installed". Run `which python` in the failing terminal: it is probably `/usr/bin/python3`. Activate the venv, or use `uv run`, and the error goes away.

> **Tip:** Commit `pyproject.toml`, `uv.lock` and `.python-version` to Git. Add `.venv/`, `__pycache__/`, `.ipynb_checkpoints/` and `.env` to `.gitignore`. Anyone who clones your repository then runs `uv sync` and gets the same packages you have.

> **From the past:** In June 2024 the NumPy team released **NumPy 2.0**, the first major version since 2006. It cleaned up old parts of the library and changed its binary interface, the low-level contract that compiled libraries such as pandas and scikit-learn are built against. For a few weeks, projects that upgraded NumPy without upgrading those libraries crashed on import with errors about modules "compiled using NumPy 1.x". Projects with a lock file kept working until their owners chose to upgrade. The lesson: pin your versions, and upgrade the big AI libraries together and on purpose.

> **In one line:** A virtual environment gives each project its own packages; uv creates and manages it from `pyproject.toml` and a lock file.

## 1.4 JupyterLab: your AI workbench

A **notebook** is a document made of **cells**. A code cell holds Python; when you run it, the result appears right under it: a number, a table, a chart. A Markdown cell holds notes and headings. A notebook is saved as an `.ipynb` file, which is JSON containing your code, your notes and the outputs.

Notebooks fit AI work because AI work is a conversation with data. You load a dataset, look at it, clean one column, plot it, try a model, change a setting and try again. A script makes you re-run everything from the top each time. A notebook keeps everything you have already loaded in memory and lets you run one small step at a time.

> **The problem it solved:** In 2001 **Fernando Pérez**, a physics graduate student, built **IPython**, a better interactive Python shell for scientific work. The IPython team later added a notebook that ran in the web browser. In 2014 the parts that did not depend on Python became **Project Jupyter**, named after three languages it supported early: **Ju**lia, **Pyt**hon and **R**. **JupyterLab**, the newer full workspace interface, was declared ready for everyday use in 2018. Notebooks are now the normal way to explore data, teach machine learning and share research results.

### JupyterLab vs the classic Notebook

**JupyterLab** is a full workspace in your browser. It has a file browser, several notebooks open in tabs, a terminal, text and Markdown editors, and viewers for CSV and JSON files, all in one window. You can split the screen to see a notebook and a data file side by side. The **classic Notebook** interface shows one notebook per browser tab and nothing else. Since Notebook 7 (2023), the classic interface is built on the same parts as JupyterLab, so notebooks behave the same in both.

> **Difference:** **JupyterLab vs Jupyter Notebook vs Google Colab.** **JupyterLab** runs on your computer and gives you a full workspace: files, terminals and many notebooks at once. **Jupyter Notebook** runs on your computer too but shows a simpler one-notebook page. **Google Colab** runs notebooks on Google's computers in your browser, with a free GPU for limited time, and saves them to Google Drive; you do not install anything, but your files and installed packages disappear when the session ends. Use JupyterLab for daily work, and Colab when you need a GPU you do not have.

### Installing JupyterLab

With **uv** (recommended), JupyterLab is a development tool of your project:

```bash
cd ~/ai-lab                       # the uv project from section 1.3
uv add --dev jupyterlab           # JupyterLab, plus ipykernel to run Python code
uv run jupyter lab                # start it; your browser opens automatically
```

With **venv and pip**, the same setup looks like this on Ubuntu:

```bash
sudo apt update && sudo apt install -y python3-pip python3-venv
mkdir -p ~/ai-lab && cd ~/ai-lab
python3 -m venv .venv && source .venv/bin/activate
pip install --upgrade pip
pip install jupyterlab numpy pandas matplotlib scikit-learn
jupyter lab
```

When JupyterLab starts, the terminal prints a few lines like these, and your browser opens the address:

```text
[I ServerApp] Jupyter Server is running at:
[I ServerApp] http://localhost:8888/lab?token=3f9c...e21
[I ServerApp]  or http://127.0.0.1:8888/lab?token=3f9c...e21
[I ServerApp] Use Control-C to stop this server and shut down all kernels.
```

The long `token` is a password for this session. Anyone who has the full address can run code on your computer, so do not paste it into chats or screenshots. Keep the terminal open while you work; press **Ctrl+C** twice in it to stop the server.

> **Note:** You may also see a line like `Skipped non-installed server(s): bash-language-server, pyright, ...`. That is not an error. JupyterLab checks for optional **language servers** that add features such as smarter autocomplete. None are installed, so it skips them. Your notebooks work normally. If you later want those features, install `jupyterlab-lsp` and a server such as `python-lsp-server`.

### A one-word shortcut to start it

Typing three commands every morning gets old. A shell **alias** is a short name for a longer command. Add one to your `~/.bashrc` (the file Bash reads when a terminal opens):

```bash
echo "alias jlab='cd ~/ai-lab && source .venv/bin/activate && jupyter lab'" >> ~/.bashrc
source ~/.bashrc                  # reload the file in this terminal
jlab                              # now one word starts JupyterLab in ~/ai-lab
```

If you use uv, the alias can be `alias jlab='cd ~/ai-lab && uv run jupyter lab'`.

> **Warning:** `>>` adds a line to the end of the file, but `>` would replace the whole file. Typing `>` here by mistake wipes your `~/.bashrc`. Make a copy first with `cp ~/.bashrc ~/.bashrc.bak` if you are unsure.

### Kernels: what actually runs your code

The notebook in your browser does not run Python itself. It sends each cell to a **kernel**, a separate Python process that runs the code and sends back the result. The kernel keeps every variable you have created in memory until you restart it.

```text
   Browser tab (the notebook)
        │  "run this cell"
        ▼
   Jupyter server  (started by `jupyter lab` in your terminal)
        │
        ▼
   Kernel: a Python process with its own memory
        variables: df, model, results ...
        packages:  from the environment the kernel belongs to
```

A kernel uses the packages of the environment it was started from. If you want one JupyterLab to run notebooks from several projects, register each project's environment as a named kernel:

```bash
cd ~/projects/review-analyser
uv add --dev ipykernel
uv run python -m ipykernel install --user --name review-analyser --display-name "Python (review-analyser)"
```

The new kernel appears in JupyterLab's launcher and in the kernel picker at the top right of each notebook.

### The keys you will press a thousand times

A cell is in **edit mode** when you are typing in it (green or blue border with a cursor) and in **command mode** when you have pressed **Esc**. Single-letter shortcuts work in command mode.

| Key | Mode | What it does |
|---|---|---|
| Shift+Enter | both | Run the cell and move to the next one |
| Ctrl+Enter | both | Run the cell and stay on it |
| Esc / Enter | | Switch to command mode / edit mode |
| A / B | command | Insert a new cell above / below |
| D, D | command | Delete the cell (press D twice) |
| Z | command | Undo the last cell delete |
| M / Y | command | Turn the cell into Markdown / back into code |
| Shift+Tab | edit | Show the help for the function under the cursor |
| Tab | edit | Autocomplete names |
| 0, 0 | command | Restart the kernel (press 0 twice) |

> **Real-world example:** An online store like **Daraz** could give a new data analyst a notebook called `01-explore-returns.ipynb`. The first cells load last month's returned orders from a CSV export, the next ones show a table of return reasons by category, and a chart shows that returns for one phone model doubled after a price change. Each step has a Markdown note explaining what it found. The manager reads the notebook like a report, and the analyst can re-run it next month with new data.

> **In one line:** JupyterLab is a browser workspace where a kernel runs your Python one cell at a time and keeps the results in memory.

## 1.5 Working well in notebooks

Notebooks are easy to start with and easy to misuse. This section covers the habits that separate a useful notebook from a confusing one.

### Hidden state: the notebook's biggest trap

The kernel remembers everything you have run, in the order you ran it, not the order the cells appear on the page. Look at this notebook:

```python
# Cell 1
price = 100

# Cell 2
price = price * 1.17      # add 17% sales tax

# Cell 3
print(price)
```

Run cells 1, 2 and 3 and you see `117.0`. Now run cell 2 again by accident and then cell 3: you see `136.89`. The page looks the same, but the answer changed. Delete cell 1, and the notebook still works until you restart the kernel, because `price` is still in memory. That is **hidden state**: results that depend on history you cannot see.

The number in square brackets beside each cell, such as `[7]`, is the **execution count**: the order in which cells ran. If the numbers on the page jump around, such as `[12]`, `[3]`, `[9]`, the notebook is in a state nobody else can reproduce.

> **Common mistake:** Sharing a notebook that only works on your computer because of hidden state. A variable was created in a cell you later deleted, or cells were run out of order. Before you share or commit a notebook, use **Kernel → Restart Kernel and Run All Cells**. If it runs top to bottom without errors and gives the same results, it is safe to share.

> **From the past:** In February 2016 the **LIGO** collaboration announced the first direct detection of gravitational waves, ripples in space-time from two black holes merging more than a billion light-years away. Along with the announcement, the LIGO Open Science Center published the signal data and a Jupyter notebook tutorial in Python that let anyone load the data, filter the noise and see the signal for themselves. Students around the world re-ran a Nobel-winning analysis on their laptops. That is the promise of notebooks: research that others can repeat step by step, but only when the notebook runs top to bottom.

### Rules for notebooks you can trust

1. Put all `import` lines in the first cell, so the reader sees every library the notebook needs.
2. Load data with a path relative to the project, such as `data/reviews.csv`, not `/home/ayesha/Downloads/reviews.csv`.
3. Keep cells short: one idea per cell, with a Markdown note above saying what it does.
4. Do not change a variable's meaning halfway through. Write `clean_df = raw_df.dropna()` instead of overwriting `df` again and again.
5. When a piece of code is finished and you will reuse it, move it into a `.py` file and import it (section 1.14).
6. Restart and run all before you share.

### Magic commands

Lines that start with `%` or `!` are not Python. They are instructions for the IPython kernel.

```python
%pip install requests           # install into THIS kernel's environment
!ls data                        # run a shell command
%timeit sum(range(1_000))       # time a short line many times and report the average
%whos                           # list every variable in memory, with its type
%load_ext autoreload
%autoreload 2                   # re-import your .py files automatically when they change
```

A magic with two percent signs applies to the whole cell and must be its first line:

```python
%%time
total = 0
for n in range(5_000_000):
    total += n
print(total)
```

`%autoreload 2` matters once you move code into `.py` files: without it, the notebook keeps using the old version of your module until you restart the kernel.

> **Common mistake:** Writing `!pip install pandas` in a notebook. `!` runs the shell, and the `pip` the shell finds may belong to a different Python than the kernel. The install "succeeds", but `import pandas` still fails. Use `%pip install pandas`, which always installs into the kernel's own environment, or better, `uv add pandas` in a terminal so the dependency is recorded in `pyproject.toml`.

### Notebooks in Google Colab and VS Code

**Google Colab** (colab.research.google.com) is a hosted Jupyter notebook. You sign in with a Google account and get a kernel on Google's servers, with common AI libraries pre-installed and an optional GPU under **Runtime → Change runtime type**. Free sessions stop after a period of inactivity and have usage limits, so save results to Google Drive or download them.

**VS Code** opens `.ipynb` files directly with its Jupyter extension. You pick a kernel from your project's `.venv`, and you get the editor's autocomplete, debugger and Git tools in the same window.

> **Difference:** **notebook vs script.** A notebook (`.ipynb`) is for exploring: trying ideas, looking at data and charts, and explaining results to people. A script (`.py`) is for repeatable work: it runs top to bottom the same way every time, can be tested, scheduled and reviewed in Git easily. Explore in a notebook, then move the code that works into scripts and modules.

> **Warning:** A notebook stores its outputs. If a cell prints an API key, a customer's phone number or a hospital patient's record, that output is saved inside the `.ipynb` file and goes to GitHub with it. Clear outputs (**Edit → Clear Outputs of All Cells**) before committing notebooks that touched private data, and never type a key into a cell (section 1.18).

> **Looking ahead:** Python is moving into the browser. **Pyodide** compiles the Python interpreter to WebAssembly, and **JupyterLite** uses it to run a full JupyterLab inside a web page with no server at all. Coding assistants are also moving into notebooks: Colab, VS Code and the Jupyter AI extension can already write and explain cells. Expect notebooks that run anywhere and an assistant beside every cell. What to learn now: the habits in this section, because an assistant can write a cell, but only you can make sure the notebook runs top to bottom and gives the right answer.

> **In one line:** A notebook is only as trustworthy as its last clean "restart and run all".

## 1.6 Values, types and names

From here on, the chapter teaches the language itself. Type each example into a notebook cell and run it.

### Names point to values

In Python you do not declare a variable with a keyword. You write a **name**, an equals sign and a value:

```python
city = "Lahore"          # str: text
orders = 42              # int: whole number, no size limit
rating = 4.5             # float: decimal number
is_open = True           # bool: True or False
discount = None          # NoneType: "no value yet"

print(type(orders))      # <class 'int'>
```

A name is a label stuck on a value, not a box that holds it. Two names can point to the same value:

```python
a = [1, 2, 3]
b = a                    # b points to the SAME list, not a copy
b.append(4)
print(a)                 # [1, 2, 3, 4]  a changed too
c = a.copy()             # a new list with the same items
```

This matters when you pass a list or a NumPy array into a function: the function can change the original.

> **Difference:** **`==` vs `is`.** `==` asks "do these two values look equal?" and `is` asks "are these the very same object in memory?". `[1, 2] == [1, 2]` is `True`, but `[1, 2] is [1, 2]` is `False`, because they are two separate lists. Use `is` only to compare with `None` (`if result is None:`), and `==` for everything else.

### Numbers

```python
print(7 / 2)             # 3.5  true division always gives a float
print(7 // 2)            # 3    floor division
print(7 % 2)             # 1    remainder
print(2 ** 10)           # 1024 power
print(1_000_000)         # underscores make big numbers readable
print(round(2.675, 2))   # 2.67, not 2.68: see the float note below
```

Integers can be as large as you like. A **float** is stored in binary with about 15 to 17 significant digits, so some decimals cannot be stored exactly:

```python
print(0.1 + 0.2)                     # 0.30000000000000004
print(0.1 + 0.2 == 0.3)              # False
import math
print(math.isclose(0.1 + 0.2, 0.3))  # True: compare floats with a tolerance
```

AI code is full of floats: weights, probabilities, losses. Never test them with `==`. Use `math.isclose`, or NumPy's `np.isclose` and `np.allclose` for arrays.

### Truthiness and None

In an `if`, Python treats some values as false: `False`, `None`, `0`, `0.0`, the empty string `""` and empty collections such as `[]` and `{}`. Everything else counts as true.

```python
reviews = []
if not reviews:
    print("No reviews yet")          # runs, because [] is falsy

score = 0.0
if score is None:                    # careful: 0.0 is falsy but it IS a score
    print("not scored")
```

> **Common mistake:** Writing `if not score:` to check whether a model returned a score. A real score of `0.0` is falsy, so the code treats a valid "zero risk" result as missing. When `None` means "no value", test `if score is None:` explicitly.

> **In one line:** Python names are labels on values; check `None` with `is`, and compare floats with a tolerance, never with `==`.

## 1.7 Strings and f-strings

A **string** (`str`) is text. Python 3 strings are Unicode, so Urdu, Arabic and emoji work like English:

```python
msg = "Aap ka account band ho gaya hai. Link par click karein."
urdu = "آپ کا اکاؤنٹ بند ہو گیا ہے"
print(len(urdu))                     # number of characters, not bytes
print(msg.lower())                   # all lowercase
print(msg.split(". "))               # split into a list of sentences
print("link" in msg.lower())         # True: substring check
print(msg[:20])                      # first 20 characters (slicing)
print("  OTP  ".strip())             # 'OTP': remove spaces at both ends
```

An **f-string** puts values inside text. Write `f` before the quote and put expressions in `{}`:

```python
name, score = "review-17", 0.91234
print(f"{name}: {score:.2f}")        # review-17: 0.91   two decimal places
print(f"{score:.1%}")                # 91.2%             as a percentage
print(f"{1234567:,}")                # 1,234,567         thousands separator
print(f"{score=}")                   # score=0.91234     handy for debugging
```

Three quotes make a multi-line string. You will use them constantly for **prompts** to language models:

```python
review = "Delivery was late but the phone works fine."
prompt = f"""You classify product reviews.
Reply with one word: positive, negative or mixed.

Review: {review}"""
print(prompt)
```

Text and bytes are different types. Files and network data arrive as `bytes`; you **decode** them into text with an encoding, almost always UTF-8:

```python
data = "Shukriya".encode("utf-8")    # str -> bytes: b'Shukriya'
text = data.decode("utf-8")          # bytes -> str
```

> **Tip:** Almost all text processing for AI starts with the same few string methods: `lower()`, `strip()`, `split()`, `replace()`, `startswith()` and `in`. Learn them well before you reach for regular expressions (the `re` module), which are powerful but easy to get wrong.

## 1.8 Control flow: if, for, while and match

Python uses **indentation** to mark blocks. Four spaces per level is the standard. There are no curly braces.

```python
rating = 2
if rating >= 4:
    label = "positive"
elif rating == 3:
    label = "mixed"
else:
    label = "negative"
print(label)                         # negative
```

A `for` loop goes through the items of any collection:

```python
reviews = ["Great phone", "Battery died in a week", "OK for the price"]
for review in reviews:
    print(review.upper())

for i, review in enumerate(reviews, start=1):   # a counter AND the item
    print(i, review)

names = ["Ali", "Sara"]
scores = [0.8, 0.6]
for name, score in zip(names, scores):          # walk two lists together
    print(name, score)

for step in range(0, 100, 25):                  # 0, 25, 50, 75
    print("step", step)
```

`break` leaves a loop early and `continue` skips to the next item. `while` repeats as long as a condition is true; you will use it for retry loops when calling an API:

```python
attempt = 0
while attempt < 3:
    attempt += 1
    print("trying, attempt", attempt)
```

### match: choosing by shape

`match` (Python 3.10 and newer) compares a value against **patterns**. It is useful for handling the different shapes of data that come back from an API:

```python
def describe(event: dict) -> str:
    match event:
        case {"type": "text", "content": str(text)}:
            return f"text: {text}"
        case {"type": "tool_call", "name": name}:
            return f"model wants to call {name}"
        case {"type": "error", "code": 429}:
            return "rate limited, wait and retry"
        case _:
            return "unknown event"

print(describe({"type": "tool_call", "name": "search_orders"}))
print(describe({"type": "error", "code": 429}))
```

`case _` matches anything, like `default` in other languages. A dictionary pattern matches when the keys exist, even if the dictionary has extra keys.

> **Difference:** **`match` vs `if`/`elif`.** An `if` chain tests conditions. `match` tests the **shape** of data: which keys a dict has, how long a list is, what type a value is, and it pulls the parts out into names in the same step. For three simple comparisons, `if` is clearer. For JSON events with different structures, `match` is shorter and harder to get wrong.

## 1.9 Lists, tuples, dicts and sets

These four built-in collections hold almost all the data you will touch before it goes into NumPy or pandas.

| Type | Written as | Ordered | Changeable | Duplicates | Typical AI use |
|---|---|---|---|---|---|
| `list` | `[1, 2, 3]` | yes | yes | yes | A batch of texts, a list of results |
| `tuple` | `(1, 2)` | yes | no | yes | A fixed pair such as `(height, width)` |
| `dict` | `{"a": 1}` | yes (insertion order) | yes | keys unique | One record, a JSON object, settings |
| `set` | `{1, 2}` | no | yes | no | Unique labels, fast "have I seen this?" |

### Lists

```python
labels = ["positive", "negative", "mixed"]
labels.append("spam")              # add to the end
labels.remove("spam")              # remove by value
print(labels[0], labels[-1])       # first and last
print(labels[1:])                  # slice: ['negative', 'mixed']
print(len(labels), "mixed" in labels)
print(sorted([3, 1, 2], reverse=True))   # [3, 2, 1], a new list
```

### Tuples

A tuple is a list that cannot change. Use it for small groups of values that belong together. **Unpacking** takes a tuple apart into names:

```python
shape = (28, 28)                   # an image's height and width
height, width = shape              # unpacking
first, *rest = [10, 20, 30, 40]    # first = 10, rest = [20, 30, 40]
```

### Dictionaries

A **dict** maps keys to values. A JSON object from an API becomes a dict in Python, so you will read and build them all day:

```python
review = {"id": 17, "text": "Fast delivery", "rating": 5}
print(review["text"])                    # KeyError if the key is missing
print(review.get("language", "en"))      # a default instead of an error
review["label"] = "positive"             # add or change a key
for key, value in review.items():
    print(key, "->", value)

counts: dict[str, int] = {}
for label in ["pos", "neg", "pos", "pos"]:
    counts[label] = counts.get(label, 0) + 1
print(counts)                            # {'pos': 3, 'neg': 1}
```

The `collections` module has ready-made helpers for common jobs:

```python
from collections import Counter, defaultdict
print(Counter(["pos", "neg", "pos", "pos"]).most_common(1))   # [('pos', 3)]

by_label = defaultdict(list)             # a missing key starts as an empty list
for text, label in [("Great", "pos"), ("Bad", "neg"), ("Nice", "pos")]:
    by_label[label].append(text)
print(dict(by_label))                    # {'pos': ['Great', 'Nice'], 'neg': ['Bad']}
```

### Sets

A **set** holds unique items and answers "is this in here?" very fast, no matter how big it gets:

```python
seen = set()
texts = ["Great phone", "great phone", "Bad battery", "Great phone"]
unique = []
for t in texts:
    key = t.lower().strip()
    if key not in seen:                  # fast membership test
        seen.add(key)
        unique.append(t)
print(unique)                            # ['Great phone', 'Bad battery']
print({"a", "b"} & {"b", "c"})           # intersection: {'b'}
```

Removing duplicate examples like this is a real step in preparing training data. If the same review appears in both the training set and the test set, the model looks better than it is (Chapter 3 calls this **data leakage**).

> **Difference:** **list vs tuple.** A list is for a collection of similar things whose length can change, such as all reviews in a batch. A tuple is for a fixed group of values with different meanings, such as `(height, width)` or `(text, label)`. Tuples can be dictionary keys and set items because they cannot change; lists cannot.

> **Common mistake:** Changing a list while looping over it, for example removing short reviews inside `for r in reviews:`. The loop skips items because the positions shift under it. Build a new list instead: `reviews = [r for r in reviews if len(r) > 10]`.

> **Real-world example:** A **hospital** system could export lab results as a list of dicts, one per test: `{"patient_id": "P-1042", "test": "HbA1c", "value": 7.9, "unit": "%"}`. Grouping them with `defaultdict(list)` by `patient_id` gives each patient's history; a `set` of test names shows which tests a clinic actually runs; and a `Counter` of `test` shows which tests are most common. Only after that clean-up would the data go into pandas or a model. The patient IDs must be removed or replaced before any of it is sent to an external AI service.

> **In one line:** Lists for changing sequences, tuples for fixed groups, dicts for records and lookups, sets for uniqueness.

## 1.10 Comprehensions, iterators and generators

### Comprehensions

A **comprehension** builds a new collection from an old one in one readable line. It is the most "Pythonic" pattern you will see in AI code.

```python
reviews = ["Great phone", "  bad battery ", "OK", "Terrible service"]

clean = [r.strip().lower() for r in reviews]                 # list comprehension
long_ones = [r for r in clean if len(r) > 5]                 # with a filter
lengths = {r: len(r) for r in clean}                         # dict comprehension
first_letters = {r[0] for r in clean}                        # set comprehension
print(long_ones)          # ['great phone', 'bad battery', 'terrible service']
```

Read a comprehension from the middle: "for each `r` in `clean`, if `len(r) > 5`, keep `r`". If a comprehension needs two `for` parts and an `if`, a normal loop is usually clearer.

### Iterators and generators

A `for` loop works on anything that is **iterable**: lists, strings, dicts, files, and many library objects. Under the hood, Python asks the object for an **iterator** and calls `next()` on it until it runs out.

A **generator** is a function that uses `yield` to produce values one at a time, only when asked. It does not build the whole list in memory:

```python
def batches(items, size):
    """Yield items in groups of `size`, for example 100 texts per API call."""
    batch = []
    for item in items:
        batch.append(item)
        if len(batch) == size:
            yield batch
            batch = []
    if batch:                    # the last, smaller batch
        yield batch

for b in batches(list(range(10)), 4):
    print(b)                     # [0, 1, 2, 3] then [4, 5, 6, 7] then [8, 9]
```

Generators matter in AI because data is often bigger than memory. A file of ten million reviews can be read one line at a time with a generator, while a list would try to load all of them at once. PyTorch's `DataLoader` (Chapter 4) and streaming LLM responses (Chapter 6) work the same way: you receive one piece at a time.

A **generator expression** looks like a list comprehension with round brackets:

```python
with open("reviews.txt", encoding="utf-8") as f:     # one review per line
    total_chars = sum(len(line) for line in f)       # reads one line at a time
```

However big `reviews.txt` is, this code holds only one line in memory at a time.

> **Tip:** Python 3.12 added `itertools.batched`, which does what the `batches` function above does: `for b in itertools.batched(texts, 100):` gives tuples of up to 100 items. Writing it yourself once is still worth it, because it teaches how generators pause and resume.

> **Difference:** **list vs generator.** A list holds every value in memory at once, so you can index it, loop over it many times and ask its length. A generator produces each value when asked and forgets it, so it uses almost no memory, but you can loop over it only once and it has no `len()`. Use a list when data is small or needed several times; use a generator to stream large data through a pipeline.

## 1.11 Functions, arguments and type hints

```python
def clean_text(text: str, lowercase: bool = True) -> str:
    """Remove extra spaces and, by default, lowercase the text."""
    text = " ".join(text.split())        # collapse runs of spaces and newlines
    return text.lower() if lowercase else text

print(clean_text("  Great   PHONE \n"))            # 'great phone'
print(clean_text("Great PHONE", lowercase=False))  # keyword argument
```

The text in triple quotes right under `def` is a **docstring**. Notebooks and editors show it when you press Shift+Tab on the function.

### Arguments

Python functions accept **positional** arguments (by order) and **keyword** arguments (by name). AI libraries have functions with many optional settings, always passed by keyword, such as `model.fit(X, y, epochs=10, batch_size=32)`.

```python
def call_model(prompt: str, *, temperature: float = 0.0, max_tokens: int = 200) -> str:
    # the bare * means everything after it MUST be passed by name
    return f"[{temperature=}, {max_tokens=}] {prompt}"

print(call_model("Hi", temperature=0.7))
# call_model("Hi", 0.7) would raise TypeError: the * forces names, which avoids mix-ups

def log(event: str, *args, **kwargs):
    print(event, args, kwargs)           # args is a tuple, kwargs is a dict

log("train", 1, 2, lr=0.001, epochs=5)   # train (1, 2) {'lr': 0.001, 'epochs': 5}

settings = {"temperature": 0.2, "max_tokens": 50}
print(call_model("Hello", **settings))   # ** spreads a dict into keyword arguments
```

> **Common mistake:** Using a mutable value such as `[]` or `{}` as a default argument. Python creates the default **once**, when the function is defined, so every call shares the same list:

```python
def add_label(label, labels=[]):         # WRONG: one shared list
    labels.append(label)
    return labels

print(add_label("pos"))                  # ['pos']
print(add_label("neg"))                  # ['pos', 'neg']  surprise

def add_label_fixed(label, labels=None): # RIGHT
    if labels is None:
        labels = []
    labels.append(label)
    return labels
```

### Lambdas and functions as values

Functions are values: you can store them in variables and pass them to other functions. A **lambda** is a tiny unnamed function of one expression, often used as a sort key:

```python
results = [("review-1", 0.42), ("review-2", 0.97), ("review-3", 0.10)]
results.sort(key=lambda pair: pair[1], reverse=True)   # sort by score, highest first
print(results[0])                                       # ('review-2', 0.97)
```

### Type hints

**Type hints** describe what types a function expects and returns. Python does not check them when the code runs, but editors and type checkers (section 1.19) do, and libraries such as Pydantic and FastAPI read them to validate data.

```python
from typing import Literal

Label = Literal["positive", "negative", "mixed"]      # only these three strings

def majority(labels: list[Label]) -> Label | None:    # Label or None
    if not labels:
        return None
    return max(set(labels), key=labels.count)

print(majority(["positive", "mixed", "positive"]))    # positive
```

| Hint | Meaning |
|---|---|
| `int`, `float`, `str`, `bool` | Basic types |
| `list[str]` | A list of strings |
| `dict[str, float]` | A dict with string keys and float values |
| `tuple[int, int]` | Exactly two ints |
| `str \| None` | A string or `None` |
| `Literal["a", "b"]` | Only these exact values |
| `Callable[[str], int]` | A function that takes a str and returns an int (from `collections.abc`) |

> **In one line:** A function takes positional and keyword arguments, documents itself with a docstring and type hints, and must never use a mutable default.

## 1.12 Classes, dataclasses and enums

### Classes

A **class** bundles data with the functions that work on it. You define a class, then create **objects** (instances) from it. Every AI library is built from classes: a scikit-learn model, a PyTorch layer, an OpenAI client.

```python
class KeywordClassifier:
    """A tiny rule-based sentiment classifier, used as a baseline."""

    def __init__(self, positive: set[str], negative: set[str]):
        self.positive = positive          # attributes: data stored on the object
        self.negative = negative

    def predict(self, text: str) -> str:  # a method: a function that belongs to the class
        words = set(text.lower().split())
        pos = len(words & self.positive)
        neg = len(words & self.negative)
        if pos > neg:
            return "positive"
        if neg > pos:
            return "negative"
        return "mixed"

clf = KeywordClassifier({"great", "fast", "good"}, {"bad", "late", "broken"})
print(clf.predict("Great phone but late delivery"))   # mixed
print(clf.predict("Fast and good"))                   # positive
```

`__init__` runs when you create an object. `self` is the object itself; Python passes it to every method automatically. Methods whose names start and end with two underscores, such as `__init__`, `__len__` and `__call__`, are called **dunder** ("double underscore") methods. They let your objects work with Python's built-in syntax. PyTorch uses `__call__` so that `model(x)` runs the model's forward pass (Chapter 4).

### Dataclasses

Often you want a class that just holds data: a review, a prediction, a training setting. A **dataclass** writes `__init__`, a readable `__repr__` and `__eq__` for you from the field list:

```python
from dataclasses import dataclass, field

@dataclass
class Review:
    id: int
    text: str
    rating: int
    tags: list[str] = field(default_factory=list)   # safe mutable default

@dataclass(frozen=True)                             # frozen: fields cannot change
class TrainConfig:
    learning_rate: float = 3e-4
    epochs: int = 10
    batch_size: int = 32

r = Review(1, "Fast delivery", 5)
print(r)                       # Review(id=1, text='Fast delivery', rating=5, tags=[])
cfg = TrainConfig(epochs=3)
print(cfg.learning_rate)       # 0.0003
```

### Enums

An **enum** is a fixed set of named choices. It prevents typos such as `"postive"` that a plain string would allow:

```python
from enum import Enum

class Sentiment(str, Enum):    # also a str, so it turns into JSON easily
    POSITIVE = "positive"
    NEGATIVE = "negative"
    MIXED = "mixed"

s = Sentiment("negative")      # from a string, for example a model's answer
print(s is Sentiment.NEGATIVE, s.value)   # True negative
```

> **Difference:** **class vs dataclass vs dict.** A **dict** is quick and flexible, and matches JSON exactly, but nothing stops a typo in a key. A **dataclass** names its fields and their types, so editors catch typos, and it is ideal for records inside your own code. A full **class** with methods is for things that *do* work, such as a classifier or an API client. When data comes from outside (a user, a file, a model's JSON), validate it with **Pydantic** models, which look like dataclasses but check the values (Chapter 6).

> **Real-world example:** A **school LMS** could represent each student's submission as a dataclass `Submission(student_id, course, text, submitted_at)` and the grading result as `Grade(score, feedback, needs_teacher_review)`. An AI feature that drafts feedback on essays returns a `Grade`, and `needs_teacher_review` is set to `True` whenever the model is unsure. Typed records like these make it obvious what each step receives and returns, and the teacher stays in charge of the final mark.

## 1.13 Errors, exceptions and with

When something goes wrong, Python **raises an exception**. If nothing catches it, the program stops and prints a **traceback**. Read a traceback from the bottom: the last line names the error, and the lines above show where it happened, with your own code usually near the bottom.

```text
Traceback (most recent call last):
  File "analyse.py", line 12, in <module>
    score = float(row["rating"])
ValueError: could not convert string to float: 'five'
```

Catch only the errors you know how to handle:

```python
def parse_rating(raw: str) -> int | None:
    try:
        value = int(raw)
    except ValueError:                 # only this error, not every error
        return None
    if not 1 <= value <= 5:
        raise ValueError(f"rating out of range: {value}")
    return value

print(parse_rating("4"), parse_rating("five"))   # 4 None
```

| Exception | Usual cause in AI code |
|---|---|
| `KeyError` | A dict or JSON key is missing |
| `IndexError` | A list index past the end |
| `TypeError` | Wrong type, such as adding a str to an int |
| `ValueError` | Right type, bad value, such as `int("five")` |
| `FileNotFoundError` | Wrong path, often a relative path run from another folder |
| `ModuleNotFoundError` | Package not installed in the active environment |
| `json.JSONDecodeError` | A model returned text that is not valid JSON |

You can define your own exceptions for your own error cases:

```python
class ModelOutputError(Exception):
    """The model's answer could not be understood."""
```

### Retrying a call that may fail

Network calls to an AI API fail sometimes: a timeout, a server error, a rate limit. A small retry loop with growing waits handles that:

```python
import random
import time

def flaky_call() -> str:
    if random.random() < 0.5:
        raise TimeoutError("the server took too long")
    return "ok"

def with_retries(func, attempts: int = 4):
    for attempt in range(attempts):
        try:
            return func()
        except TimeoutError as err:
            if attempt == attempts - 1:
                raise                              # out of attempts: give up loudly
            wait = 2 ** attempt * 0.1              # 0.1 s, 0.2 s, 0.4 s ...
            print(f"{err}; retrying in {wait:.1f} s")
            time.sleep(wait)

print(with_retries(flaky_call))
```

Waiting longer after each failure is called **exponential backoff**. The official SDKs for most AI APIs already retry this way; Chapter 6 shows how to configure them.

> **Common mistake:** Writing `except Exception: pass`, or worse `except: pass`. It hides every error, including bugs in your own code, so the program carries on with missing or wrong data and fails somewhere far away. Catch the specific exceptions you expect, and let the rest crash with a clear traceback.

### with: clean-up that always happens

A `with` block uses a **context manager**, an object that sets something up and is guaranteed to clean it up, even if an exception happens inside:

```python
with open("notes.txt", "w", encoding="utf-8") as f:
    f.write("first line\n")
# here the file is closed, even if write() had failed
```

You will see `with` for files, database connections, locks, and in PyTorch: `with torch.no_grad():` turns off gradient tracking while you evaluate a model.

> **In one line:** Catch only the exceptions you can handle, retry network calls with backoff, and use `with` so clean-up always happens.

## 1.14 Modules, packages and scripts

A **module** is any `.py` file. A **package** is a folder of modules. `import` loads them:

```python
import json                              # a standard library module
from pathlib import Path                 # one name from a module
import numpy as np                       # a third-party package with a short alias
from collections import Counter as C     # renamed (rarely a good idea)
```

The aliases `np` for NumPy, `pd` for pandas, `plt` for `matplotlib.pyplot` and `torch.nn as nn` are universal. Use them so other people can read your code instantly.

### A small project layout

```text
review-analyser/
├── pyproject.toml          project settings and dependencies
├── uv.lock                 exact versions, written by uv
├── .env                    secrets, NOT committed (section 1.18)
├── data/
│   └── reviews.csv         input data
├── notebooks/
│   └── 01-explore.ipynb    exploration
├── src/
│   └── reviews/
│       ├── __init__.py     marks the folder as a package
│       ├── clean.py        text cleaning functions
│       └── analyse.py      the main script
└── tests/
    └── test_clean.py       pytest tests
```

Inside `src/reviews/analyse.py` you import a sibling module by its package path: `from reviews.clean import clean_text`.

### The `__main__` check

Every module has a name in the variable `__name__`. When you run a file directly, its name is `"__main__"`; when it is imported, its name is the module's path. This check lets a file be both a script and an importable module:

```python
# clean.py
def clean_text(text: str) -> str:
    return " ".join(text.split()).lower()

if __name__ == "__main__":               # only when run as `python clean.py`
    print(clean_text("  Quick   TEST "))
```

When a notebook does `from reviews.clean import clean_text`, the test print does not run.

### Command-line arguments

A script that takes its input file as an argument can be reused without editing. The standard `argparse` module reads arguments and writes the `--help` text for you:

```python
import argparse

parser = argparse.ArgumentParser(description="Summarise product reviews.")
parser.add_argument("csv_path", help="input CSV file")
parser.add_argument("--limit", type=int, default=100, help="max rows to read")
args = parser.parse_args()
print(args.csv_path, args.limit)
```

Run it with `uv run python analyse.py data/reviews.csv --limit 50`, or `--help` to see the usage text.

> **Difference:** **module vs package vs library.** A **module** is one `.py` file. A **package** is a folder of modules that you import as one name, such as `reviews`. A **library** is a package that someone publishes for others, usually on PyPI, such as `pandas`; it is what `uv add` installs. Your own project starts as modules, becomes a package as it grows, and could one day be published as a library.

## 1.15 Files and data formats: pathlib, JSON, JSONL and CSV

AI work is mostly moving data between files, libraries and APIs. Four tools cover nearly all of it.

### pathlib: paths that work everywhere

`pathlib.Path` represents a file path as an object. It joins paths with `/`, works the same on Linux, macOS and Windows, and has methods for common jobs:

```python
from pathlib import Path

root = Path(__file__).resolve().parent if "__file__" in globals() else Path.cwd()
data_dir = root / "data"                 # join with /
data_dir.mkdir(parents=True, exist_ok=True)

path = data_dir / "notes.txt"
path.write_text("hello\n", encoding="utf-8")
print(path.read_text(encoding="utf-8"))
print(path.name, path.suffix, path.exists())   # notes.txt .txt True

for csv_file in sorted(data_dir.glob("*.csv")):   # every CSV in the folder
    print(csv_file)
```

The first line finds the folder of the current script, or the notebook's working folder when there is no `__file__`. Building paths from it means the code works no matter which folder you run it from.

### JSON

**JSON** is the format of web APIs and of most model inputs and outputs. The `json` module turns JSON text into Python dicts and lists, and back:

```python
import json
from pathlib import Path

text = '{"label": "negative", "confidence": 0.82, "reasons": ["late", "broken"]}'
result = json.loads(text)                # str -> dict
print(result["reasons"][0])              # late

out = json.dumps(result, ensure_ascii=False, indent=2)   # dict -> str
Path("result.json").write_text(out, encoding="utf-8")
loaded = json.loads(Path("result.json").read_text(encoding="utf-8"))
```

`ensure_ascii=False` keeps Urdu and other non-English text readable in the file instead of turning it into `\u0627` codes.

JSON has only a few types, and Python maps them like this:

| JSON | Python |
|---|---|
| object `{}` | `dict` |
| array `[]` | `list` |
| string | `str` |
| number | `int` or `float` |
| `true` / `false` | `True` / `False` |
| `null` | `None` |

A `datetime`, a `set` or a dataclass cannot go into `json.dumps` directly. Convert it first, for example with `dataclasses.asdict(review)` or `when.isoformat()`.

### JSONL: one JSON object per line

**JSONL** (JSON Lines) stores one complete JSON object on each line. It is the standard format for training data, fine-tuning files, evaluation sets and batch API jobs, because you can read and append to it one line at a time:

```python
import json
from pathlib import Path

examples = [
    {"text": "Phone arrived broken", "label": "negative"},
    {"text": "Fast delivery, great price", "label": "positive"},
]

with Path("train.jsonl").open("w", encoding="utf-8") as f:
    for ex in examples:
        f.write(json.dumps(ex, ensure_ascii=False) + "\n")

def read_jsonl(path: Path):
    with path.open(encoding="utf-8") as f:
        for line_no, line in enumerate(f, start=1):
            if line.strip():                       # skip blank lines
                try:
                    yield json.loads(line)
                except json.JSONDecodeError as err:
                    raise ValueError(f"{path}:{line_no}: bad JSON") from err

for ex in read_jsonl(Path("train.jsonl")):
    print(ex["label"], "|", ex["text"])
```

`read_jsonl` is a generator (section 1.10), so it can read a file of millions of examples with very little memory. The error message names the file and line, which saves time when one line in a large file is broken.

> **Difference:** **JSON vs JSONL.** A **JSON** file holds one value, usually one big object or array, and must be read completely before you can use any of it. A **JSONL** file holds many independent JSON objects, one per line, so you can stream it, append to it, count lines with `wc -l` and skip one bad line. Use JSON for configuration and single API responses; use JSONL for datasets and logs.

### CSV

**CSV** (comma-separated values) is the format of spreadsheets and database exports. For quick work, the standard `csv` module reads each row as a dict:

```python
import csv
from pathlib import Path

Path("reviews.csv").write_text(
    "id,text,rating\n"
    '1,"Great phone, fast delivery",5\n'
    "2,Battery died in a week,1\n",
    encoding="utf-8",
)

with open("reviews.csv", newline="", encoding="utf-8") as f:
    for row in csv.DictReader(f):
        print(row["id"], int(row["rating"]), row["text"])
```

Notice that every value from `csv` is a **string**: you convert `rating` with `int()` yourself. The quotes in the first row let a comma appear inside a field. For anything bigger than a quick script you will use **pandas** (Chapter 3 and Chapter 10), which reads a CSV into a table with typed columns in one line: `pd.read_csv("reviews.csv")`.

> **Common mistake:** Opening a file without `encoding="utf-8"`. On some systems, especially Windows, Python then uses a different default encoding, and Urdu text or even a curly apostrophe turns into errors or garbled characters such as `Ã©`. Always pass `encoding="utf-8"` when you open text files. When a CSV comes from Excel and starts with strange characters `ï»¿`, use `encoding="utf-8-sig"`.

> **From the past:** In February 2024 security researchers at **JFrog** reported finding about 100 machine learning models on the Hugging Face Hub that ran hidden code when someone loaded them. Many used Python's `pickle` format, which can store instructions to call any function while loading. One opened a connection back to the attacker's server, which gave the attacker control of the machine. The safe habit since then: load model weights in formats that hold only numbers, such as **safetensors**, and never unpickle a file from a source you do not trust. Plain data formats such as JSON, JSONL and CSV cannot run code when you read them.

> **Looking ahead:** Tables in Python are moving onto a shared memory format, **Apache Arrow**. pandas 3.0 (January 2026) made a dedicated string type and copy-on-write behaviour the defaults, and its string columns use Arrow when the `pyarrow` package is installed. Polars and DuckDB (Chapter 10) are built on Arrow too, so data can pass between them with little or no copying, and **Parquet**, a compressed column-based file format, is replacing CSV for large datasets. Expect more AI datasets to be shared as Parquet and read straight into whichever tool you like. What to learn now: CSV and JSONL for small and streamed data, and how to read and write Parquet with pandas.

> **Real-world example:** A **payments app** like **JazzCash** or **Easypaisa** could keep a daily JSONL log of transactions flagged as suspicious, one object per line with the amount, time, account age and the reason it was flagged. Analysts read it with a generator, count reasons with a `Counter`, and pick a few thousand lines as labelled examples for a fraud model. Because each line stands alone, a crash halfway through writing loses only one line, not the whole file.

## 1.16 Why Python loops are slow, and what to do about it

Run this in a notebook:

```python
import numpy as np

numbers = list(range(1_000_000))
array = np.arange(1_000_000)

%timeit sum(n * n for n in numbers)      # pure Python: each step goes through the interpreter
%timeit int((array * array).sum())       # NumPy: one call, the loop runs in C
```

On a typical laptop the NumPy line is tens of times faster. The exact numbers depend on your computer; the gap is what matters.

Pure Python is slow at number loops because each `n * n` is a separate small job for the interpreter: look up the type of `n`, find its multiply function, create a new integer object for the result, and so on. NumPy stores the numbers side by side in one block of memory, all of the same type, and runs one compiled loop over them, often using the CPU's vector instructions that process several numbers at once.

Writing code as operations on whole arrays instead of loops over single numbers is called **vectorisation**. It is the single most important speed habit in AI code:

```python
import numpy as np

prices = np.array([1200.0, 850.0, 4300.0, 99.0])
discounted = prices * 0.9                 # every element at once, no loop
expensive = prices[prices > 1000]         # filter with a boolean mask
print(discounted, expensive)
```

> **From the past:** On 10 April 2019 the **Event Horizon Telescope** collaboration published the first image of a black hole, at the centre of the galaxy M87. Eight radio telescopes on four continents had recorded several petabytes of data, which was flown on hard drives to two processing centres. The image itself was made with open-source Python software: the team's papers credit NumPy, SciPy, pandas, Matplotlib, Astropy and Jupyter, together with the team's own imaging code. Python described the steps; vectorised libraries did the numerical work at scale. That is the same division of labour your AI code will use.

Chapter 2 teaches NumPy properly. For now, remember the rule: if you are writing a Python `for` loop over numbers, there is probably a NumPy, pandas or PyTorch function that does it faster.

> **Analogy:** Back in the kitchen: peeling a sack of potatoes one by one, walking to the bin after each potato, is a Python loop. Tipping the whole sack into a peeling machine is a vectorised NumPy call. The work is the same; the trips are not.

### The GIL, threads and processes

The standard Python interpreter, **CPython**, has a **Global Interpreter Lock** (GIL): only one thread at a time can run Python bytecode. That means extra **threads** do not make pure Python maths faster on several CPU cores. Threads still help when the program spends its time **waiting**, for a file, a database or a network reply, because a waiting thread releases the GIL.

| Your code spends its time... | Use | Why |
|---|---|---|
| Doing maths on arrays | NumPy, pandas, PyTorch | The work runs in C and often releases the GIL |
| Waiting for many network calls (LLM APIs) | `asyncio` (section 1.17) or threads | Waiting does not need the CPU |
| Running pure Python CPU work, such as parsing millions of texts | `multiprocessing` or `concurrent.futures.ProcessPoolExecutor` | Each process has its own interpreter and its own GIL |
| Training a big model | A GPU | Thousands of cores built for matrix maths |

> **Difference:** **threads vs processes vs asyncio.** **Threads** share one process's memory and switch between tasks; in CPython they help with waiting but not with pure Python CPU work. **Processes** are separate programs with separate memory and separate GILs, so they use several CPU cores, but sending data between them costs time. **asyncio** runs many waiting tasks in a single thread by switching whenever one of them awaits; it is the lightest way to make hundreds of API calls at once.

> **Looking ahead:** Python is slowly losing the GIL. Python 3.13 (October 2024) shipped an experimental **free-threaded** build without it, and Python 3.14 (October 2025) made that build officially supported, though still optional. Python 3.13 also added an experimental **JIT compiler** that turns hot code into machine code while it runs. Expect libraries such as NumPy and PyTorch to support the free-threaded build more widely over the next few years, and threads to become useful for CPU work. What to learn now: the difference between CPU-bound and waiting-bound work, because that decides which tool to use, with or without a GIL.

> **In one line:** Do not loop over numbers in Python: hand whole arrays to NumPy, use asyncio for waiting, and processes or a GPU for heavy computing.

## 1.17 asyncio: many LLM calls at once

Suppose you want a language model to label 500 product reviews. Each API call takes about one second, almost all of it spent waiting for the server. Done one after another, that is more than eight minutes of waiting. Done 20 at a time, it is about half a minute.

`asyncio` is Python's built-in way to run many waiting tasks at once in a single thread. Three words are enough to start:

- `async def` defines a **coroutine function**. Calling it does not run it yet; it creates a coroutine, a paused piece of work.
- `await` runs a coroutine and, while it waits, lets other coroutines run.
- `asyncio.run(main())` starts the **event loop**, the scheduler that switches between waiting coroutines.

Here is the pattern with a fake model call, so you can run it without an API key:

```python
import asyncio
import random
import time

async def classify(review: str) -> str:
    await asyncio.sleep(1.0)                       # pretend the API takes 1 second
    return random.choice(["positive", "negative", "mixed"])

async def classify_all(reviews: list[str], max_parallel: int = 20) -> list[str]:
    limit = asyncio.Semaphore(max_parallel)        # at most 20 calls in flight

    async def one(review: str) -> str:
        async with limit:                          # wait for a free slot
            return await classify(review)

    return await asyncio.gather(*(one(r) for r in reviews))   # results keep input order

reviews = [f"review number {i}" for i in range(100)]
start = time.perf_counter()
labels = asyncio.run(classify_all(reviews))
print(len(labels), f"{time.perf_counter() - start:.1f} s")   # 100 labels in about 5 s, not 100 s
```

`asyncio.gather` starts all the coroutines and returns their results in the same order as the inputs. The **semaphore** is a counter that lets only `max_parallel` tasks into the `async with` block at once. Without it, 10,000 reviews would mean 10,000 simultaneous requests, and the API would answer most of them with **429 Too Many Requests**.

> **Note:** In a Jupyter notebook an event loop is already running, so `asyncio.run(...)` raises `RuntimeError: asyncio.run() cannot be called from a running event loop`. In a notebook cell, write `labels = await classify_all(reviews)` directly instead. In a `.py` script, use `asyncio.run(...)`.

With a real API, the only change is the body of `classify`. The OpenAI Python SDK has an async client:

```python
import os
from openai import AsyncOpenAI

client = AsyncOpenAI()                            # reads OPENAI_API_KEY from the environment
MODEL = os.environ["OPENAI_MODEL"]                # copy a current model name from the provider's docs

async def classify(review: str) -> str:
    response = await client.responses.create(
        model=MODEL,
        input=f"Label this review as positive, negative or mixed. One word only.\n\n{review}",
    )
    return response.output_text.strip().lower()
```

Chapter 6 covers the API itself: models, parameters, structured JSON output, streaming and costs.

> **Common mistake:** Calling a blocking function such as `time.sleep(1)` or the normal, non-async `requests.get(...)` inside an `async def`. It blocks the whole event loop, so every other task stops too, and your "parallel" code runs one call at a time. Inside coroutines, use `await asyncio.sleep(...)`, async clients such as `AsyncOpenAI` and `httpx.AsyncClient`, or move unavoidable blocking work to a thread with `await asyncio.to_thread(func, arg)`.

> **Real-world example:** A food delivery app like **foodpanda** could ask a model each night to tag the day's restaurant reviews with topics such as "late", "cold food" or "rude rider". With 30,000 reviews, a plain loop would take most of the night. An `asyncio` script with a semaphore of 30 finishes in minutes and stays under the provider's rate limit, and the tags are ready for the morning dashboard. Using the provider's **batch API**, which accepts a JSONL file and returns results within a day at a lower price, would be an even cheaper option when speed does not matter.

> **In one line:** `asyncio` with a semaphore runs many API calls at once in one thread, as long as nothing inside blocks the event loop.

## 1.18 Secrets, environment variables and API keys

An **API key** is a password that lets a program spend money on your account. Anyone who gets it can run up your bill or read your data. Keys must never be written in your code, your notebooks or your Git history.

The standard way to give a program a secret is an **environment variable**, a named value that the operating system passes to a process when it starts:

```bash
export OPENAI_API_KEY="sk-..."          # this terminal only, until it is closed
echo $OPENAI_API_KEY                    # check it is set (do not do this on a shared screen)
```

```python
import os

key = os.environ.get("OPENAI_API_KEY")
if key is None:
    raise RuntimeError("Set OPENAI_API_KEY before running this script")
```

For a project, keep the values in a `.env` file in the project folder, list `.env` in `.gitignore`, and load it with the `python-dotenv` package:

```ini
# .env  (never commit this file)
OPENAI_API_KEY=sk-...
OPENAI_MODEL=your-model-name
```

```python
from dotenv import load_dotenv     # uv add python-dotenv
import os

load_dotenv()                      # reads .env into os.environ, if the file exists
model = os.environ["OPENAI_MODEL"]
```

Commit a `.env.example` file with the same names and empty values, so other developers know which variables to set.

> **Warning:** If a key ever reaches GitHub, even for a minute, assume it is stolen. Automated bots scan public repositories for keys all the time. Deleting the commit is not enough, because the key stays in the history and in forks. **Revoke** the key in the provider's dashboard at once and create a new one. Then set a monthly spending limit on your account so a leaked key cannot cost you more than that.

> **Looking ahead:** Long-lived API keys copied into `.env` files are slowly being replaced by **short-lived credentials**. Cloud platforms and CI systems such as GitHub Actions can already prove a program's identity with signed tokens that expire within an hour, and AI providers now offer per-project keys with their own limits. Expect more AI services to accept these temporary tokens, so a leaked value stops working on its own. What to learn now: environment variables and `.env` files, which every tool still uses, and the habit of giving each key the smallest permissions and budget it needs.

> **Tip:** In Google Colab, use the **Secrets** panel (the key icon in the left sidebar) and read a value with `from google.colab import userdata; userdata.get("OPENAI_API_KEY")`. The value is stored in your Google account, not in the notebook, so sharing the notebook does not share the key.

## 1.19 Code quality: Ruff, type checkers and pytest

Three tools catch most problems before they reach anyone else.

**Ruff** is a fast linter and formatter from Astral, the makers of uv. A **linter** finds likely bugs and bad style, such as unused imports or a variable used before it is assigned; a **formatter** rewrites code into one consistent layout.

```bash
uv add --dev ruff
uv run ruff check .          # list problems
uv run ruff check --fix .    # fix the safe ones automatically
uv run ruff format .         # format every file the same way
```

A **type checker** reads your type hints and reports mismatches without running the code. The common ones are **mypy**, **pyright** (which powers VS Code's Python support) and newer, faster ones written in Rust:

```python
def average(scores: list[float]) -> float:
    return sum(scores) / len(scores)

average(["0.9", "0.7"])      # a type checker reports: list[str] is not list[float]
```

**pytest** runs tests: small functions that call your code and `assert` what the result should be.

```python
# tests/test_clean.py
from reviews.clean import clean_text

def test_collapses_spaces_and_lowercases():
    assert clean_text("  Great   PHONE ") == "great phone"

def test_empty_text_stays_empty():
    assert clean_text("   ") == ""
```

```bash
uv add --dev pytest
uv run pytest -q             # finds files named test_*.py and runs every test_ function
```

AI code needs tests too. The model's answers change, but the code around the model, such as cleaning text, parsing JSON, building prompts and retry logic, should behave exactly the same every time. Test that code with fixed inputs, and test the model's quality separately with evaluation sets (Chapter 9).

> **Looking ahead:** Python tooling is being rewritten in Rust for speed: uv for packages, Ruff for linting and formatting, and newer type checkers such as Astral's **ty** and Meta's **Pyrefly**. Expect one or two fast tools to replace the long list of separate ones that Python projects used to need, and expect them to run on every save in your editor. What to learn now: what a linter, a formatter, a type checker and a test runner each do, because the tool names change faster than the jobs.

## 1.20 Putting it all together: a review analyser from notebook to script

This section builds a small but complete project. It reads product reviews from a CSV file, cleans them, labels each one with a simple baseline classifier, counts the results, saves a JSONL file of labelled reviews and prints a summary. It uses almost every idea from this chapter, and it is structured so that a real LLM can replace the baseline later without touching the rest of the code.

### Step 1: create the project

```bash
uv init --package review-analyser      # a project with a src/ layout
cd review-analyser
uv add --dev jupyterlab ruff pytest
mkdir -p data notebooks tests
```

`--package` creates the `src/review_analyser/` folder with an `__init__.py`, so the code can be imported as a package by notebooks and tests.

### Step 2: some data

Save this as `data/reviews.csv`:

```text
id,text,rating
1,"Great phone, fast delivery",5
2,Battery died in a week,1
3,"Good camera but the box was broken",3
4,Late delivery and rude rider,1
5,Fast and good packing,5
6,"Average, does the job",3
7,great phone fast delivery,5
```

Row 7 is row 1 again with different capitals and punctuation: a duplicate the code must remove.

### Step 3: the module

Save this as `src/review_analyser/core.py`:

```python
"""Load, clean, label and summarise product reviews."""

from __future__ import annotations

import csv
import json
import re
from collections import Counter
from collections.abc import Iterable, Iterator
from dataclasses import asdict, dataclass
from enum import Enum
from pathlib import Path


class Sentiment(str, Enum):
    POSITIVE = "positive"
    NEGATIVE = "negative"
    MIXED = "mixed"


@dataclass
class Review:
    id: int
    text: str
    rating: int


@dataclass
class Labelled:
    id: int
    text: str
    rating: int
    label: Sentiment


def clean_text(text: str) -> str:
    """Lowercase, drop punctuation and collapse spaces."""
    text = re.sub(r"[^\w\s]", " ", text.lower())
    return " ".join(text.split())


def load_reviews(path: Path) -> Iterator[Review]:
    """Yield valid reviews from a CSV file, skipping bad rows."""
    with path.open(newline="", encoding="utf-8") as f:
        for row in csv.DictReader(f):
            try:
                yield Review(int(row["id"]), row["text"], int(row["rating"]))
            except (KeyError, ValueError):
                continue  # a bad row should not stop the run


def deduplicate(reviews: Iterable[Review]) -> list[Review]:
    seen: set[str] = set()
    unique = []
    for r in reviews:
        key = clean_text(r.text)
        if key not in seen:
            seen.add(key)
            unique.append(r)
    return unique


class KeywordClassifier:
    """A rule-based baseline. Any object with a predict(text) method can replace it."""

    POSITIVE = frozenset({"great", "good", "fast", "excellent", "love"})
    NEGATIVE = frozenset({"bad", "broken", "late", "rude", "died", "terrible"})

    def predict(self, text: str) -> Sentiment:
        words = set(clean_text(text).split())
        pos, neg = len(words & self.POSITIVE), len(words & self.NEGATIVE)
        if pos > neg:
            return Sentiment.POSITIVE
        if neg > pos:
            return Sentiment.NEGATIVE
        return Sentiment.MIXED


def label_all(reviews: Iterable[Review], model: KeywordClassifier) -> list[Labelled]:
    return [Labelled(r.id, r.text, r.rating, model.predict(r.text)) for r in reviews]


def save_jsonl(items: Iterable[Labelled], path: Path) -> None:
    with path.open("w", encoding="utf-8") as f:
        for item in items:
            record = asdict(item) | {"label": item.label.value}  # enum -> plain string
            f.write(json.dumps(record, ensure_ascii=False) + "\n")


def summarise(items: list[Labelled]) -> dict[str, int]:
    return dict(Counter(item.label.value for item in items))
```

A few details worth noticing:

- `load_reviews` is a generator, so it would work on a file of a million rows.
- `deduplicate` compares the cleaned text, so "Great phone, fast delivery" and "great phone fast delivery" count as the same review.
- `asdict(item) | {...}` merges two dicts; the right-hand side wins, so the enum is replaced by its string value, which JSON can store.
- The classifier is a separate class with one `predict` method. Replacing it with an LLM later means writing one new class with the same method.

### Step 4: the script

Save this as `src/review_analyser/__main__.py`, so the package can run with `python -m review_analyser`:

```python
import argparse
from pathlib import Path

from review_analyser.core import (
    KeywordClassifier,
    deduplicate,
    label_all,
    load_reviews,
    save_jsonl,
    summarise,
)


def main() -> None:
    parser = argparse.ArgumentParser(description="Label product reviews.")
    parser.add_argument("csv_path", type=Path)
    parser.add_argument("--out", type=Path, default=Path("data/labelled.jsonl"))
    args = parser.parse_args()

    reviews = deduplicate(load_reviews(args.csv_path))
    labelled = label_all(reviews, KeywordClassifier())
    save_jsonl(labelled, args.out)

    print(f"{len(labelled)} unique reviews -> {args.out}")
    for label, count in sorted(summarise(labelled).items()):
        print(f"  {label:<9}{count}")


if __name__ == "__main__":
    main()
```

Run it:

```bash
uv run python -m review_analyser data/reviews.csv
```

```text
6 unique reviews -> data/labelled.jsonl
  mixed    2
  negative 2
  positive 2
```

Review 3 ("Good camera but the box was broken") has one positive and one negative word, so the baseline calls it mixed. Review 6 has no keywords at all and is also mixed. A baseline like this is deliberately simple. Chapter 3 trains a real classifier and measures how much better it is; Chapter 6 asks an LLM.

### Step 5: the same code in a notebook

Start JupyterLab with `uv run jupyter lab`, create `notebooks/01-explore.ipynb` and use the package:

```python
%load_ext autoreload
%autoreload 2

from pathlib import Path

from review_analyser.core import KeywordClassifier, deduplicate, label_all, load_reviews

reviews = deduplicate(load_reviews(Path("../data/reviews.csv")))
labelled = label_all(reviews, KeywordClassifier())
[(item.id, item.label.value) for item in labelled]
```

The last line of a cell is displayed automatically, so you see a list of `(id, label)` pairs. Because of `%autoreload 2`, if you add a word to the `NEGATIVE` set in `core.py` and save, the next run of the cell uses the new list without restarting the kernel.

### Step 6: tests

Save this as `tests/test_core.py`:

```python
from review_analyser.core import (
    KeywordClassifier,
    Review,
    Sentiment,
    clean_text,
    deduplicate,
)


def test_clean_text_removes_punctuation_and_case():
    assert clean_text("  Great   PHONE, fast! ") == "great phone fast"


def test_deduplicate_ignores_case_and_punctuation():
    reviews = [Review(1, "Great phone!", 5), Review(2, "great phone", 5)]
    assert [r.id for r in deduplicate(reviews)] == [1]


def test_classifier_labels():
    clf = KeywordClassifier()
    assert clf.predict("Fast and good") is Sentiment.POSITIVE
    assert clf.predict("Late and broken") is Sentiment.NEGATIVE
    assert clf.predict("It is a phone") is Sentiment.MIXED
```

```bash
uv run pytest -q
uv run ruff check .
```

```text
...                                                                      [100%]
3 passed
All checks passed!
```

The project now has a reusable package, a command-line script, a notebook for exploring, tests and a linter. Every AI project in this book follows the same shape; only the model in the middle gets smarter.

```text
   reviews.csv ──► load_reviews ──► deduplicate ──► label_all ──► save_jsonl
                   (generator)      (set)           (classifier)   (JSONL)
                                                        │
                                       today: KeywordClassifier
                                       Chapter 3: scikit-learn model
                                       Chapter 6: LLM through an API
```

> **Real-world example:** **ScamShield AI**, a Flutter app with a FastAPI backend that flags scam SMS and WhatsApp messages, started with exactly this shape. A keyword baseline caught obvious messages containing words such as "OTP", "prize" and "CNIC". The same `load`, `deduplicate`, `label`, `save` pipeline then fed a scikit-learn model (Chapter 3) and later an LLM (Chapter 6), and the tests for cleaning and parsing never had to change.

## Python for AI cheat sheet

| Task | Code |
|---|---|
| New project | `uv init name` then `uv add numpy pandas` |
| Dev tools | `uv add --dev jupyterlab ruff pytest` |
| Start JupyterLab | `uv run jupyter lab` |
| Install in a notebook | `%pip install package` (not `!pip`) |
| Time code | `%timeit expr`, or `%%time` as a cell's first line |
| Reload edited modules | `%load_ext autoreload` then `%autoreload 2` |
| Format a number | `f"{x:.2f}"`, `f"{p:.1%}"`, `f"{n:,}"` |
| Safe dict read | `d.get("key", default)` |
| Count things | `Counter(items).most_common(5)` |
| Group things | `defaultdict(list)` |
| Filter a list | `[x for x in items if cond]` |
| Stream big data | a generator with `yield` |
| Record type | `@dataclass` |
| Fixed choices | `class Label(str, Enum)` |
| Paths | `Path(...) / "data" / "file.csv"` |
| JSON | `json.loads(text)`, `json.dumps(obj, ensure_ascii=False)` |
| JSONL | one `json.dumps(...) + "\n"` per line |
| CSV | `csv.DictReader(f)` or `pd.read_csv(path)` |
| Many API calls | `asyncio.gather` + `asyncio.Semaphore` |
| Secrets | `.env` + `load_dotenv()` + `os.environ["KEY"]` |
| Lint and format | `uv run ruff check --fix .` and `uv run ruff format .` |
| Test | `uv run pytest -q` |

## Chapter summary

- Python is the language of AI because of its libraries. It organises the work; the heavy maths runs in compiled C, C++ and CUDA code underneath.
- Never install packages into the system Python. Give every project its own **virtual environment**; **uv** creates and manages it from `pyproject.toml` and a `uv.lock` lock file, and `uv run` runs commands inside it.
- **JupyterLab** is a browser workspace where a **kernel** runs your code one cell at a time and keeps results in memory. A shell alias such as `jlab` starts it with one word.
- Notebooks suffer from **hidden state**. Put imports first, use relative paths, use `%pip` instead of `!pip`, clear private outputs, and always **restart and run all** before sharing.
- Names are labels on values; two names can point to the same list. Compare with `None` using `is`, and compare floats with a tolerance.
- f-strings format values into text and are the usual way to build prompts. Text is `str`; files and the network deliver `bytes` that you decode as UTF-8.
- **Lists**, **tuples**, **dicts** and **sets** hold most data before it reaches NumPy or pandas. `Counter` and `defaultdict` cover counting and grouping.
- **Comprehensions** build collections in one line; **generators** stream data one item at a time with `yield`, which keeps memory use small for big files.
- Functions take positional and keyword arguments, have docstrings and **type hints**, and must never use a mutable default.
- **Classes** bundle data and behaviour; **dataclasses** are typed records; **enums** are fixed choices.
- Catch specific exceptions, retry network calls with exponential backoff, and use `with` so clean-up always happens.
- A module is a file, a package is a folder; the `if __name__ == "__main__":` check lets one file be both a script and an importable module.
- `pathlib` builds paths, `json` handles API data, **JSONL** stores datasets one object per line, and `csv` or pandas read spreadsheets. Always use `encoding="utf-8"`, and never unpickle untrusted files.
- Pure Python loops over numbers are slow; **vectorise** with NumPy. The **GIL** stops threads speeding up pure Python CPU work; use processes or a GPU for heavy computing.
- **asyncio** with `gather` and a **semaphore** sends many LLM requests at once without breaking rate limits, as long as nothing blocks the event loop.
- Keep API keys in environment variables and a `.env` file that is never committed; revoke any key that leaks.
- **Ruff**, a **type checker** and **pytest** catch most problems early; test the code around a model even when the model's answers vary.

## Key terms

| Term | Simple meaning |
|---|---|
| Interpreter | The program that reads and runs Python code |
| REPL | An interactive prompt that runs each line as you type it |
| Virtual environment | A project-specific folder of installed packages |
| PyPI | The public registry of Python packages |
| pip | Python's original package installer |
| uv | A fast tool that manages Python versions, environments and dependencies |
| `pyproject.toml` | The standard file for a Python project's settings and dependencies |
| Lock file | A file that records the exact version of every installed package |
| Notebook | A document of code cells, outputs and notes, saved as `.ipynb` |
| JupyterLab | A browser workspace for notebooks, files and terminals |
| Kernel | The process that runs a notebook's code and keeps its variables |
| Hidden state | Notebook results that depend on cells run earlier or out of order |
| Magic command | A `%` or `%%` instruction for the IPython kernel, such as `%timeit` |
| f-string | A string literal with values inserted in `{}` |
| Comprehension | A one-line expression that builds a list, dict or set |
| Iterator | An object that hands out values one at a time to a loop |
| Generator | A function that produces values lazily with `yield` |
| Type hint | An annotation that describes the expected type of a value |
| Docstring | The text in triple quotes that documents a function or class |
| Dataclass | A class whose `__init__` and other methods are written from its fields |
| Enum | A fixed set of named values |
| Exception | An object raised when an error happens |
| Traceback | The report Python prints when an exception is not caught |
| Exponential backoff | Waiting longer after each failed attempt before retrying |
| Context manager | An object used with `with` that guarantees clean-up |
| Module / package | A `.py` file / a folder of modules |
| JSONL | A text file with one JSON object per line |
| Vectorisation | Replacing loops over single numbers with operations on whole arrays |
| GIL | The lock that lets only one thread run Python bytecode at a time in CPython |
| Coroutine | The paused work created by calling an `async def` function |
| Event loop | The asyncio scheduler that switches between waiting coroutines |
| Semaphore | A counter that limits how many tasks run a block at once |
| Environment variable | A named value the operating system passes to a program |
| Linter | A tool that finds likely bugs and bad style without running the code |

## Exercises

1. Install uv, create a project called `py-practice`, and add `numpy` as a dependency and `jupyterlab` as a dev dependency. Open `pyproject.toml` and `uv.lock` and explain in your own words what each new entry means.
2. Add the `jlab` alias to your `~/.bashrc` (back the file up first). Open a new terminal, run `jlab`, and check in the kernel picker that the notebook uses your project's `.venv`.
3. In a new notebook, create a cell `x = 10` and another `x = x * 2`, then a third that prints `x`. Run the second cell three times and note the result. Then use **Restart Kernel and Run All Cells** and explain the difference.
4. Write a function `format_score(name: str, score: float) -> str` that returns text like `"review-7: 91.3%"`. Call it for a list of five `(name, score)` tuples sorted from highest score to lowest.
5. Given a list of 20 review strings with some duplicates that differ only in case and spaces, write code that removes the duplicates while keeping the original order, then uses `Counter` to find the three most common words across all reviews.
6. Write a generator `read_lines(path, min_length)` that yields stripped lines from a text file that are at least `min_length` characters long. Use it with `sum(1 for _ in ...)` to count matching lines without building a list.
7. Write a dataclass `Prediction(text: str, label: str, confidence: float)` and a function that turns a list of them into a JSONL file and another that reads them back into `Prediction` objects. Check that what you read equals what you wrote.
8. Write a function `parse_model_json(text: str) -> dict` that accepts a model's reply, removes Markdown code fences such as ```` ```json ```` if present, parses the JSON, and raises your own `ModelOutputError` with a clear message if parsing fails. Test it on three good and three broken inputs.
9. Time three ways of summing the squares of the numbers 0 to 999,999 with `%timeit`: a `for` loop, a generator expression with `sum`, and NumPy. Write down the three times and explain the order.
10. Change the asyncio example in section 1.17 so that `classify` fails with an exception 10% of the time. Use `asyncio.gather(..., return_exceptions=True)` and count how many calls failed. Then add a retry with backoff inside `one()`.
11. Move a secret into a `.env` file, add `.env` to `.gitignore`, create a `.env.example`, and write a script that stops with a clear message if the variable is missing. Run `git status` to prove `.env` is not tracked.
12. Build the review analyser from section 1.20. Add a `--min-rating` option that keeps only reviews at or above that rating, a test for it, and make `ruff check` pass.
13. Replace `KeywordClassifier` in the review analyser with an `AsyncLLMClassifier` class whose `predict` is `async` and uses the `AsyncOpenAI` client from section 1.17. Label all reviews with `asyncio.gather` and a semaphore of 5, and compare its labels with the baseline's.

## Interview questions

> **Interview:** Python is slow, so why is it the main language for AI?

Because in AI code Python is not doing the heavy maths. It is the readable layer that describes the work, while libraries such as NumPy, PyTorch and the CUDA kernels underneath run that work in compiled C, C++ or on a GPU. The speed that matters, multiplying large matrices, is native speed. What Python adds is fast iteration, notebooks, readable code and by far the largest ecosystem of AI and data libraries, plus the fact that most research code and model examples are published in Python. The practical rule that follows is to avoid Python loops over numbers and hand whole arrays to those libraries.

> **Interview:** What is a virtual environment and why should every project have one?

A virtual environment is a folder, usually `.venv`, with a link to a Python interpreter and its own `site-packages` where that project's libraries are installed. Without one, all projects share the same packages, so upgrading PyTorch or NumPy for one project can break another, and on Linux installing into the system Python can even break operating system tools. With a venv per project and a lock file such as `uv.lock`, each project has exactly the versions it was tested with, and anyone can rebuild the same environment with `uv sync`. I use uv for this because it creates the environment, manages `pyproject.toml` and writes the lock file in one tool.

> **Interview:** What is hidden state in a Jupyter notebook and how do you avoid problems with it?

The kernel keeps every variable from every cell you have run, in the order you ran them, not the order on the page. If you re-run a cell, run cells out of order, or delete a cell after running it, the visible notebook no longer explains the results in memory, so it may work for you and fail for anyone else. I avoid it by keeping imports at the top, using relative paths, not overwriting the same variable with different meanings, moving finished code into modules, and always doing "Restart Kernel and Run All Cells" before I share or commit a notebook. The execution counts are a quick check: if they are not in order from top to bottom, the notebook has not been run cleanly.

> **Interview:** Explain the difference between a list and a generator, and when you would use each.

A list stores all its items in memory, so you can index it, take its length and loop over it as many times as you like. A generator produces items one at a time when asked, using `yield`, and does not keep them, so it uses almost no memory but can be consumed only once and has no length. I use lists for small data or data I need several times, and generators for streaming large inputs, such as reading a JSONL file of millions of training examples line by line or sending texts to an API in batches. Generator expressions with `sum` or `any` are a common middle ground.

> **Interview:** Why is a mutable default argument a bug in Python?

Default values are evaluated once, when the function is defined, not each time it is called. If the default is a list or dict and the function changes it, the change is kept and shared by every later call that uses the default, so results leak between calls. The fix is to use `None` as the default and create a new list inside the function when the argument is `None`. In dataclasses the equivalent is `field(default_factory=list)`.

> **Interview:** What is the GIL, and how does it affect AI code?

The Global Interpreter Lock in CPython allows only one thread at a time to run Python bytecode. So threads do not speed up pure Python CPU work, such as a loop that tokenises millions of strings by hand; for that you use multiple processes. Threads and asyncio still help with waiting, such as network calls, because a waiting thread releases the lock. Most heavy AI work is not affected much, because NumPy and PyTorch run their maths in native code that releases the GIL, and training runs on a GPU anyway. Python 3.13 added an experimental free-threaded build without the GIL, and 3.14 made it officially supported but optional, so this is slowly changing.

> **Interview:** You need to label 20,000 texts with an LLM API. How would you write that in Python?

Since each request spends most of its time waiting for the server, I would use `asyncio` with the provider's async client. I would create a coroutine per text, limit how many run at once with an `asyncio.Semaphore` set below the provider's rate limit, and collect results with `asyncio.gather`, using `return_exceptions=True` or a retry with exponential backoff so a few failures do not stop the run. I would read the input as a generator and append each result to a JSONL file as it arrives, so a crash does not lose finished work and I can resume. I would also check that nothing blocking runs inside the coroutines. If results are not needed quickly, I would compare the cost with the provider's batch API, which is usually cheaper.

> **Interview:** How do you keep API keys safe in a Python project?

Keys never go into code, notebooks or Git. I read them from environment variables with `os.environ`, and for local development I keep them in a `.env` file loaded by `python-dotenv`, with `.env` in `.gitignore` and a `.env.example` listing the names without values. In Colab I use the Secrets panel. On a server the key comes from the platform's secret store. I also clear notebook outputs that might show secrets or private data, set spending limits on the provider account, and if a key is ever committed I revoke it immediately rather than just deleting the commit, because the history and any forks still contain it.

> **Interview:** When would you use a dict, a dataclass or a Pydantic model for a record?

A dict is fine for quick, local work and matches JSON exactly, but nothing checks the keys or types. A dataclass gives the record named, typed fields, a readable repr and equality, so editors and type checkers catch mistakes; I use it for data that my own code creates and passes around. A Pydantic model looks similar but validates and converts values at run time, so I use it at the edges of the system, where data comes from users, files or a model's JSON output and might be wrong. A common design is Pydantic at the boundary and dataclasses or plain objects inside.
