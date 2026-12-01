# Chapter 51: Revision Notes: Python

These notes are for revising Python quickly before an interview, a test or a new project. They do not teach from zero. Each section covers one topic in a few bullet points, a short example and one thing to remember, and then points you to the full explanation. The language itself is taught in Chapter 26 (Python for Backend and FastAPI), and the ideas Python shares with TypeScript and Dart are in Chapter 4 (Programming Fundamentals). Classes and design are in Chapter 5 (Object-Oriented Programming). Read one section, close the book and write the example from memory; if you cannot, open the chapter in the "Full detail" line.

**What you will learn in this chapter**

- Tools, types, mutability, strings, truthiness, `match` and the built-in collections
- Functions, arguments, scope, closures, decorators and context managers
- Classes, dunder methods, inheritance, ABCs, Protocols, dataclasses and enums
- Type hints, exceptions, modules, the standard library and concurrency with `asyncio`
- Pydantic, FastAPI and pytest, a one-page cheat sheet and the common interview questions

> **Analogy:** Think of Python as a well-organised kitchen. Names are labels you stick on containers. The containers (objects) hold the food. Two labels can be stuck on the same container, so if you add salt through one label, the food under the other label is salty too. Most mistakes in Python come from forgetting that a label is not the container. We will come back to this kitchen in several sections.

## 51.1 Running Python, environments and tools

- Check the version with `python3 --version`. Use a supported version (3.11 or newer for new work).
- A **virtual environment** is a folder with its own Python and its own packages, so each project has its own versions.
- `pip` installs packages from **PyPI** (the Python Package Index). `requirements.txt` pins the versions.
- **uv** is a fast modern tool that creates environments, installs packages and writes a lock file (`uv.lock`).
- `pyproject.toml` is the standard project file: name, version, Python version and dependencies.

```bash
python3 -m venv .venv            # create the environment
source .venv/bin/activate        # use it (Windows: .venv\Scripts\activate)
pip install fastapi httpx        # install packages
pip freeze > requirements.txt    # pin exact versions
uv init scamshield && cd scamshield
uv add fastapi httpx             # updates pyproject.toml and uv.lock
uv run python main.py            # runs inside the project environment
```

> **Common mistake:** Installing packages with the system `pip` and no virtual environment. Two projects then fight over one version of a library, and on many Linux systems the system Python refuses the install. Always create `.venv` first, and add `.venv/` to `.gitignore`.

> **Looking ahead:** Python tooling is moving to fast tools written in Rust, such as uv for packages and Ruff for linting and formatting. Expect one tool and one `pyproject.toml` to replace the old mix of pip, virtualenv, pip-tools and several linters in more teams. Learn `pyproject.toml` well now, because every modern tool reads it.

> **From the past:** Python 2 reached its official end of life on 1 January 2020, after the core team had extended its support for years to give companies time to move to Python 3. The last release, Python 2.7.18, came out in April 2020, and after that there were no more security fixes. Teams that had delayed the move were left running code that nobody would patch. The lesson is to upgrade language versions little by little while it is cheap, not all at once when support ends.

Full detail: Chapter 26, section 26.2.

## 51.2 Names, values and basic types

- A variable is a **name** bound to an **object**. Assignment never copies; it sticks a new label on an object.
- Every value has a type: `int`, `float`, `bool`, `str`, `NoneType`, `list`, `dict` and so on. Python checks types at run time (dynamic) and does not mix them silently (strong).
- `int` has no size limit. `float` is a 64-bit floating point number, so `0.1 + 0.2` is not exactly `0.3`.
- `/` always gives a `float`. `//` is floor division. `%` is remainder. `**` is power.
- **Immutable** types (`int`, `float`, `str`, `tuple`, `frozenset`) cannot change. **Mutable** types (`list`, `dict`, `set`, most objects) can.

```python
a = [1, 2, 3]
b = a              # same list, two names
b.append(4)
print(a)           # [1, 2, 3, 4]
print(a is b)      # True: same object

print(7 / 2, 7 // 2, -7 // 2, 7 % 3, 2 ** 100)
# 3.5 3 -4 1 1267650600228229401496703205376
```

> **Difference:** **`==` vs `is`.** `==` asks "do these two objects have equal values?" and calls `__eq__`. `is` asks "are these the same object in memory?" Use `is` only for singletons such as `None`, `True` and `False`, as in `if user is None`. Two equal lists are `==` but not `is`, and small integers or short strings may look `is`-equal only because of a CPython cache, so never rely on that.

> **Real-world example:** A payments app like **JazzCash** or **Easypaisa** must never store money as `float`, because `0.1 + 0.2` gives `0.30000000000000004`. In Python it would use `decimal.Decimal` built from strings, `Decimal("0.10") + Decimal("0.20") == Decimal("0.30")`, or store whole paisa as `int`. The database column would be `NUMERIC` (Chapter 28).

> **Remember:** Assignment binds a name; it never copies. To get an independent copy of a list use `items.copy()`, and for nested data use `copy.deepcopy(items)`.

Full detail: Chapter 4, sections 4.2 and 4.3; Chapter 26, section 26.3.

## 51.3 Strings and f-strings

- Strings are immutable sequences of Unicode characters. `len("سلام")` counts characters, not bytes.
- Use **f-strings** for formatting: `f"{name} is {age}"`. Format specs go after a colon: `f"{price:,.2f}"`.
- `f"{x=}"` prints the expression and its value, which is handy for debugging.
- Common methods: `strip`, `lower`, `split`, `join`, `replace`, `startswith`, `find`. They return new strings.
- `str` is text, `bytes` is raw data. Convert with `.encode("utf-8")` and `.decode("utf-8")`.

```python
name, total = "Ayesha", 12500.5
print(f"{name}: Rs {total:,.2f}")    # Ayesha: Rs 12,500.50
print(f"{total=}")                   # total=12500.5

words = "  Free   prize, click now  ".strip().lower().split()
print(words)                          # ['free', 'prize,', 'click', 'now']
print("-".join(words))                # free-prize,-click-now
print("سلام".encode("utf-8"))         # 8 bytes for 4 characters
```

> **Looking ahead:** Python 3.14 added **template strings** (PEP 750), written `t"..."`. They look like f-strings but give you the parts and values separately instead of one finished string. Expect libraries for SQL and HTML to accept them, so values can be escaped safely instead of pasted into text.

> **Common mistake:** Building a long string with `+=` inside a loop. Each `+=` can make a new string, so the work grows quickly with the length. Collect the parts in a list and call `"".join(parts)` once at the end.

Full detail: Chapter 4, section 4.6; Chapter 26, section 26.3.

## 51.4 Truthiness, None and comparisons

- **Falsy** values: `False`, `None`, `0`, `0.0`, `""`, `[]`, `{}`, `set()`, `range(0)`. Everything else is truthy.
- `None` means "no value". Check it with `is None`, not `== None`.
- `and` and `or` return one of their operands, not always a `bool`: `name or "Guest"`.
- Comparisons chain: `0 < age < 120` means `0 < age and age < 120`.
- The **walrus operator** `:=` assigns inside an expression: `if (n := len(items)) > 10: ...`.

```python
def greet(name: str | None) -> str:
    return f"Hello, {name or 'Guest'}"

print(greet(None), greet(""), greet("Sara"))   # Guest, Guest, Sara

count = 0
if count is not None:      # True: 0 is a real value
    print("count was given")
if count:                  # False: 0 is falsy
    print("never printed")
```

> **Common mistake:** Writing `if not discount:` when `discount` can be `0`. A real discount of zero is falsy, so the code treats it as "missing". When `0`, `""` or an empty list are valid values, check `if discount is None:` instead.

Full detail: Chapter 4, sections 4.4 and 4.5; Chapter 26, section 26.3.

## 51.5 Control flow and `match`

- `if` / `elif` / `else`, with blocks marked by indentation (four spaces).
- `for` loops over any **iterable**. Use `range`, `enumerate` for an index and `zip` to walk two lists together.
- `while` loops until a condition is false. `break` and `continue` work as in other languages.
- A loop can have an `else` block that runs only if the loop did not `break`.
- `match` (Python 3.10+) is **structural pattern matching**. It matches shapes, not just values.

```python
for i, item in enumerate(["rice", "dal"], start=1):
    print(i, item)

def handle(event: dict) -> str:
    match event:
        case {"type": "location", "lat": lat, "lng": lng}:
            return f"move to {lat},{lng}"
        case {"type": "alert", "level": "high" | "critical"}:
            return "page the guard"
        case {"type": str(kind)}:
            return f"ignore {kind}"
        case _:
            return "bad event"

print(handle({"type": "alert", "level": "high"}))   # page the guard
```

> **Common mistake:** Writing `case PAID:` to compare with a variable named `PAID`. A bare name in a pattern is a capture: it matches anything and assigns to `PAID`. Compare with a dotted name such as `case Status.PAID:` or a literal such as `case "paid":`.

Full detail: Chapter 4, sections 4.7 and 4.8.

## 51.6 Lists and tuples

- A **list** is an ordered, mutable sequence: `[1, 2, 3]`. Append is fast at the end; insert or remove at the front is slow (O(n)).
- A **tuple** is an ordered, immutable sequence: `(lat, lng)`. A one-item tuple needs a comma: `(5,)`.
- **Slicing**: `items[start:stop:step]`. `items[::-1]` reverses. A slice is a shallow copy.
- **Unpacking**: `first, *rest = items` and swapping with `a, b = b, a`.
- `sorted(items)` returns a new list. `items.sort()` sorts in place and returns `None`. Both take `key=` and `reverse=`.

```python
riders = [("Bilal", 4.8), ("Zara", 4.9), ("Omar", 4.5)]
best = sorted(riders, key=lambda r: r[1], reverse=True)
print(best[0])                 # ('Zara', 4.9)

nums = [10, 20, 30, 40, 50]
print(nums[1:4], nums[-2:], nums[::-1])
```

> **Difference:** **List vs tuple.** A list is for a collection of similar items that may grow or change, such as the orders in a cart. A tuple is for a fixed group of values that belong together, such as a coordinate `(lat, lng)` or a database row. Tuples are immutable, so they can be dict keys and set members when their items are hashable, and they signal "do not change this" to other developers.

> **From the past:** Python's sort algorithm, **Timsort**, was written by Tim Peters for Python in 2002. It finds runs that are already sorted in real data and merges them, and it was later adopted by Java for sorting objects. In 2015 a team of researchers trying to prove Timsort correct with a formal verification tool found that one of its internal rules could be broken by certain very large inputs. Java could crash on such arrays, and both Java and Python fixed their code. The lesson is that even famous, well-tested code can hide bugs that only careful proof finds.

> **Common mistake:** Writing `items = items.sort()`. `sort()` changes the list in place and returns `None`, so `items` becomes `None`. Call `items.sort()` on its own line, or use `items = sorted(items)`.

Full detail: Chapter 26, section 26.4; Chapter 6, section 6.4.

## 51.7 Dicts and sets

- A **dict** maps hashable keys to values. Lookup, insert and delete are O(1) on average.
- Dicts keep **insertion order** (guaranteed since Python 3.7).
- `d[key]` raises `KeyError` if missing; `d.get(key, default)` does not. `d.setdefault(key, [])` inserts when missing.
- Merge with `a | b` (3.9+). Loop with `for k, v in d.items()`.
- A **set** holds unique hashable items: `in` is O(1), and `|`, `&`, `-` give union, intersection and difference.

```python
from collections import Counter, defaultdict

cart = {"kurta": 2, "shoes": 1}
cart["kurta"] += 1
print(cart.get("watch", 0))           # 0, no KeyError

sold = Counter(["kurta", "shoes", "kurta", "cap"])
print(sold.most_common(1))            # [('kurta', 2)]

by_city: defaultdict[str, list[int]] = defaultdict(list)
for order_id, city in [(1, "Lahore"), (2, "Karachi"), (3, "Lahore")]:
    by_city[city].append(order_id)
print(dict(by_city))                  # {'Lahore': [1, 3], 'Karachi': [2]}
```

> **Real-world example:** An online store like **Daraz** could keep a shopper's cart as a dict from product id to quantity, use a `Counter` to find the best sellers in today's orders, and use a set of blocked card numbers so each check during checkout is one O(1) lookup instead of a scan of a list.

> **From the past:** In Python 3.6, released in 2016, CPython switched to a new compact dict design proposed by Raymond Hettinger and implemented by INADA Naoki. It used less memory and, as a side effect, kept keys in insertion order. At first this was only an implementation detail. In Python 3.7 Guido van Rossum declared the order part of the language, so every Python implementation must keep it. The lesson is that once many people depend on a behaviour, it becomes part of the contract whether you planned it or not.

> **Common mistake:** Using a list or a dict as a dict key or set member. Mutable types are not hashable, so Python raises `TypeError: unhashable type: 'list'`. Use a tuple, for example `visited.add((row, col))`.

Full detail: Chapter 26, section 26.4; Chapter 6, sections 6.9 and 6.10.

## 51.8 Comprehensions and generators

- A **list comprehension** builds a list in one expression: `[x * 2 for x in nums if x > 0]`.
- There are also dict `{k: v for ...}` and set `{x for ...}` comprehensions.
- A **generator expression** uses round brackets and produces items lazily, one at a time: `sum(x * x for x in nums)`.
- A **generator function** uses `yield`. Each call to `next()` runs it until the next `yield`.
- A generator can be consumed only **once**. After that it is empty.

```python
from collections.abc import Iterator

def read_results(path: str) -> Iterator[str]:
    with open(path, encoding="utf-8") as f:
        for line in f:                 # one line in memory at a time
            yield line.rstrip("\n")

squares = (n * n for n in range(5))
print(list(squares))                   # [0, 1, 4, 9, 16]
print(list(squares))                   # [] - already used up
```

> **Difference:** **List comprehension vs generator expression.** `[...]` builds the whole list in memory at once, so you can index it, loop over it many times and take its `len`. `(...)` builds nothing up front and yields one item at a time, so it uses almost no memory and suits huge files or results you only loop over once, such as passing straight into `sum`, `any` or `max`.

> **Remember:** A comprehension builds the whole collection now; a generator yields the items later, one at a time, and only once.

Full detail: Chapter 26, section 26.4; Chapter 4, section 4.16.

## 51.9 Functions and arguments

- Define with `def`, return with `return`. A function with no `return` returns `None`.
- Default values are **evaluated once**, when the `def` runs, not on each call.
- Parameters before `/` are **positional-only**. Parameters after `*` are **keyword-only**.
- `*args` collects extra positional arguments into a tuple. `**kwargs` collects extra keyword arguments into a dict.
- At the call site, `*` unpacks a list into positional arguments and `**` unpacks a dict into keyword arguments.

```python
def add_item(item: str, cart: list[str] | None = None) -> list[str]:
    if cart is None:               # the safe pattern for a mutable default
        cart = []
    cart.append(item)
    return cart

def create_user(email: str, /, *, admin: bool = False) -> dict:
    return {"email": email, "admin": admin}

create_user("a@b.pk", admin=True)  # OK
# create_user(email="a@b.pk")      # TypeError: email is positional-only
# create_user("a@b.pk", True)      # TypeError: admin is keyword-only
```

> **Common mistake:** Writing `def add_item(item, cart=[])`. The empty list is created once and shared by every call, so items from one request leak into the next. Use `None` as the default and create the list inside the function, as shown above.

> **Difference:** **`*args` vs `**kwargs`.** `*args` gathers extra **positional** arguments into a tuple, in order. `**kwargs` gathers extra **named** arguments into a dict. Decorators and wrappers use both together, `def wrapper(*args, **kwargs)`, so they can pass any call straight through to the function they wrap.

Full detail: Chapter 26, section 26.5; Chapter 4, section 4.10.

## 51.10 Scope, closures and lambdas

- Python looks up a name in the **LEGB** order: Local, Enclosing function, Global (module), Built-in.
- Assigning to a name inside a function makes it local. Use `nonlocal` to change a variable of the enclosing function and `global` for a module variable (rarely a good idea).
- Only functions, classes and modules create scope. An `if` or `for` block does **not**, so a loop variable still exists after the loop.
- A **closure** is an inner function that remembers variables from the function that created it.
- `lambda` makes a small anonymous function with one expression: `key=lambda u: u.age`.

```python
def make_counter():
    count = 0
    def increment() -> int:
        nonlocal count            # without this: UnboundLocalError
        count += 1
        return count
    return increment

next_ticket = make_counter()
print(next_ticket(), next_ticket())   # 1 2

# Late binding: every lambda sees the final i
fns = [lambda: i for i in range(3)]
print([f() for f in fns])              # [2, 2, 2]
fns = [lambda i=i: i for i in range(3)]
print([f() for f in fns])              # [0, 1, 2]
```

> **Remember:** Closures capture **variables**, not values. The value is read when the inner function runs. Bind the current value with a default argument (`lambda i=i: i`) or with `functools.partial` when you build functions in a loop.

Full detail: Chapter 4, sections 4.11 and 4.12; Chapter 26, section 26.5.

## 51.11 Decorators

- A **decorator** is a function that takes a function and returns a new function. `@timer` above `def f` means `f = timer(f)`.
- Always use `functools.wraps` so the wrapped function keeps its name, docstring and signature.
- A decorator **with arguments** is a function that returns a decorator, so it has three levels.
- Common built-in decorators: `@staticmethod`, `@classmethod`, `@property`, `@functools.cache`, `@dataclass`.
- FastAPI's `@app.get("/path")` is a decorator with arguments that registers your function as a route.

```python
import functools

def retry(times: int):
    def decorator(func):
        @functools.wraps(func)
        def wrapper(*args, **kwargs):
            for attempt in range(1, times + 1):
                try:
                    return func(*args, **kwargs)
                except ConnectionError:
                    if attempt == times:
                        raise                     # give up after the last try
        return wrapper
    return decorator

@retry(times=3)
def notify_rider(order_id: int) -> str:
    return f"rider notified for {order_id}"

print(notify_rider(42), notify_rider.__name__)   # ... notify_rider
```

> **Real-world example:** A food delivery app like **foodpanda** could wrap every call to the SMS or push provider in a `@retry(times=3)` decorator, and wrap each order handler in a `@timer` decorator that logs slow calls. The business code stays short, and the retry and timing rules live in one place.

> **In one line:** A decorator wraps a function to add behaviour before or after it runs, without changing the function's own code.

> **Common mistake:** Leaving out `@functools.wraps(func)`. The wrapper then hides the original name, docstring and signature, so logs show `wrapper` and tools that read signatures, such as FastAPI, see `*args, **kwargs` instead of your real parameters.

Full detail: Chapter 26, section 26.6.

## 51.12 Context managers and `with`

- `with` guarantees clean-up: the resource is released even if an exception is raised inside the block.
- A context manager has `__enter__` and `__exit__` methods, or is written with `@contextlib.contextmanager` and one `yield`.
- Common uses: files, locks, database sessions and transactions, HTTP clients, temporary settings.
- Async versions use `async with`, `__aenter__` / `__aexit__` or `@contextlib.asynccontextmanager`. FastAPI's `lifespan` is one.

```python
import time
from contextlib import contextmanager

@contextmanager
def timed(label: str):
    start = time.perf_counter()
    try:
        yield                                  # the with-block runs here
    finally:
        ms = (time.perf_counter() - start) * 1000
        print(f"{label} took {ms:.1f} ms")

with timed("load report"), open("report.txt", "w", encoding="utf-8") as f:
    f.write("ok\n")                            # file closed automatically
```

> **Common mistake:** Opening a file or a database session without `with` and closing it at the end of the function. If anything raises before the close line, the resource leaks. With many requests, the server runs out of file handles or database connections. Use `with`, or `try`/`finally` when `with` is not possible.

Full detail: Chapter 26, section 26.7.

## 51.13 Classes and dunder methods

- `class` defines a type. `__init__` sets up a new object. `self` is the object, passed explicitly as the first parameter.
- **Dunder** ("double underscore") methods let your objects work with built-in syntax: `__repr__`, `__str__`, `__eq__`, `__hash__`, `__len__`, `__iter__`, `__getitem__`, `__lt__`, `__add__`.
- Python has no `private` keyword. `_name` means "internal, please do not touch". `__name` triggers name mangling.
- `@property` makes a method look like an attribute, so you can add checks later without changing callers.
- `@classmethod` gets the class (`cls`), often for alternative constructors. `@staticmethod` gets neither.

```python
class Money:
    def __init__(self, paisa: int) -> None:
        self._paisa = paisa

    @classmethod
    def from_rupees(cls, rupees: int) -> "Money":
        return cls(rupees * 100)

    @property
    def rupees(self) -> float:
        return self._paisa / 100

    def __add__(self, other: "Money") -> "Money":
        return Money(self._paisa + other._paisa)

    def __repr__(self) -> str:
        return f"Money(paisa={self._paisa})"

total = Money.from_rupees(250) + Money(50)
print(total, total.rupees)    # Money(paisa=25050) 250.5
```

> **Difference:** **`__repr__` vs `__str__`.** `__repr__` is for developers: it should be unambiguous and, where possible, look like code that rebuilds the object, and it is what you see in the REPL, in logs of lists and in debuggers. `__str__` is for end users and is used by `print` and `str()`. If you write only one, write `__repr__`, because `str()` falls back to it.

> **Common mistake:** Defining `__eq__` without `__hash__`. Python then sets `__hash__` to `None`, so the objects can no longer go into a set or be dict keys. Define both from the same fields, or use `@dataclass(frozen=True)`, which writes both for you.

Full detail: Chapter 26, section 26.8; Chapter 5, sections 5.2 to 5.4.

## 51.14 Inheritance, ABCs and Protocols

- `class Child(Parent):` inherits. Call the parent with `super().__init__(...)`.
- Python allows **multiple inheritance**. The **MRO** (method resolution order) decides which parent's method wins; see it with `Child.__mro__`.
- An **ABC** (`abc.ABC` plus `@abstractmethod`) is a base class that cannot be created until every abstract method is implemented.
- A **Protocol** (`typing.Protocol`) describes the methods an object must have. Any class with those methods matches, without inheriting. This is **structural typing**, like TypeScript interfaces.
- Prefer composition and small Protocols over deep inheritance trees.

```python
from abc import ABC, abstractmethod
from typing import Protocol

class PaymentGateway(ABC):
    @abstractmethod
    def charge(self, paisa: int) -> str: ...

class CardGateway(PaymentGateway):
    def charge(self, paisa: int) -> str:
        return f"card charged {paisa}"

class Notifier(Protocol):
    def send(self, to: str, text: str) -> None: ...

class SmsNotifier:                        # no inheritance needed
    def send(self, to: str, text: str) -> None:
        print(f"SMS to {to}: {text}")

def confirm(n: Notifier) -> None:
    n.send("0300-0000000", "Order confirmed")

confirm(SmsNotifier())                    # type checker accepts it
```

> **Difference:** **ABC vs Protocol.** An ABC is **nominal**: a class matches only if it inherits from the ABC, and Python checks at run time that abstract methods are implemented. A Protocol is **structural**: any class with the right methods matches, checked by the type checker (mypy, Pyright), with no inheritance. Use an ABC when you own the hierarchy and want shared code; use a Protocol to describe what a function needs from classes you may not control.

> **Remember:** `super()` means "the next class in the MRO", not always the direct parent. In multiple inheritance, every class in the chain should call `super()` so each `__init__` runs once.

Full detail: Chapter 26, section 26.8; Chapter 5, sections 5.6 and 5.7.

## 51.15 Dataclasses and enums

- `@dataclass` writes `__init__`, `__repr__` and `__eq__` for you from the type-hinted fields.
- `frozen=True` makes instances immutable (and hashable when all fields are hashable). `slots=True` saves memory and stops typos creating new attributes.
- Mutable defaults need `field(default_factory=list)`.
- `Enum` gives a fixed set of named values. `StrEnum` (3.11+) members are also strings, which is handy for JSON and databases.

```python
from dataclasses import dataclass, field
from enum import StrEnum

class Triage(StrEnum):
    RED = "red"
    YELLOW = "yellow"
    GREEN = "green"

@dataclass(frozen=True, slots=True)
class LabResult:
    patient_id: int
    test: str
    value: float
    flags: list[str] = field(default_factory=list)

r = LabResult(17, "HbA1c", 6.9)
print(r)                       # LabResult(patient_id=17, test='HbA1c', value=6.9, flags=[])
print(Triage("red") is Triage.RED, Triage.RED == "red")   # True True
```

> **Real-world example:** A **hospital** system could model a lab result as a frozen dataclass, so no part of the code can quietly change a value after it was recorded. Corrections would create a new result linked to the old one, which also gives the audit trail that medical records need. A `Triage` enum keeps the allowed levels in one place.

> **In one line:** A dataclass is a class whose boilerplate Python writes for you from its typed fields.

> **Common mistake:** Expecting a dataclass to check types. `LabResult("17", "HbA1c", "high")` is created without any error, because hints are not enforced. Validate outside data with Pydantic (Section 51.21) and keep dataclasses for data your own code builds.

Full detail: Chapter 26, section 26.8.

## 51.16 Type hints

- Hints describe types: `def total(items: list[int]) -> int`. Python ignores them at run time; tools such as **mypy** and **Pyright** check them.
- Use built-in generics (`list[str]`, `dict[str, int]`, `tuple[int, ...]`) and `X | None` for optional values (3.10+).
- `typing` gives `Any`, `Literal`, `TypedDict`, `Protocol`, `Callable`, `TypeVar`, `Self`, `Annotated`.
- Python 3.12 added the short generic syntax `def first[T](items: list[T]) -> T` and the `type` alias statement.
- FastAPI and Pydantic **do** read hints at run time to validate and convert data.

```python
from typing import Literal, TypedDict

class ScanResult(TypedDict):
    verdict: Literal["scam", "safe"]
    score: float

def first[T](items: list[T]) -> T | None:    # Python 3.12+ generic syntax
    return items[0] if items else None

print(first([3, 1, 2]))                      # 3
```

> **Looking ahead:** New, much faster type checkers written in Rust appeared in 2025, from the team behind uv and from Meta. Expect type checking to run in the editor on every keystroke even in very large projects, and more teams to make it a required CI step. Writing complete hints now makes that move easy.

> **Remember:** Type hints are checked by tools, not by Python. `scan(123)` still runs. Add `mypy` or Pyright to CI and your editor so the hints actually catch bugs, and validate outside data with Pydantic.

Full detail: Chapter 26, section 26.3; Chapter 4, sections 4.3 and 4.19.

## 51.17 Exceptions

- `try` / `except` / `else` / `finally`. `else` runs only if no exception happened; `finally` always runs.
- Catch the **narrowest** exception you can handle: `except KeyError`, not `except Exception`.
- `raise NewError(...) from err` keeps the original cause in the traceback.
- Make your own exceptions by subclassing `Exception`, usually with one base class per app or library.
- Python style is **EAFP** ("easier to ask forgiveness than permission"): try the operation and handle the failure, instead of checking every condition first.

```python
class AppError(Exception):
    """Base class for errors this app raises on purpose."""

class DonorNotEligible(AppError):
    def __init__(self, days_left: int) -> None:
        super().__init__(f"donor can donate again in {days_left} days")
        self.days_left = days_left

def parse_age(raw: str) -> int:
    try:
        age = int(raw)
    except ValueError as err:
        raise AppError(f"age must be a number, got {raw!r}") from err
    return age
```

> **Common mistake:** Writing a bare `except:` or `except Exception: pass`. It hides real bugs, and a bare `except:` also catches `KeyboardInterrupt` and `SystemExit`, so Ctrl+C and clean shutdowns stop working. Catch the specific error you can handle; at the top of a worker, catch `Exception`, log the traceback and report it.

Full detail: Chapter 26, section 26.9; Chapter 4, sections 4.14 and 4.20.

## 51.18 Modules, packages and imports

- A **module** is one `.py` file. A **package** is a folder of modules, normally with an `__init__.py`.
- `import x`, `from x import y`, `from . import y` (relative import inside a package).
- A module's top-level code runs **once**, the first time it is imported. Later imports reuse the cached module from `sys.modules`.
- `if __name__ == "__main__":` runs code only when the file is executed directly, not when imported.
- Run a module inside a package with `python -m app.main`, so imports resolve from the project root.

```python
# app/services/scanner.py
from app.schemas import ScanRequest     # absolute import from the project root

def score(req: ScanRequest) -> float:
    return 0.9 if "prize" in req.text.lower() else 0.1

if __name__ == "__main__":              # python -m app.services.scanner
    print(score(ScanRequest(text="You won a PRIZE")))
```

> **Common mistake:** Naming your own file after a standard or installed module, such as `random.py`, `json.py` or `openai.py`. Python finds your file first, so `import openai` imports your file and you get confusing `AttributeError`s. Rename the file and delete its `__pycache__` folder.

Full detail: Chapter 26, section 26.10; Chapter 4, section 4.18.

## 51.19 Standard library highlights

| Module | Use it for | Example |
|---|---|---|
| `pathlib` | Paths and files | `Path("data") / "users.csv"` |
| `json` | JSON text to and from dicts | `json.loads(s)`, `json.dumps(d, indent=2)` |
| `datetime` | Dates and times | `datetime.now(timezone.utc)` |
| `collections` | `Counter`, `defaultdict`, `deque`, `namedtuple` | `deque(maxlen=100)` |
| `itertools` | Lazy loops: `chain`, `groupby`, `islice`, `batched` (3.12+) | `islice(gen, 10)` |
| `functools` | `cache`, `lru_cache`, `partial`, `reduce`, `wraps` | `@cache` |
| `heapq` / `bisect` | Priority queues and sorted inserts | `heapq.heappush(h, (prio, job))` |
| `decimal` | Exact decimal money | `Decimal("19.99")` |
| `logging` | Levelled logs instead of `print` | `logging.getLogger(__name__)` |
| `os` / `sys` | Environment variables, arguments | `os.environ.get("DATABASE_URL")` |
| `re` | Regular expressions | `re.findall(r"\d{4}-\d{7}", text)` |
| `asyncio` | Async I/O | `asyncio.run(main())` |

> **Common mistake:** Calling `datetime.now()` without a time zone. returns a **naive** time in the server's local zone. Servers in different zones then store different values for the same moment. Use `datetime.now(timezone.utc)` and store UTC; convert to Pakistan time only when showing it to the user.

Full detail: Chapter 26, section 26.10.

## 51.20 Concurrency: GIL, threads, processes and asyncio

- The **GIL** (global interpreter lock) in standard CPython lets only one thread run Python bytecode at a time. Threads still help with **I/O**, because the GIL is released while waiting.
- **Threads** (`threading`, `ThreadPoolExecutor`) suit blocking I/O with libraries that are not async.
- **Processes** (`multiprocessing`, `ProcessPoolExecutor`) suit **CPU-heavy** work; each process has its own interpreter and GIL.
- **asyncio** runs many I/O tasks on one thread with an event loop. `async def` makes a coroutine; `await` pauses it until the result is ready.
- Run many tasks at once with `asyncio.gather` or `asyncio.TaskGroup` (3.11+). Never call blocking code (`time.sleep`, `requests`) inside `async def`; use `await asyncio.sleep`, `httpx.AsyncClient` or `asyncio.to_thread`.

```python
import asyncio
import time

async def quote(provider: str, delay: float) -> tuple[str, int]:
    await asyncio.sleep(delay)              # stands in for an HTTP call
    return provider, int(delay * 1000)

async def main() -> None:
    start = time.perf_counter()
    async with asyncio.TaskGroup() as tg:
        tasks = [tg.create_task(quote(p, d))
                 for p, d in [("maps", 0.3), ("surge", 0.2), ("fraud", 0.1)]]
    print([t.result() for t in tasks])
    print(f"{time.perf_counter() - start:.1f}s")   # about 0.3s, not 0.6s

asyncio.run(main())
```

> **Difference:** **Threads vs processes vs asyncio.** Use **asyncio** when the work is mostly waiting on the network or a database and your libraries are async, because one thread can wait on thousands of sockets cheaply. Use **threads** for the same kind of waiting with blocking libraries. Use **processes** when the work is heavy computation, such as resizing images or running a model on the CPU, because the GIL stops threads from running Python code in parallel.

> **Real-world example:** A ride-hailing app like **Careem** could price a ride by asking a maps service for the route, a surge service for demand and a fraud service for risk. Called one after another, that takes the sum of the three waits. With `asyncio.TaskGroup` the three calls run together, so the user waits only for the slowest one, and one worker can serve many riders at the same time.

> **From the past:** Python 3.11, released in October 2022, was the first result of the **Faster CPython** project, a team that Microsoft funded and that Guido van Rossum joined. It added a specialising adaptive interpreter (PEP 659), which rewrites hot bytecode into faster versions for the types it actually sees. The official release notes reported it about 25% faster on average on the standard benchmark suite, with no code changes needed. The lesson is that a simple version upgrade can be the cheapest performance win you get.

> **From the past:** In 2023 the Python Steering Council accepted **PEP 703**, written by Sam Gross, to make the GIL optional. Earlier attempts to remove the GIL had failed because they made single-threaded code slower. Python 3.13, released in October 2024, shipped a separate, experimental free-threaded build alongside the normal one. The lesson is that big changes to a language used by millions are made step by step, with an opt-in phase, so that the ecosystem can catch up.

> **Looking ahead:** Expect the free-threaded build to become more common over the next few releases as libraries such as NumPy add support for it. CPU-heavy Python could then use threads in parallel instead of extra processes. Learn the basics of locks, thread-safe queues and race conditions now, because code that was safe under the GIL by accident may not be safe without it.

> **In one line:** The GIL limits CPU work to one thread at a time, so use asyncio or threads for waiting and processes for computing.

> **Common mistake:** Calling `requests.get` or `time.sleep` inside an `async def` endpoint. The whole event loop stops while it waits, so every other request on that worker waits too. Use `httpx.AsyncClient` and `await asyncio.sleep`, or make the endpoint a plain `def`.

Full detail: Chapter 26, sections 26.11 and 26.18; Chapter 4, sections 4.15 and 4.17.

## 51.21 Pydantic and FastAPI in one page

- A **Pydantic** model (`BaseModel`) validates and converts data from type hints at run time, and raises a clear `ValidationError` when it is wrong.
- Pydantic v2 names: `model_validate`, `model_dump`, `model_dump_json`, `@field_validator`, `model_config = ConfigDict(...)`.
- In **FastAPI**, a function parameter becomes a path, query or body parameter depending on its type and the route path.
- `response_model` (or the return type) filters and documents what goes out. `HTTPException` returns an error status.
- `Depends` injects shared things such as a database session or the current user; dependencies with `yield` clean up after the request.

```python
from typing import Literal
from fastapi import FastAPI
from pydantic import BaseModel, Field, field_validator

app = FastAPI()

class ScanRequest(BaseModel):
    text: str = Field(min_length=1, max_length=5000)
    lang: Literal["en", "ur"] = "en"

    @field_validator("text")
    @classmethod
    def no_blank(cls, v: str) -> str:
        if not v.strip():
            raise ValueError("text is blank")
        return v.strip()

class ScanResponse(BaseModel):
    verdict: Literal["scam", "safe"]
    score: float

@app.post("/scan", response_model=ScanResponse)
async def scan(req: ScanRequest) -> ScanResponse:
    score = 0.9 if "prize" in req.text.lower() else 0.1
    return ScanResponse(verdict="scam" if score > 0.5 else "safe", score=score)
```

> **Difference:** **Dataclass vs Pydantic model.** A dataclass trusts its input: it stores whatever you pass and does no checking at run time, which makes it fast and fine for data your own code creates. A Pydantic model checks and converts every field (for example `"42"` to `42`) and gives readable errors, which is what you want at trust boundaries such as request bodies, settings and LLM output.

> **Looking ahead:** Python 3.14 changes how annotations are evaluated (PEP 649 and PEP 749): they are now evaluated lazily, only when something asks for them. Expect fewer quoted forward references such as `"Money"` in new code. Libraries that read hints at run time, such as Pydantic and FastAPI, are adapting to this, so keep them up to date when you move to new Python versions.

> **Common mistake:** Returning a database object straight from an endpoint with no `response_model`. Every column goes out, including fields such as `password_hash`. Always declare an output model that lists only the fields the client should see.

Full detail: Chapter 26, sections 26.12 to 26.16.

## 51.22 Testing with pytest

- Test files are named `test_*.py`, test functions `test_*`. Run with `pytest` or `uv run pytest`.
- Use plain `assert`; pytest shows the values on failure.
- **Fixtures** (`@pytest.fixture`) build shared setup; a fixture with `yield` cleans up afterwards.
- `@pytest.mark.parametrize` runs one test with many inputs. `pytest.raises` checks exceptions.
- For FastAPI, use `TestClient` (or `httpx.AsyncClient` for async tests) and `app.dependency_overrides` to replace real services with fakes.

```python
import pytest
from fastapi.testclient import TestClient
from app.main import app

@pytest.fixture
def client():
    with TestClient(app) as c:
        yield c

@pytest.mark.parametrize("text, verdict", [
    ("You won a prize, send your PIN", "scam"),
    ("Class moved to room 4", "safe"),
])
def test_scan(client, text, verdict):
    res = client.post("/scan", json={"text": text})
    assert res.status_code == 200
    assert res.json()["verdict"] == verdict

def test_blank_text_rejected(client):
    assert client.post("/scan", json={"text": "   "}).status_code == 422
```

> **Remember:** Clear `app.dependency_overrides` after each test, for example in a fixture after `yield`, or a fake from one test leaks into the next.

Full detail: Chapter 26, section 26.24.

## Python cheat sheet

| Topic | Syntax |
|---|---|
| Environment | `python3 -m venv .venv` · `uv init` · `uv add pkg` · `uv run pytest` |
| Division | `7 / 2 == 3.5` · `7 // 2 == 3` · `7 % 2 == 1` · `2 ** 10 == 1024` |
| Strings | `f"{x:,.2f}"` · `f"{x=}"` · `s.strip().split()` · `",".join(parts)` |
| None checks | `if x is None:` · `name or "Guest"` · `if (n := len(a)) > 3:` |
| Sorting | `sorted(a, key=lambda u: u.age, reverse=True)` · `a.sort()` returns `None` |
| Dicts | `d.get(k, 0)` · `d.items()` · `a \| b` · `Counter(xs)` · `defaultdict(list)` |
| Sets | `x in s` · `a \| b` · `a & b` · `a - b` · `set()` (not `{}`) |
| Generators | `(x * x for x in xs)` · `yield item` · used only once |
| Arguments | `def f(a, /, b, *args, c, **kwargs)` · `f(*lst, **dct)` |
| Mutable default | `def f(items=None):` then `if items is None: items = []` |
| Decorator | `@functools.wraps(func)` inside `def deco(func): ...` |
| Classes | `__init__` · `__repr__` · `__eq__` + `__hash__` · `@property` · `@classmethod` |
| Dataclass | `@dataclass(frozen=True, slots=True)` · `field(default_factory=list)` |
| Hints | `list[int]` · `str \| None` · `Literal["a", "b"]` · `def f[T](x: T) -> T` |
| Errors | `try/except/else/finally` · `raise AppError(...) from err` |
| Async | `async def` · `await` · `asyncio.run(main())` · `asyncio.TaskGroup()` |
| Pydantic v2 | `Model.model_validate(d)` · `m.model_dump()` · `@field_validator` |
| FastAPI | `@app.post("/x", response_model=Out)` · `Depends(get_db)` · `HTTPException(404)` |
| pytest | `assert` · `@pytest.fixture` · `@pytest.mark.parametrize` · `pytest.raises(E)` |

## Chapter summary

- A Python variable is a name bound to an object. Assignment shares objects; it never copies them.
- Mutable types (list, dict, set) can change in place; immutable types (int, str, tuple) cannot. Only hashable values can be dict keys or set members.
- Use `is None` for missing values, remember that `0` and `""` are falsy, and use `Decimal` or whole paisa for money.
- Lists are ordered and mutable, tuples are fixed records, dicts keep insertion order, and sets give O(1) membership.
- Comprehensions build collections at once; generators produce items lazily and only once. Defaults are evaluated once, so never use a mutable default. `/` and `*` mark positional-only and keyword-only parameters.
- Closures capture variables, decorators wrap functions, and context managers guarantee clean-up. Classes use dunder methods to work with built-in syntax. ABCs are nominal, Protocols are structural, dataclasses remove boilerplate, and Pydantic validates outside data.
- Type hints are checked by tools, not by Python, except where libraries such as Pydantic and FastAPI read them.
- The GIL means asyncio or threads for I/O and processes for CPU work. Never block the event loop.
- FastAPI combines type hints, Pydantic and `Depends`; pytest uses plain `assert`, fixtures and parametrize.

## Key terms

| Term | Simple meaning |
|---|---|
| Virtual environment | A project folder with its own Python and packages |
| Hashable | Has a fixed hash, so it can be a dict key or set member |
| Generator | A lazy iterator that yields one item at a time |
| Closure | An inner function that remembers its outer variables |
| Decorator | A function that wraps another function to add behaviour |
| MRO | The order Python searches parent classes for a method |
| ABC | An abstract base class that subclasses must complete |
| Protocol | A type described by its methods, matched without inheritance |
| Dataclass | A class whose `__init__`, `__repr__` and `__eq__` are generated |
| EAFP | Try first and handle the exception, instead of checking first |
| GIL | CPython's lock that lets one thread run Python bytecode at a time |
| Pydantic model | A class that validates and converts data from type hints |

## Exercises

1. Without running it, predict the output of `a = [[0] * 2] * 2; a[0][0] = 1; print(a)`. Run it, explain the result with the label and container idea, and fix it with a comprehension.
2. Write `add_tag(tag, tags=[])`, call it three times and show the bug. Fix it and write a pytest test that proves the fix.
3. Given a list of order dicts with `city` and `total`, use `defaultdict` and a dict comprehension to get the total sales per city, sorted from highest to lowest.
4. Write a generator `batched_rows(rows, size)` that yields lists of `size` items, then compare it with `itertools.batched` on Python 3.12 or newer.
5. Write a `@timer` decorator that logs the function name and run time with `logging`, and check that `__name__` survives because of `functools.wraps`.
6. Write a `transaction()` context manager with `@contextmanager` that prints "commit" on success and "rollback" on an exception, then re-raises it.
7. Build a `Money` class with `__add__`, `__eq__`, `__hash__`, `__lt__` and `__repr__`, and show that `sorted()` and a `set` of `Money` both work.
8. Define a `Notifier` Protocol and two classes that match it without inheriting. Run mypy or Pyright to show a third class with a wrong method signature is rejected.
9. Write an async function that fetches three URLs with `httpx.AsyncClient` and `asyncio.TaskGroup`, and measure the time against fetching them one by one.
10. Build a FastAPI `POST /donors` endpoint with a Pydantic model that rejects ages under 18 and a blood group outside the eight valid ones. Test both the success case and the 422 cases with `TestClient` and parametrize.

## Interview questions

> **Interview:** Explain the mutable default argument problem.

Default values are evaluated once, when the `def` statement runs, and the same object is reused on every call. If the default is a list or dict and the function changes it, the change is still there on the next call, so data leaks between calls or even between users of a server. The fix is to use `None` as the default and create a new list inside the function with `if items is None: items = []`. Linters such as Ruff warn about this pattern.

> **Interview:** What is the difference between `==` and `is`?

`==` compares values by calling `__eq__`, while `is` checks whether both names point to the same object. Two separate lists with the same items are `==` but not `is`. I use `is` only for singletons such as `None`, because a class can override `__eq__` but cannot change identity. Integers and strings sometimes appear `is`-equal because CPython caches small values, but that is an implementation detail and code must not depend on it.

> **Interview:** How does a Python dict work, and what can be a key?

A dict is a hash table. Python calls `hash()` on the key to pick a slot, and on a collision it probes other slots, comparing keys with `==`. This gives O(1) average lookup, insert and delete, and since Python 3.7 the order of insertion is kept. A key must be hashable, which means its hash must not change during its life and equal objects must have equal hashes, so immutable types such as `str`, `int` and tuples of hashable items work, while lists and dicts do not.

> **Interview:** What is a generator and why would you use one?

A generator is an iterator produced by a function that uses `yield` or by a generator expression. It computes items one at a time, only when asked, and keeps its local state between items. I use generators to process large files, database results or API pages without loading everything into memory, and to build pipelines where each step pulls from the previous one. The trade-off is that a generator can be consumed only once and has no length or index.

> **Interview:** What is a decorator, and how do you write one that takes arguments?

A decorator is a callable that takes a function and returns a replacement, usually an inner `wrapper(*args, **kwargs)` that runs extra code before or after calling the original. The `@deco` syntax is short for `f = deco(f)`. For arguments, I add an outer function that takes the arguments and returns the real decorator, so `@retry(times=3)` first calls `retry(3)` and then applies the result. I always use `functools.wraps` so the wrapper keeps the original name, docstring and signature, which tools such as FastAPI rely on.

> **Interview:** What is the GIL, and how does it affect how you write concurrent Python?

The global interpreter lock in standard CPython allows only one thread to run Python bytecode at a time, which keeps memory management simple and single-threaded code fast. It is released while a thread waits on I/O, so threads and asyncio still give good concurrency for network and database work. For CPU-heavy work I use multiple processes, or libraries such as NumPy that do the work in C without holding the lock. Python 3.13 added an experimental free-threaded build without the GIL, so this is changing, but most deployments today still use the normal build.

> **Interview:** When would you use asyncio instead of threads, and what is the main rule of async code?

I use asyncio when the service spends most of its time waiting on many network or database calls and the libraries have async versions, such as FastAPI with httpx and an async database driver. One thread can then handle thousands of waiting tasks with little memory. The main rule is never to block the event loop: no `time.sleep`, no `requests` and no long CPU loops inside `async def`. Blocking code goes into a plain `def` endpoint, which FastAPI runs in a thread pool, or into `asyncio.to_thread`.

> **Interview:** What is the difference between a dataclass and a Pydantic model?

A dataclass generates `__init__`, `__repr__` and `__eq__` from type-hinted fields but does not check types at run time, so it is light and suits data created by my own code. A Pydantic model validates and converts every field when it is created, gives detailed errors and can serialise to JSON, so it suits data crossing a trust boundary: request bodies, environment settings, third-party APIs and LLM output. In a FastAPI service I usually use Pydantic for the API schemas and plain classes or dataclasses inside the domain.

> **Interview:** What is the difference between an abstract base class and a Protocol?

An ABC defines methods that subclasses must implement, and a class counts as that type only if it inherits from it, which is nominal typing. Python refuses to create an instance until every abstract method exists. A Protocol describes a set of methods, and any class with matching methods satisfies it without inheriting, which is structural typing checked by mypy or Pyright. I use ABCs for hierarchies I own and that share code, and Protocols to type dependencies, such as a notifier or a repository, so that fakes in tests match automatically.

> **Interview:** How do you handle errors well in a Python backend?

I raise specific exceptions from the domain code, usually subclasses of one `AppError` base class, and keep HTTP concerns out of it. At the edge, FastAPI exception handlers turn each kind into the right status code and a safe message, while the full traceback goes to the logs. I catch only exceptions I can actually handle, chain causes with `raise ... from err`, use `finally` or `with` for clean-up, and never swallow errors with a bare `except:`, which also catches `KeyboardInterrupt` and `SystemExit`.
