# Chapter 1: How a Computer Works

Every line of code you will ever write, whether it is a Flutter button, a NestJS controller or a SQL query, finally becomes electricity moving through tiny switches inside a chip. Most developers never look underneath, and they pay for it later. When an app becomes slow, a server crashes at 3 a.m., or a bug appears only on the production machine, the developers who understand what is happening underneath find the cause in minutes. Everyone else guesses.

This chapter gives you that understanding. We will start from the smallest piece of information a computer can hold, a single bit, and build up step by step until we can explain exactly what happens when you type `npm run dev` and press Enter.

**What you will learn in this chapter**

- Why computers use only 0 and 1, and how numbers, text and colours are built from them
- Why `0.1 + 0.2` is not `0.3`, and why this matters for money
- What the CPU, RAM, storage and GPU each do, and how fast each one is
- What an operating system does and why it was invented
- The difference between a program, a process and a thread
- How Node.js, Dart and Python handle many tasks at once
- Where your variables actually live: the stack and the heap
- How TypeScript, Dart and Python code becomes something the CPU can run
- How the files of a project find and connect to each other
- What really happens, step by step, when you run `npm run dev`

> **Analogy:** Throughout this chapter we will use one picture: **a restaurant kitchen**. The chef is the CPU. The counter where the chef works is RAM. The store room is the hard disk. The manager who decides which order gets cooked next is the operating system. Keep this kitchen in mind; it will make every new idea easier.

## 1.1 What a computer actually is

A computer is a machine that follows a list of instructions to transform data. That is all. A phone, a laptop, a smart watch and a cloud server in a data centre are all the same idea at different sizes.

Every computer does four jobs:

| Job | What it means | Examples |
|---|---|---|
| **Input** | Data comes in | Keyboard, touch screen, microphone, GPS sensor, an HTTP request arriving from the internet |
| **Processing** | Instructions change the data | The CPU running your code, the GPU doing maths for AI |
| **Storage** | Data is kept for later | RAM (short term), SSD (long term), a database |
| **Output** | Results go out | Screen, speaker, an HTTP response, a push notification |

> **Real-world example:** In the BloodBridge app, a user taps "Find donor". The tap is **input**. The Dart code in the phone and the NestJS code on the server are **processing**. PostgreSQL, where the donors are saved, is **storage**. The list of nearby donors that appears on the screen is **output**.

This simple model is a powerful debugging tool. When something goes wrong, ask: *Is the data already wrong when it comes in? Does my code change it incorrectly? Is it saved incorrectly? Or is it correct but displayed wrongly?* Answering that one question usually cuts the search for a bug in half.

> **In one line:** A computer takes data in, processes it with instructions, stores it, and sends results out.

## 1.2 Bits: the smallest piece of information

### Why only 0 and 1?

> **The problem it solved:** Early calculating machines in the 1800s and early 1900s tried to use ten different levels, one for each digit 0 to 9. They were unreliable: a small change in voltage or a worn gear turned a 6 into a 7. In 1937 a student named **Claude Shannon** showed that simple on/off switches could perform any logical calculation. A switch has only two states, so it is very hard to confuse them. In 1947 Bell Labs invented the **transistor**, a tiny electronic switch with no moving parts. Since then, every computer has been built from billions of transistors, each one either off (0) or on (1).

A **bit** (short for *binary digit*) is a single 0 or 1. One bit can answer one yes/no question: Is the user logged in? Is the light on? Is the donor available?

> **Analogy:** A bit is a light switch. One switch gives you 2 possibilities (off, on). Two switches give 4 (off-off, off-on, on-off, on-on). Three switches give 8. Every extra switch doubles the possibilities.

### Bytes

One bit is too small to be useful alone, so bits are grouped. A **byte** is 8 bits. With 8 switches you get 2 × 2 × 2 × 2 × 2 × 2 × 2 × 2 = 2⁸ = **256** combinations, enough to store any number from 0 to 255, or one English letter.

| Unit | Size | Real example |
|---|---|---|
| 1 bit | 0 or 1 | A true/false value |
| 1 byte (B) | 8 bits | One English letter such as `A` |
| 1 kilobyte (KB) | 1,000 bytes | A short text message history |
| 1 megabyte (MB) | 1,000 KB | One photo from a phone |
| 1 gigabyte (GB) | 1,000 MB | A movie; RAM is measured in GB |
| 1 terabyte (TB) | 1,000 GB | A laptop's SSD |

> **Difference:** **bit vs byte.** A bit is one 0/1; a byte is eight bits. Internet speed is measured in **bits** per second (Mbps), but file sizes are in **bytes** (MB). A 40 Mbps connection downloads about 40 ÷ 8 = **5 MB per second**. This confuses many people who expect their "40 Mb" internet to download 40 MB every second.

> **Difference:** **KB vs KiB.** Disk makers count in powers of 10 (1 KB = 1,000 bytes). Operating systems and programmers often count in powers of 2 (1 KiB = 1,024 bytes). This is why a "512 GB" SSD shows only about 476 GiB in Linux. Nothing is missing; it is the same amount measured with two different rulers.

## 1.3 Number systems: decimal, binary and hexadecimal

### Decimal: how humans count

We count in **decimal** (base 10) because we have ten fingers. Each position in a number is worth ten times the position to its right.

```text
  4     7     3
  │     │     └── 3 × 1     =   3
  │     └──────── 7 × 10    =  70
  └────────────── 4 × 100   = 400
                             ─────
                              473
```

### Binary: how computers count

**Binary** (base 2) works exactly the same way, but each position is worth **two** times the position to its right: 1, 2, 4, 8, 16, 32, 64, 128 and so on.

```text
Binary number:   1     0     1     1
Position value:  8     4     2     1
                 ↓     ↓     ↓     ↓
                 8  +  0  +  2  +  1   =  11 in decimal
```

**Going the other way (decimal to binary):** keep dividing by 2 and write down the remainders, then read them from bottom to top.

```text
11 ÷ 2 = 5  remainder 1   ↑
 5 ÷ 2 = 2  remainder 1   │   read upwards
 2 ÷ 2 = 1  remainder 0   │
 1 ÷ 2 = 0  remainder 1   │
                          11 in decimal = 1011 in binary
```

### Hexadecimal: a short way to write binary

Binary numbers get long very fast. The number 192 is `11000000`. To make this readable, programmers use **hexadecimal** ("hex", base 16). It uses the digits 0–9 and then the letters A–F for 10–15.

The trick that makes hex useful: **one hex digit is exactly 4 bits**, so **one byte is always exactly two hex digits**.

| Decimal | Binary | Hex |
|---|---|---|
| 0 | 0000 0000 | 00 |
| 9 | 0000 1001 | 09 |
| 10 | 0000 1010 | 0A |
| 15 | 0000 1111 | 0F |
| 16 | 0001 0000 | 10 |
| 192 | 1100 0000 | C0 |
| 255 | 1111 1111 | FF |

You already use hex every day without noticing it:

- **Colours** in CSS and Flutter: `#c08552` is three bytes. `c0` is red (192), `85` is green (133) and `52` is blue (82). In Flutter you write `Color(0xFFC08552)`; the extra `FF` at the front is the opacity (fully visible).
- **MongoDB IDs** such as `65f1a2b3c4d5e6f708192a3b` are 12 bytes written as 24 hex characters.
- **Git commit IDs** such as `a3f9c21` are the start of a long hex number.
- **UUIDs** such as `550e8400-e29b-41d4-a716-446655440000`, often used as database IDs.

```typescript
// TypeScript: converting between number systems
const n = 192;
console.log(n.toString(2));       // "11000000"   decimal → binary
console.log(n.toString(16));      // "c0"         decimal → hex
console.log(parseInt("c0", 16));  // 192          hex → decimal
console.log(parseInt("1011", 2)); // 11           binary → decimal
console.log(0b1011);              // 11           a binary literal in code
console.log(0xff);                // 255          a hex literal in code
```

```dart
// Dart: the same ideas
void main() {
  print(192.toRadixString(2));      // 11000000
  print(192.toRadixString(16));     // c0
  print(int.parse('c0', radix: 16)); // 192
}
```

```python
# Python
print(bin(192))         # 0b11000000
print(hex(192))         # 0xc0
print(int("c0", 16))    # 192
```

> **In one line:** Binary is how the computer stores numbers; hex is a short, human-friendly way of writing those same bits.

## 1.4 Storing numbers: integers, overflow and floating point

### Integers have limits

A computer gives each number a fixed number of bits. A fixed number of bits can only hold a limited range of values.

| Type | Bits | Range |
|---|---|---|
| 8-bit unsigned | 8 | 0 to 255 |
| 32-bit signed | 32 | −2,147,483,648 to 2,147,483,647 (about ±2.1 billion) |
| 64-bit signed | 64 | about ±9.2 quintillion (9.2 × 10¹⁸) |

"Signed" means the number can be negative; one bit is used to remember the sign.

When a value goes past the limit, it **overflows**. In many languages it silently wraps around, like a car's odometer rolling from 999999 back to 000000.

> **Real-world example:** In 2014 the YouTube view counter for the song "Gangnam Style" approached 2,147,483,647, the largest 32-bit signed number. Google had to change the counter to 64 bits before it overflowed. In 1996 the Ariane 5 rocket exploded about 40 seconds after launch because a 64-bit floating-point number was converted into a 16-bit integer that was too small to hold it.

How your stack handles integers:

| Language / tool | Integer behaviour |
|---|---|
| **Dart** | `int` is 64-bit on Android, iOS and desktop. On the web it becomes a JavaScript number. |
| **JavaScript / TypeScript** | `number` is a 64-bit floating-point value. Whole numbers are exact only up to `Number.MAX_SAFE_INTEGER` = 2⁵³ − 1 = 9,007,199,254,740,991. For bigger values use `BigInt` (`123n`). |
| **Python** | `int` has unlimited size. It never overflows; it just uses more memory. |
| **PostgreSQL** | `smallint` (16-bit), `integer` (32-bit), `bigint` (64-bit). |

```typescript
console.log(Number.MAX_SAFE_INTEGER + 2); // 9007199254740992   ← wrong!
console.log(9007199254740991n + 2n);      // 9007199254740993n  ← BigInt is exact
```

> **Warning:** A PostgreSQL `bigint` ID can be larger than JavaScript's safe range. If your NestJS API sends it as a JSON number, the frontend may silently receive a slightly different ID and load the wrong record. This is why many APIs (Twitter/X, Discord) send large IDs as **strings** in JSON. Prisma returns `BigInt` columns as JavaScript `bigint` for this reason.

> **Looking ahead:** Many older Unix systems store time as a signed 32-bit count of seconds since 1 January 1970. That counter runs out in January 2038, the same kind of overflow as the YouTube view counter above. Modern Linux, PostgreSQL and the major languages already use 64-bit time, but expect old embedded devices, file formats and database columns to cause bugs as that date gets closer. The work will look a lot like the Y2K clean-up of the late 1990s. What to learn now: when you pick a column type or a binary format, ask what its largest value is and when your data could reach it.

### Floating-point numbers: why 0.1 + 0.2 is not 0.3

Numbers with a decimal point are called **floating-point** numbers. Try this in any browser console:

```typescript
console.log(0.1 + 0.2);          // 0.30000000000000004
console.log(0.1 + 0.2 === 0.3);  // false
```

This is not a bug in JavaScript. Python, Dart, Java and C give the same answer.

**Why it happens.** In decimal you cannot write 1/3 exactly; you write 0.3333… and stop somewhere. In binary, the same problem happens with 0.1. It becomes an endless pattern `0.0001100110011…`, so the computer stores the closest value it can fit in 64 bits. When you add two slightly-wrong numbers, you get a slightly-wrong answer.

> **The problem it solved:** Before 1985, every computer company stored decimals in its own way, so the same program could print different results on an IBM machine and a DEC machine. The **IEEE 754** standard (1985) gave everyone one shared format. Today every CPU, phone and GPU uses it. It made results consistent, but it did not (and cannot) make every decimal exact.

```typescript
// The correct way to compare floating-point numbers: allow a tiny tolerance
const almostEqual = (a: number, b: number) => Math.abs(a - b) < Number.EPSILON;
console.log(almostEqual(0.1 + 0.2, 0.3)); // true
```

> **Key idea:** **Never store money in a floating-point number.** Store it as an integer in the smallest unit (paisa, cents), or use a decimal type such as PostgreSQL `numeric(12,2)` or Prisma's `Decimal`. Rs 1,250.50 should be stored as `125050` paisa.

```typescript
// Wrong
let total = 0;
for (let i = 0; i < 10; i++) total += 0.1;
console.log(total);                 // 0.9999999999999999

// Right: work in paisa (integers), convert only for display
let totalPaisa = 0;
for (let i = 0; i < 10; i++) totalPaisa += 10;   // 10 paisa each
console.log(totalPaisa / 100);      // 1
```

> **Difference:** **float vs decimal.** A *float* (`double` in Dart, `number` in JavaScript, `float` in Python) is fast and approximate, which is ideal for GPS coordinates, physics and AI. A *decimal* (`numeric` in PostgreSQL, `Decimal` in Python) is slower but exact, which is required for money and accounting.

> **From the past:** On 25 February 1991, during the Gulf War, a US **Patriot** missile battery in Dhahran, Saudi Arabia, failed to stop an incoming Scud missile, and 28 American soldiers were killed. The system counted time in tenths of a second, and 0.1 cannot be stored exactly in binary, just like the example above. Each tick lost a tiny fraction, and after the battery had run for about 100 hours without a restart, its clock was off by about a third of a second. At Scud speeds, that was enough to look in the wrong part of the sky. The lesson for you: small rounding errors add up when you repeat a calculation many times, so never build long-running counters or money totals by adding floats again and again.

## 1.5 Storing text: ASCII, Unicode and UTF-8

Text is also stored as numbers. A computer cannot store the letter "A"; it stores a number and agrees that this number *means* "A". The agreement is called a **character encoding**.

### ASCII (1963)

> **The problem it solved:** In the 1950s every computer maker used its own code for letters. Text written on one machine was nonsense on another. **ASCII** (American Standard Code for Information Interchange, 1963) gave everyone one table: 128 characters numbered 0 to 127, including English letters, digits, punctuation and control codes such as "new line".

| Character | ASCII number | Binary |
|---|---|---|
| `A` | 65 | 0100 0001 |
| `a` | 97 | 0110 0001 |
| `0` | 48 | 0011 0000 |
| space | 32 | 0010 0000 |
| new line | 10 | 0000 1010 |

ASCII had a big weakness: it only covered English. There was no room for Urdu, Arabic, Hindi, Chinese or even the French "é".

### Unicode (1991)

> **The problem it solved:** By the 1980s, hundreds of incompatible encodings existed, one for Arabic, one for Russian, several for Japanese. A single document could not contain both Urdu and Chinese, and files opened in the wrong encoding showed garbage. **Unicode** (1991) set out to give **every character in every language one unique number**. Today it covers more than 150,000 characters, including Urdu, ancient scripts and emoji.

Each Unicode number is called a **code point** and is written as `U+` followed by hex:

| Character | Code point |
|---|---|
| `A` | U+0041 |
| `ا` (alif) | U+0627 |
| `ب` (bay) | U+0628 |
| 😀 | U+1F600 |

### UTF-8 (1992)

Unicode decides *which number* each character has. It does not decide *how many bytes* to use when saving that number to a file. That is the job of an **encoding**, and the winner is **UTF-8**, designed in 1992 by Ken Thompson and Rob Pike.

UTF-8 uses a variable number of bytes:

| Characters | Bytes in UTF-8 |
|---|---|
| English letters, digits (the old ASCII set) | 1 |
| Urdu, Arabic, Greek, Russian | 2 |
| Chinese, Japanese, Hindi | 3 |
| Emoji | 4 |

Its smartest feature: every old ASCII file is already valid UTF-8, so the whole world could switch without breaking old files. Today more than 98% of websites use UTF-8.

```typescript
const enc = new TextEncoder();             // converts a string to UTF-8 bytes
console.log(enc.encode("A").length);       // 1 byte
console.log(enc.encode("ا").length);       // 2 bytes
console.log(enc.encode("😀").length);      // 4 bytes

console.log("😀".length);                  // 2  ← surprise!
console.log([..."😀"].length);             // 1  ← the real number of characters
```

JavaScript and Dart strings count length in **UTF-16 units**, not in characters, so an emoji has a length of 2. If you limit a username to 20 characters with `.length`, an emoji-heavy name will be cut in the middle of a character.

> **Difference:** **ASCII vs Unicode vs UTF-8.** ASCII is an old table of 128 English characters. Unicode is the modern table of every character in every language. UTF-8 is the most popular way to *store* Unicode characters as bytes. Unicode is the dictionary; UTF-8 is the handwriting.

> **Tip:** Use UTF-8 everywhere: in your source files, in HTTP headers (`Content-Type: application/json; charset=utf-8`), and in your database (on most Linux installs PostgreSQL creates databases with `ENCODING 'UTF8'`; check with `\l` in psql). When you see broken text such as `Ø§Ù„`, it almost always means UTF-8 bytes were read with the wrong encoding somewhere.

> **Real-world example:** A school or university LMS stores student names in both English and Urdu. If every layer uses UTF-8, "عائشہ" is saved as 10 bytes and shown correctly on the results page. If one layer, such as an old CSV export or a database set to Latin-1, reads those same bytes with the wrong encoding, the parent sees `Ø¹Ø§Ø¦Ø´Û` instead. This garbled text is called **mojibake**, and the fix is never to edit the names but to make every layer agree on UTF-8.

> **From the past:** In September 1992 **Ken Thompson** and **Rob Pike** of Bell Labs heard that a standards group was about to approve a byte format for Unicode that they thought was poor. Over dinner at a diner in New Jersey, they sketched a better design on a placemat. That design was UTF-8, and within a few days they had it running in their Plan 9 operating system. Its key choice was that every plain ASCII file is already valid UTF-8, so old English text and old tools kept working. The lesson for you: a new format wins when it does not force everyone to throw away what already works.

## 1.6 The hardware: the parts of the kitchen

> **Analogy:** Back to the restaurant. The **CPU** is the chef who does the actual cooking. **Registers** are the chef's hands. The **cache** is the spice rack right next to the stove. **RAM** is the kitchen counter where today's ingredients are laid out. The **SSD** is the store room at the back. The **network** is a supplier in another city. The further away something is, the longer the chef waits for it.

### The CPU (Central Processing Unit)

The CPU executes instructions. Each instruction is tiny: add two numbers, compare two values, copy a value from memory, jump to a different instruction. Your one line `total = price * quantity + tax` becomes several of these tiny steps. A modern CPU does **billions** of them every second.

The CPU repeats the same three-step loop forever, called the **fetch–decode–execute cycle**:

1. **Fetch:** read the next instruction from memory.
2. **Decode:** work out what the instruction means.
3. **Execute:** do it, for example add two numbers.

Then it moves to the next instruction and repeats.

| Term | What it means | Why you should care |
|---|---|---|
| **Clock speed** (GHz) | How many cycles per second. 3 GHz = 3 billion cycles per second. | A faster clock runs one task faster. |
| **Core** | A complete, independent processor inside the CPU chip. | An 8-core CPU can truly do 8 things at the same moment. |
| **Hardware thread** | Many cores can run 2 instruction streams by sharing parts (Intel calls it Hyper-Threading). | `nproc` on Linux shows cores × threads. |
| **Register** | A tiny storage slot inside the core, the fastest memory there is. | The CPU can only calculate on values that are in registers. |
| **Cache** (L1, L2, L3) | Small fast memory between the CPU and RAM. | Code that reads memory in order is faster because the data is already in cache. |
| **Architecture** | The "language" of instructions: **x86-64** (Intel, AMD) or **ARM64** (phones, Apple M-series, many cloud servers). | A program or Docker image built for one architecture does not run on the other. |

> **The problem it solved:** For decades, CPUs got faster mainly by raising the clock speed. Around 2004 this stopped working: chips running faster than about 4 GHz became too hot to cool. The industry's answer was **multi-core** CPUs (first sold to home users in 2005): instead of one faster chef, hire more chefs. This is why modern software must be written to do several things at once (section 1.9).

```bash
# Linux: inspect your CPU
lscpu          # model, cores, threads, cache sizes, architecture
nproc          # number of logical CPUs available
uname -m       # architecture: x86_64 or aarch64 (ARM)
```

> **From the past:** In 1994 **Thomas Nicely**, a maths professor at Lynchburg College in Virginia, noticed that his Intel **Pentium** gave wrong answers for certain divisions. A few entries were missing from a lookup table that the chip's division circuit used, so some results were wrong after the fourth or fifth significant digit. Intel first said the error was too rare to matter for most users. Public anger grew, and Intel ended up offering replacement chips to anyone who asked, at a cost of hundreds of millions of dollars. The lesson for you: hardware can have bugs too, and hiding a known defect usually costs more than admitting it early.

> **Looking ahead:** The `uname -m` command above prints either `x86_64` or `aarch64`, and the second answer is becoming far more common. Apple moved its Macs to its own ARM chips starting in 2020, AWS offers ARM servers called Graviton, and the open **RISC-V** design is spreading in small devices. Expect more of your laptops, phones and cloud servers to be ARM, and expect RISC-V to appear in more places. What to learn now: check that your Docker images and native packages are built for both architectures, and do not assume every machine is Intel or AMD.

### RAM (Random Access Memory)

RAM holds everything a running program is using right now: its code, its variables, its objects, its open data. It is fast, but **volatile**, which means everything in it disappears when the power goes off.

"Random access" means the CPU can jump to any location in RAM equally quickly, just as you can open a book at any page without reading the pages before it.

When RAM is full, the operating system starts moving less-used data to the disk (this is called **swap**). Disk is thousands of times slower than RAM, so the whole computer suddenly becomes very slow. If your laptop freezes while Android Studio, an emulator, Chrome and Docker are all open, this is usually why.

```bash
free -h        # total, used and available RAM
```

### Storage: HDD, SSD and NVMe

Storage keeps data permanently, even without power. Your operating system, your projects, `node_modules`, your PostgreSQL data files and your photos all live here.

| Type | How it works | Typical speed | Notes |
|---|---|---|---|
| **HDD** (hard disk drive) | Spinning magnetic platters and a moving arm | ~100–200 MB/s | Cheap per GB; slow; can break if dropped |
| **SATA SSD** | Flash memory chips, no moving parts | ~500 MB/s | Much faster, silent, survives drops better |
| **NVMe SSD** | Flash memory connected directly to the fast PCIe bus | ~2,000–7,000 MB/s | Standard in modern laptops and servers |

```bash
df -h          # free space on each disk
lsblk          # list disks and their partitions
du -sh node_modules   # how much space a folder uses
```

> **Difference:** **RAM vs storage.** RAM is the counter: fast, small, wiped clean every night. Storage is the store room: slower, big, keeps everything. A program is *stored* on the SSD and *loaded into* RAM when you run it. "My phone has 8 GB" usually means RAM; "128 GB" means storage.

### The GPU (Graphics Processing Unit)

A CPU has a few very smart cores (4 to 32) that are excellent at complicated step-by-step logic. A GPU has **thousands** of simple cores that are excellent at doing the *same* simple maths on huge amounts of data at once.

> **The problem it solved:** 3D video games in the 1990s needed to calculate the colour of millions of pixels, 60 times per second. Each pixel needs the same small calculation. CPUs could not keep up, so companies built special chips for it; NVIDIA marketed the GeForce 256 (1999) as the first "GPU". In 2007 NVIDIA released **CUDA**, which let programmers use GPUs for any maths, not just graphics. In 2012 a neural network called **AlexNet**, trained on two gaming GPUs, won an image-recognition competition by a huge margin. That moment started the modern AI era.

> **Difference:** **CPU vs GPU.** The CPU is a few expert chefs who can cook any complicated dish. The GPU is a thousand kitchen helpers who can each only chop onions, but together chop a mountain of onions in seconds. Neural networks are mostly "chop onions" work (multiplying huge tables of numbers), which is why AI runs on GPUs (Part VII).

> **Looking ahead:** New laptop and phone chips from Apple, Qualcomm, Intel and AMD now include an **NPU** (neural processing unit), a third kind of processor built only for AI maths. Operating systems are starting to run features such as live captions and photo search on it instead of in the cloud. Expect more AI models to run directly on users' devices, which is cheaper and keeps data private. What to learn now: understand which work belongs on the CPU, the GPU and the NPU, and watch how small, compressed models are run on phones (Part VII).

### The memory hierarchy: why distance matters

The closer data is to the CPU, the faster and smaller its storage. The real times are too small to imagine, so the last column stretches them: imagine one CPU cycle took one second.

| Where the data is | Typical size | Real time | If one CPU cycle were 1 second |
|---|---|---|---|
| Register | a few bytes | ~0.3 ns | 1 second |
| L1 cache | 32–64 KB per core | ~1 ns | 3 seconds |
| L2 cache | 0.25–2 MB | ~4 ns | 13 seconds |
| L3 cache | 8–64 MB | ~15 ns | 50 seconds |
| RAM | 8–128 GB | ~100 ns | 5 minutes |
| NVMe SSD | 0.5–4 TB | ~20–100 µs | 1 to 4 days |
| Network, same city | – | ~1–10 ms | 1 to 12 months |
| Network, Pakistan to Europe | – | ~150 ms | about 16 years |

> **Key idea:** Calling a database or an API across the network is **millions** of times slower than a calculation in memory. Most real performance problems are caused by too many network or database trips, not by slow loops. Loading 100 users with **one** query is far faster than 100 separate queries for one user each. This mistake is so common it has a name, the **N+1 problem** (Part V).

> **Real-world example:** The NOX monitoring app sends live locations to the server. Sending every GPS reading as a separate HTTP request would waste most of the time on network round trips. Keeping one Socket.IO connection open and pushing small messages through it avoids that cost, which is exactly why real-time apps use WebSockets (Part IV).

## 1.7 The operating system: the restaurant manager

### Why operating systems were invented

> **The problem it solved:** The first computers in the 1940s and 1950s ran one program at a time. A human operator loaded a program on punched cards, waited for it to finish, then loaded the next one. The expensive machine sat idle between jobs, and every program had to contain its own code to control the printer, the tape drive and so on. **Operating systems** were created to automate this: load programs, share the machine between them, and provide ready-made code for the hardware. **Unix** (1969, Bell Labs, Ken Thompson and Dennis Ritchie) introduced ideas still used everywhere: files, folders, users, permissions and small programs combined in a terminal. In 1991 a Finnish student, **Linus Torvalds**, wrote **Linux**, a free Unix-like kernel. Today Linux runs most web servers, all Android phones, and nearly every Docker container.

The **operating system (OS)** is the software that manages the hardware and lets many programs share it safely.

| Job of the OS | What it means in practice |
|---|---|
| **Process management** | Starts and stops programs; decides which one runs on which core, switching thousands of times per second |
| **Memory management** | Gives each program its own private memory; stops one program from reading another's |
| **File system** | Turns raw bytes on the SSD into files and folders |
| **Device drivers** | Talks to hardware: Wi-Fi card, GPU, camera, keyboard |
| **Networking** | Implements TCP/IP so your programs can talk over the internet |
| **Security** | Users, passwords, permissions (Chapter 3) |

> **Analogy:** The OS is the restaurant manager. Chefs (programs) do not walk into the store room or talk to suppliers themselves. They ask the manager. The manager decides which order is cooked first, makes sure two chefs do not grab the same pan, and keeps customers out of the kitchen.

### Kernel space and user space

The **kernel** is the heart of the OS. It is the only software with full control of the hardware. Your programs run in **user space**, with limited rights. When your program needs something only the kernel can do, such as reading a file, opening a network connection or getting more memory, it asks the kernel through a **system call**.

```text
Your NestJS code:     await fs.promises.readFile("config.json")
        │
        ▼
Node.js runtime:      passes the request to libuv (Node's I/O library)
        │
        ▼
System call:          open() and read()            ← the program asks the kernel
════════════════════════════════════════════════════  user space / kernel space
        ▼
Linux kernel:         asks the SSD driver for the bytes
        │
        ▼
The bytes travel back up and your await finishes
```

This separation protects the computer. A bug in your app can crash your app, but it cannot accidentally overwrite another program's memory or the kernel itself.

```bash
# Watch the system calls a command makes (install with: sudo apt install strace)
strace -c ls      # a summary of every system call 'ls' used
```

> **Difference:** **operating system vs kernel.** The kernel is the core that controls the hardware. The operating system is the kernel *plus* everything around it: the shell, system tools, the desktop, settings apps. Android and Ubuntu both use the **Linux kernel**, but they are very different operating systems.

> **Difference:** **virtual machine vs container.** A *virtual machine* (VM) imitates a whole computer and runs a complete operating system with its own kernel inside it; it is heavy (gigabytes, slow to start). A *container* (Docker) shares the host's Linux kernel and only packages your app and its libraries; it is light (megabytes, starts in a second). You will use both in Part VI.

> **From the past:** In January 2018 researchers, including a team at Google Project Zero, disclosed two families of CPU flaws called **Meltdown** and **Spectre**. To go faster, modern CPUs guess which instructions will come next and run them early. The researchers showed that these guesses left traces in the cache, and a normal program could measure those traces to read memory it was never allowed to see, including kernel memory. Operating systems were patched to separate kernel and user memory more strictly, which slowed down some programs that make many system calls. The lesson for you: the wall between kernel space and user space is a security boundary, and speed tricks in the hardware can quietly weaken it.

## 1.8 Programs, processes and threads

These three words are often mixed up. They mean different things.

- A **program** is a file on disk that contains instructions. `/usr/bin/node` is a program. It does nothing while it sits there.
- A **process** is a program that is *running*. The OS gives it its own memory, a unique number called a **PID** (process ID), and its own list of open files and network connections. If you run `node server.js` in two terminals, you have **one program** and **two processes**.
- A **thread** is a single line of execution *inside* a process. A process starts with one thread and can create more. All threads of a process **share** the same memory.

> **Analogy:** A **program** is a recipe book on the shelf. A **process** is a kitchen actually cooking from that recipe, with its own counter and ingredients. **Threads** are the cooks working in the same kitchen: they share the counter, which makes teamwork fast, but two cooks can also grab the same knife at the same time.

> **Difference:** **process vs thread.** Processes are isolated: if one crashes, others survive, and they cannot read each other's memory. Threads share memory: they communicate quickly, but a bug in one thread can corrupt data used by the others. Creating a thread is cheaper than creating a process.

### Managing processes from the terminal

```bash
ps aux | grep node     # list running node processes and their PIDs
top                    # live view of CPU and memory use (press q to quit)
htop                   # a friendlier version (sudo apt install htop)
lsof -i :3000          # which process is using port 3000?
kill 12345             # politely ask process 12345 to stop
kill -9 12345          # force-stop it immediately
```

> **Difference:** **`kill` vs `kill -9`.** Plain `kill` sends the signal **SIGTERM**, which means "please finish up and stop". A well-written NestJS app uses this moment to close database connections and finish current requests. `kill -9` sends **SIGKILL**, which the process cannot catch: the OS removes it instantly, with no clean-up. Use `-9` only when a process ignores a normal `kill`.

> **Common mistake:** You start your server and see `Error: listen EADDRINUSE: address already in use :::3000`. It means another process, often an old copy of your own server that is still running in another terminal, already owns port 3000. Find it with `lsof -i :3000`, stop it with `kill <PID>`, or run your app on a different port.

## 1.9 Doing many things at once: concurrency and parallelism

A server must handle hundreds of users at the same time. A Flutter app must keep the screen smooth while it downloads data. There are two different ways to "do many things at once".

> **Analogy:** **Concurrency** is one cook making three dishes: she puts rice on to boil, chops vegetables while it boils, and stirs the sauce while the vegetables fry. Only one pair of hands, but no time is wasted waiting. **Parallelism** is three cooks each making one dish at the same moment.

> **Difference:** **concurrency vs parallelism.** Concurrency means *managing* many tasks by switching between them, especially while waiting. Parallelism means *executing* many tasks at the same instant on different CPU cores. A program can be concurrent on a single core; parallelism needs multiple cores.

Most of the time a web server is *waiting*: for the database, for a file, for another API. Concurrency is perfect for waiting. Parallelism matters when there is heavy calculation, such as resizing images or running an AI model.

### How each part of your stack does it

| Runtime | How it handles many tasks |
|---|---|
| **Node.js** (NestJS, Express) | Your JavaScript runs on **one main thread** with an **event loop**. It is excellent at concurrency: one process can serve thousands of waiting requests. But a CPU-heavy task blocks everyone. |
| **Dart** (Flutter) | Code runs inside **isolates**. Each isolate has its own memory and its own event loop, and isolates never share memory. Your UI runs in the main isolate. |
| **Python** (FastAPI) | `async`/`await` gives concurrency on one thread. The **GIL** (Global Interpreter Lock) has traditionally allowed only one thread to run Python code at a time, so heavy work uses several processes. Python 3.13 added an experimental build without the GIL. |
| **PostgreSQL** | Starts one OS process for each client connection. This is why apps use a **connection pool** instead of opening a new connection for every request (Part V). |

> **The problem it solved:** Around 1999, web servers such as Apache created a separate thread or process for **every** connected user. Each one used memory even while it was just waiting, so a server struggled to handle 10,000 users at once, a challenge famously named the **C10K problem**. In 2009 **Ryan Dahl** created **Node.js** with a different idea: one thread and an event loop that never waits. While the database is working on one request, Node.js serves others. This is why Node.js became so popular for APIs and real-time apps.

### The event loop in simple words

The event loop is a loop that keeps asking: *"Has anything finished? If yes, run the code that was waiting for it."*

```typescript
console.log("1. Start");

setTimeout(() => console.log("4. Timer finished"), 0);

Promise.resolve().then(() => console.log("3. Promise finished"));

console.log("2. End");

// Output:
// 1. Start
// 2. End
// 3. Promise finished
// 4. Timer finished
```

Even with a 0 ms timer, "End" prints first. Callbacks never interrupt running code; they wait in a queue until the current code is finished. Promises (the **microtask** queue) run before timers (the **macrotask** queue). Chapter 4 explains this in full.

> **Analogy:** The event loop is a single waiter in a busy restaurant. He takes an order from table 1, passes it to the kitchen, and **does not stand there waiting** for the food. He goes to table 2, then table 3. When the kitchen rings the bell, he delivers table 1's food. One waiter can serve many tables this way, unless one customer keeps him talking for ten minutes. That customer is CPU-heavy code.

### What blocking looks like

```typescript
// Node.js: a CPU-heavy loop blocks the ONLY thread
import http from "node:http";

http.createServer((req, res) => {
  if (req.url === "/slow") {
    const end = Date.now() + 5000;
    while (Date.now() < end) {}      // keeps the thread busy for 5 seconds
    res.end("slow done");
  } else {
    res.end("fast");                 // even this must wait for /slow to finish
  }
}).listen(3000);
```

> **Try it:** Run this server with `npx tsx server.ts` (or save it as `server.mjs` and run `node server.mjs`). Open `http://localhost:3000/slow` in one tab and quickly open `http://localhost:3000/` in another. The "fast" page waits five seconds, because the only waiter is stuck.

The Flutter version of this problem is a **frozen UI**: the screen stops responding while your code parses a large file. The fix is to move the heavy work to another isolate:

```dart
import 'dart:convert';
import 'dart:isolate';

// Runs jsonDecode in a separate isolate, so the UI stays smooth.
Future<List<dynamic>> parseHugeJson(String raw) {
  return Isolate.run(() => jsonDecode(raw) as List<dynamic>);
}
```

> **From the past:** Between 1985 and 1987 the **Therac-25**, a radiation therapy machine made by Atomic Energy of Canada Limited, gave several patients massive overdoses, and some of them died. One cause was a **race condition**: if an experienced operator typed and corrected the treatment settings very quickly, the software's tasks got out of step and set up the beam wrongly. Earlier models had hardware safety locks that would have stopped this, but the Therac-25 relied on software alone. The bug was hard to find because it only appeared with fast typing. The lesson for you: when several tasks share data, timing becomes part of your program's logic, and bugs that depend on timing often hide during testing.

## 1.10 Where your variables live: the stack and the heap

When a process starts, the OS gives it memory. Two areas of that memory matter most to you.

### The stack

The **stack** stores function calls. Every time a function is called, a block called a **stack frame** is placed on top of the stack. It holds the function's parameters, its local variables of small fixed size, and where to return when the function ends. When the function returns, its frame is removed.

> **Analogy:** The stack is a pile of plates. You can only put a plate on top and take a plate off the top. The last plate added is the first one removed. Computer scientists call this **LIFO**: last in, first out.

```typescript
function c() { console.log("inside c"); }
function b() { c(); }
function a() { b(); }
a();
```

```text
Calling a():          a → b → c          Returning:
                     ┌─────┐
                     │  c  │  ← top       c finishes, its frame is removed
                     ├─────┤
                     │  b  │              then b
                     ├─────┤
                     │  a  │              then a
                     └─────┘
```

When you see an error with a list of function names (a **stack trace**), you are looking at this pile of plates at the moment of the crash. Read it from the top to find where the error happened.

The stack is fast and cleans itself up, but it is small. A function that calls itself forever keeps adding plates until the pile falls over:

```typescript
function forever(): number { return forever(); }
forever();   // RangeError: Maximum call stack size exceeded
```

This is a **stack overflow** (and yes, that is where the website's name comes from).

### The heap

The **heap** is a large area for data whose size or lifetime is not known in advance: objects, arrays, lists, maps, strings and class instances. The variable on the stack does not contain the object. It contains the object's **address** on the heap, called a **reference**.

> **Analogy:** The heap is a big warehouse. When you create an object, it is stored on a shelf in the warehouse, and you receive a slip of paper with the shelf number. Your variable holds the slip, not the box.

```typescript
function createUser() {
  const age = 25;                       // a small value inside this stack frame
  const user = { name: "Ali", age };    // the object goes to the heap;
  return user;                          // 'user' only holds its address
}
const u = createUser();                 // the frame is gone, the object survives
```

### Value vs reference: the bug everyone makes

Because variables hold references, copying a variable copies the **slip**, not the **box**:

```typescript
const a = { count: 1 };
const b = a;            // copies the reference: both slips point to one box
b.count = 99;
console.log(a.count);   // 99  ← a changed too!

const c = { ...a };     // creates a NEW box with the same contents
c.count = 5;
console.log(a.count);   // still 99
```

The same rule applies in Dart and Python:

```dart
final a = [1, 2, 3];
final b = a;            // same list
b.add(4);
print(a);               // [1, 2, 3, 4]
final c = [...a];       // a new list
```

```python
a = [1, 2, 3]
b = a          # same list
b.append(4)
print(a)       # [1, 2, 3, 4]
c = a.copy()   # a new list
```

> **Difference:** **shallow copy vs deep copy.** `{ ...obj }`, `[...list]` and `list.copy()` are **shallow**: they create a new outer box, but boxes *inside* it are still shared. If `user.address` is an object, the copy and the original share the same address object. A **deep copy** copies everything at every level: `structuredClone(obj)` in JavaScript, `copy.deepcopy(obj)` in Python.

> **Key idea:** This is the reason React, Riverpod and other state management tools ask you to create a **new** object or list instead of changing the old one. They detect changes by checking whether the reference changed. If you push into the same array, the reference is the same, and the screen does not update.

```dart
// Riverpod: wrong vs right
state.add(newDonor);              // same list → widgets may not rebuild
state = [...state, newDonor];     // new list → widgets rebuild correctly
```

> **Difference:** **stack vs heap.** The stack holds function frames and small local values; it is small, very fast and cleans up automatically when a function returns. The heap holds objects; it is large, objects are shared through references, and unused objects are removed by the garbage collector.

### Garbage collection and memory leaks

> **The problem it solved:** In languages like C, programmers must free memory by hand with `free()`. Forget to free it, and the program slowly eats all the RAM (a **memory leak**). Free it too early, and the program reads garbage or crashes (a **use-after-free** bug, still a major cause of security holes). In 1959 John McCarthy invented **garbage collection** for the Lisp language: the runtime itself finds objects that nothing points to any more and frees them. JavaScript, Dart and Python all use garbage collection.

> **Analogy:** The garbage collector is a cleaner who walks through the warehouse at night. Any box that no slip of paper points to is thrown away.

A **memory leak** can still happen in a garbage-collected language. It happens when your code keeps a reference to something it no longer needs, so the cleaner is never allowed to throw it away. Common causes in your stack:

- Socket.IO event listeners added every time a screen opens but never removed.
- A global array or "cache" object that only grows.
- `setInterval` timers that are never cleared.
- In Flutter: `StreamSubscription`, `AnimationController`, `TextEditingController` or `ScrollController` objects that are never closed in `dispose()`.

```dart
class SearchBox extends StatefulWidget {
  const SearchBox({super.key});
  @override
  State<SearchBox> createState() => _SearchBoxState();
}

class _SearchBoxState extends State<SearchBox> {
  final controller = TextEditingController();

  @override
  void dispose() {
    controller.dispose();   // release it when the widget is removed
    super.dispose();
  }

  @override
  Widget build(BuildContext context) => TextField(controller: controller);
}
```

```bash
node --inspect dist/main.js   # then open chrome://inspect → take heap snapshots
```

> **In one line:** Small local values live in a function's stack frame and disappear when it returns; objects live on the heap, variables hold references to them, and the garbage collector frees them when nothing refers to them any more.

> **Looking ahead:** Memory bugs such as use-after-free are still a leading cause of security holes in software written in C and C++. Google and Microsoft have both reported that most of their serious security bugs are memory-safety problems, and the US government has published guidance urging a move to memory-safe languages. **Rust**, which prevents these bugs at compile time without a garbage collector, is now accepted in the Linux kernel and used in Android and Windows. Expect more system tools, drivers and runtimes to be written in Rust or other memory-safe languages. What to learn now: understand ownership, the stack and the heap well, because these ideas are the heart of how Rust works.

## 1.11 From your code to the CPU: compilers, interpreters and JIT

The CPU understands only **machine code**: binary instructions written for its architecture (x86-64 or ARM64). Nobody writes machine code by hand any more. Every language needs a way to turn human-readable code into machine code.

> **The problem it solved:** The first programmers in the 1940s wrote raw numbers. Then came **assembly language**, short words like `ADD` and `MOV` for each instruction, still tied to one CPU. In 1952 **Grace Hopper** built one of the first **compilers**, a program that translates human-friendly code into machine code. This made it possible to write a program once and translate it for different machines.

There are three main strategies:

| Strategy | How it works | Strength | Weakness | Used by |
|---|---|---|---|---|
| **Ahead-of-time (AOT) compilation** | Translate the whole program to machine code **before** it runs | Fast start, fast speed | Must build separately for each platform | C, Go, Rust, Flutter release builds |
| **Interpretation** | Read and run the code step by step **while** running | Flexible, no build step | Slower | Python (CPython), shell scripts |
| **Just-in-time (JIT) compilation** | Start by interpreting, then compile frequently used code to machine code **during** the run | Fast after a warm-up | Uses more memory | JavaScript (V8), Flutter debug builds, Java |

> **Analogy:** **AOT** is translating a whole book into Urdu before printing it. **Interpreting** is a translator standing next to you, translating each sentence as you read. **JIT** is a translator who translates sentence by sentence at first, but writes down the sentences you read most often so she can hand them to you instantly next time.

> **Difference:** **compiler vs interpreter.** A compiler translates the entire program into another form first, and then that result is run. An interpreter runs the program directly, one statement at a time. Most modern languages mix both.

### TypeScript and JavaScript

> **The problem it solved:** **JavaScript** was created in 1995 by Brendan Eich at Netscape, in about ten days, to add small interactions to web pages. It was never designed for million-line applications. As web apps grew (Gmail, Google Maps), large JavaScript codebases became hard to change safely because there were no types: rename a field, and you only find the broken places when users hit them. Microsoft released **TypeScript** in 2012: JavaScript plus types, checked before the code runs.

Your TypeScript is never run directly. The process looks like this:

```text
 user.service.ts            tsc / SWC / esbuild           user.service.js
┌───────────────────┐       (type-check + remove     ┌───────────────────┐
│ TypeScript + types│ ───►   types: "transpile")  ──►│  plain JavaScript │
└───────────────────┘                                └─────────┬─────────┘
                                                               │
                         V8 engine (inside Node.js or Chrome)  ▼
                 parse → bytecode → interpret (Ignition) → hot code compiled
                                                 to machine code (TurboFan JIT)
```

```bash
npm install -D typescript
npx tsc --init          # creates tsconfig.json
npx tsc                 # compiles .ts files to .js
node dist/main.js       # runs the JavaScript
```

> **The problem it solved:** JavaScript was slow until 2008, when Google released Chrome with the **V8** engine. V8 compiled JavaScript to machine code with a JIT and made it many times faster. In 2009 Ryan Dahl took V8 out of the browser and built **Node.js** on it, letting JavaScript run on servers.

> **Remember:** TypeScript types exist **only at compile time** and are completely removed from the JavaScript output. At runtime, a request body that you typed as `CreateUserDto` can still contain *anything* the client sent. This is exactly why NestJS uses `class-validator` with `ValidationPipe`, and why many projects use **Zod**: they check the data at runtime, where TypeScript cannot.

> **Difference:** **compiling vs transpiling.** *Compiling* usually means translating to a lower level, such as machine code. *Transpiling* means translating between two languages at a similar level, such as TypeScript to JavaScript. People often use "compile" for both.

### Dart and Flutter

> **The problem it solved:** Google released **Dart** in 2011 and **Flutter** 1.0 in December 2018. Building a mobile app normally meant writing it twice: once in Kotlin/Java for Android and once in Swift for iOS. Earlier cross-platform tools often felt slow. Flutter's answer was one Dart codebase that draws every pixel itself, and Dart was built to support both fast development and fast release apps.

Dart has **two** modes, and Flutter uses both:

| Mode | When | Compiler | What you get |
|---|---|---|---|
| **Debug** | `flutter run` | **JIT** in the Dart VM | **Hot reload**: change code, see it in under a second without losing app state |
| **Release** | `flutter build apk --release` | **AOT** to native ARM machine code | Fast start-up and smooth performance; no hot reload |

```bash
dart run bin/main.dart              # JIT, quick for development
dart compile exe bin/main.dart      # AOT native executable
flutter run                         # debug: JIT + hot reload
flutter build apk --release         # release: AOT
flutter build web                   # compiles Dart to JavaScript or WebAssembly
```

> **Common mistake:** Judging your app's speed in debug mode. A debug build is deliberately slower because of the JIT and extra checks. Always test performance with `flutter run --profile` or a release build.

### Python

> **The problem it solved:** **Guido van Rossum** released **Python** in 1991. Languages of that era, such as C, were powerful but hard to read and quick to crash. Python's goal was code that reads almost like English, so programmers spend less time fighting the language. That simplicity is why it became the main language of data science and AI.

The standard Python (**CPython**) first compiles your `.py` file to **bytecode** and saves it in a `__pycache__` folder as `.pyc` files. It then interprets that bytecode.

```bash
python3 app.py            # run a script
python3 -m dis app.py     # show the bytecode Python generated
```

### SQL

SQL is different from the others. It is **declarative**: you describe *what* result you want, and the database decides *how* to get it.

```sql
SELECT name, blood_group FROM donors WHERE city = 'Gujrat';
```

You never say "open this file, read line by line". PostgreSQL's **query planner** chooses the method: use an index, or scan the whole table. `EXPLAIN ANALYZE` shows the plan it chose (Part V).

> **Difference:** **imperative vs declarative.** *Imperative* code gives step-by-step orders ("loop over every donor, check the city, add matches to a list"). *Declarative* code describes the result ("give me donors in Gujrat"). TypeScript, Dart and Python are mostly imperative. SQL, HTML, CSS, and Flutter's widget trees are declarative.

> **Looking ahead:** **WebAssembly** (Wasm) is a compact binary format that browsers can run at close to native speed, and `flutter build web` can already target it. Code written in Rust, C++, Go and Dart can be compiled to Wasm, and the same format is now used outside browsers for plugins and small cloud functions. Expect Wasm to become a common second target next to JavaScript, especially for heavy work such as image editing and running small AI models in the browser. What to learn now: understand the difference between AOT, JIT and interpreted code in this section, because Wasm is simply one more compile target.

## 1.12 Files, paths and how project files connect

### The Linux file system

A **file system** organises bytes on a disk into **files** and **directories** (folders). Linux has a single tree that starts at `/`, called the **root**.

```text
/                        the root of everything
├── bin, usr/bin         programs: ls, node, python3, git
├── etc                  system configuration files
├── home
│   └── willaye          your home directory, also written as ~
│       └── Desktop
│           └── Portfolio
├── tmp                  temporary files, cleared when you restart
├── var                  changing data: logs (/var/log), databases
└── proc, dev            running processes and hardware, shown as files
```

**Paths.**

- An **absolute path** starts from the root: `/home/willaye/Desktop/Portfolio/package.json`. It works from anywhere.
- A **relative path** starts from where you are now: `./src/app/page.tsx`. Here `.` means "this folder" and `..` means "the folder above".
- `~` is a shortcut for your home folder: `~/Desktop` = `/home/willaye/Desktop`.

> **Difference:** **absolute vs relative path.** An absolute path is a full postal address: it works from anywhere in the country. A relative path is a direction like "two houses to the left": it only works if you know where you are standing.

> **Common mistake:** Linux file names are **case-sensitive**: `User.ts` and `user.ts` are two different files. Windows and macOS usually are not. An import such as `import { User } from "./user"` can work on your laptop and then fail on a Linux server or in Docker when the file is actually named `User.ts`. The rule: always match the exact file name.

Files whose names start with a dot are **hidden**: `.env`, `.gitignore`, `.git/`. Show them with `ls -a`.

### How project files find each other

A project is not a pile of separate files. Files **import** each other, and configuration files tell the tools where everything is. Understanding these connections is how you stop seeing errors like `Cannot find module`.

**1. Imports between your own files (relative paths).**

```typescript
// src/users/users.controller.ts
import { UsersService } from "./users.service";     // same folder
import { PrismaService } from "../prisma/prisma.service"; // one folder up, then into prisma/
```

**2. Imports of installed packages (bare names).** A name without `./` or `../` means "an installed package". Node.js looks for it inside `node_modules`, starting in the current folder and moving up one folder at a time until it finds it.

```typescript
import { Injectable } from "@nestjs/common";   // → node_modules/@nestjs/common
import axios from "axios";                     // → node_modules/axios
```

**3. Path aliases.** Long relative paths like `../../../components/Button` are hard to read. `tsconfig.json` can define a shortcut:

```json
{
  "compilerOptions": {
    "paths": { "@/*": ["./src/*"] }
  }
}
```

Now `import { site } from "@/content/site"` means `./src/content/site.ts`. Your Portfolio project uses exactly this.

**4. Dart and Flutter.** Dart uses the `package:` prefix for both installed packages and your own project, based on the `name` in `pubspec.yaml`:

```dart
import 'package:flutter/material.dart';        // the Flutter SDK
import 'package:dio/dio.dart';                 // installed with: flutter pub add dio
import 'package:bloodbridge/models/donor.dart'; // your own lib/models/donor.dart
import '../widgets/donor_card.dart';           // a relative import
```

**5. Python.** Python finds modules through folders and the `import` statement:

```python
from fastapi import FastAPI            # an installed package (pip install fastapi)
from app.models.donor import Donor     # your own app/models/donor.py
```

**6. Configuration files that connect everything.** These are small files at the top of a project that every tool reads. You will study each one in detail in Chapter 8.

| File | Read by | What it connects |
|---|---|---|
| `package.json` | npm, Node.js | Project name, installed packages, scripts like `npm run dev` |
| `package-lock.json` | npm | The exact version of every package, so every computer installs the same thing |
| `tsconfig.json` | TypeScript | Which files to compile, how strictly, path aliases like `@/` |
| `.env` | Your app (through `process.env`) | Secrets and settings: database URL, API keys, port |
| `pubspec.yaml` | Dart, Flutter | App name, packages, images and fonts |
| `requirements.txt` / `pyproject.toml` | pip | Python packages the project needs |
| `prisma/schema.prisma` | Prisma | Database connection and the shape of every table |
| `.gitignore` | Git | Files that must never be committed, such as `node_modules` and `.env` |
| `Dockerfile` | Docker | How to package the app into a container |

> **Real-world example:** Here is how one request travels through the files of a NestJS project. `main.ts` starts the app and loads `app.module.ts`. `app.module.ts` imports `users.module.ts`. That module registers `users.controller.ts`, which receives the HTTP request and calls `users.service.ts`. The service uses `prisma.service.ts`, which reads the database address from `.env` and the table shapes from `schema.prisma`, and finally talks to PostgreSQL. A break in any link of this chain gives you an error.

```text
main.ts                     starts the app
   │
   ▼
app.module.ts               the root module
   │
   ▼
users.module.ts             groups everything about users
   │
   ├──► users.controller.ts     receives the HTTP request, sends the response
   │
   └──► users.service.ts        business logic
              │
              ▼
        prisma.service.ts       database client
              │   ◄── .env              DATABASE_URL (where the database is)
              │   ◄── schema.prisma     the shape of every table
              ▼
         PostgreSQL
```

## 1.13 Putting it all together: what happens when you run `npm run dev`

You now have every piece. Here is the full story of one command you type every day, inside a Next.js project.

1. **You type and press Enter.** The terminal program sends your text to the **shell** (bash or zsh). The shell is just another process.
2. **The shell finds `npm`.** It looks through the folders listed in the **`PATH`** environment variable until it finds an executable called `npm`. If it is not in any of them, you see `command not found`.
3. **A new process starts.** The **OS** creates a new process with its own **PID** and memory, and loads the **Node.js** program into it, because npm itself is written in JavaScript.
4. **npm reads `package.json`.** It makes **system calls** to read the file from the **SSD** into **RAM**, and finds `"dev": "next dev"` in the `scripts` section.
5. **A child process starts.** npm adds `node_modules/.bin` to the `PATH` and starts `next dev` as a **child process**. This is why you never type the full path to Next.js.
6. **Your code is compiled.** Next.js reads `tsconfig.json`, follows your **imports** from file to file, and **transpiles** TypeScript and JSX to JavaScript. **V8** parses this JavaScript and **JIT-compiles** the busy parts into **machine code** for your **CPU architecture**.
7. **A port is opened.** The server asks the **kernel** to open a network **socket** and listen on **port 3000**.
8. **It waits efficiently.** The **event loop** now waits for something to happen, using almost no CPU.
9. **A request arrives.** You open `http://localhost:3000`. The browser, another process, sends an **HTTP request** through the kernel's network system to port 3000 (Chapter 2).
10. **The page is made and shown.** Your components run, objects are created on the **heap**, the HTML is sent back as **bytes** in **UTF-8**, and the browser uses the **GPU** to draw the page on your screen.

> **Key idea:** Every common error belongs to one of these steps. `command not found` is step 2. `Missing script: "dev"` is step 4. `Cannot find module` is steps 5–6. A TypeScript error is step 6. `EADDRINUSE` is step 7. `JavaScript heap out of memory` is step 10. Once you know the steps, you know where to look.

## Chapter summary

- A computer takes **input**, **processes** it, **stores** it and produces **output**.
- Computers use **binary** because two-state switches (transistors) are reliable. A **byte** is 8 bits and holds 256 values. **Hex** writes one byte as two characters.
- Integers have fixed limits and can **overflow**. JavaScript numbers are exact only up to 2⁵³ − 1; use `BigInt` or strings for large IDs.
- **Floating-point** numbers are approximate. Never use them for money; use integers in paisa or a decimal type.
- **Unicode** gives every character a number; **UTF-8** stores it in 1 to 4 bytes. Use UTF-8 everywhere.
- The **CPU** runs instructions, **RAM** holds running programs, **storage** keeps files, and the **GPU** does massive parallel maths for graphics and AI.
- Memory is fast and the network is slow, by a factor of millions. Reduce database and network round trips first.
- The **operating system** shares the hardware between programs. The **kernel** controls hardware; programs ask it through **system calls**.
- A **program** is a file, a **process** is a running program, and **threads** run inside a process and share its memory.
- **Concurrency** is juggling tasks; **parallelism** is doing them at the same instant. Node.js uses an **event loop**, Dart uses **isolates**, and Python has the **GIL**.
- The **stack** holds function calls; the **heap** holds objects. Variables hold **references** to objects, which is why copying a variable does not copy the object.
- The **garbage collector** frees unused objects, but leaks still happen when references are kept by mistake.
- TypeScript is **transpiled** to JavaScript, which V8 **JIT**-compiles. Flutter uses **JIT** in debug and **AOT** in release. Python runs **bytecode**. SQL is **declarative**.
- Files connect through **imports** and **configuration files** such as `package.json`, `tsconfig.json`, `.env` and `pubspec.yaml`.

## Key terms

| Term | Simple meaning |
|---|---|
| Bit | A single 0 or 1 |
| Byte | 8 bits; can hold a value from 0 to 255 |
| Hexadecimal | Base-16 numbers; one byte = two hex digits |
| Overflow | A number grows too big for the bits that store it |
| Floating point | The approximate way computers store decimal numbers |
| Unicode / UTF-8 | The universal character list / the standard way to store it as bytes |
| CPU core | One independent processor inside the CPU chip |
| Cache | Small, very fast memory close to the CPU |
| RAM | Fast, temporary memory for running programs |
| Kernel | The core of the OS that controls the hardware |
| System call | A program's request to the kernel |
| Process / PID | A running program / its ID number |
| Thread | A line of execution inside a process |
| Event loop | A loop that runs waiting code when its task finishes |
| Isolate | Dart's independent unit of execution with its own memory |
| Stack | Memory for function calls, last in first out |
| Heap | Memory for objects, reached through references |
| Reference | The address of an object on the heap |
| Garbage collector | Part of the runtime that frees unused objects |
| Memory leak | Memory that is never freed because something still references it |
| Compiler / interpreter | Translates the whole program first / runs it step by step |
| JIT / AOT | Compile while running / compile before running |
| Transpile | Translate one high-level language to another (TypeScript → JavaScript) |
| PATH | The list of folders where the shell looks for programs |

## Exercises

1. Convert 200 to binary and to hex by hand. Check your answer with `(200).toString(2)` and `(200).toString(16)`.
2. What are the red, green and blue values (0–255) of the colour `#efe3cf`? Write it as a Flutter `Color(0xFF......)`.
3. Your internet speed is 20 Mbps. How many seconds does a 50 MB file take to download, at best?
4. Write a TypeScript function `addPrices(prices: number[]): string` that receives prices in rupees with paisa (for example `[10.10, 20.20]`), adds them **exactly** by working in paisa, and returns a string like `"Rs 30.30"`.
5. What does `"پاکستان".length` print in JavaScript? How many bytes does `new TextEncoder().encode("پاکستان")` produce? Explain the difference.
6. Run `lscpu`, `free -h` and `df -h`. Write down your number of cores, your total RAM and your free disk space.
7. Start any Node.js server on port 3000. Find its PID with `lsof -i :3000` and stop it with `kill`.
8. Run the blocking `/slow` server from section 1.9 and test both pages. Explain what happens using the waiter analogy.
9. Predict the output, then run it:
   ```typescript
   const list = [1, 2, 3];
   const copy = list;
   copy.push(4);
   console.log(list.length);
   ```
   Then change one line so that `list.length` stays 3.
10. In a Flutter `StatefulWidget` that creates a `TextEditingController`, where must you call `dispose()`, and what happens if you forget?
11. Draw the chain of files a request passes through in a NestJS project, from `main.ts` to PostgreSQL.
12. For each error, name the step of `npm run dev` (section 1.13) where it happens: `command not found: npm`, `EADDRINUSE`, `Cannot find module '@/lib/utils'`.

## Interview questions

> **Interview:** What is the difference between a process and a thread?

A process is a running program with its own private memory, its own PID and its own resources. A thread is a path of execution inside a process; all threads of a process share its memory. Threads are cheaper to create and communicate faster, but shared memory means one thread can corrupt data used by another, so access to shared data must be coordinated. Processes are isolated, so a crash in one does not affect the others.

> **Interview:** Is Node.js single-threaded?

Your JavaScript code runs on a single main thread with an event loop. However, Node.js itself uses a pool of background threads (from its libuv library) for some tasks such as file system access, DNS lookups and cryptography, and you can create extra threads yourself with the `worker_threads` module. So it is accurate to say JavaScript execution is single-threaded, but the Node.js runtime is not.

> **Interview:** What is the event loop?

It is a loop that keeps checking whether any waiting operations (timers, network responses, file reads) have finished, and runs their callbacks one at a time. It lets a single thread handle many concurrent operations without blocking while it waits. Promise callbacks (microtasks) run before timer callbacks (macrotasks).

> **Interview:** What is the difference between the stack and the heap?

The stack stores function call frames and small local values; it is small, very fast, and automatically cleaned when a function returns. The heap stores dynamically created objects; it is larger, objects are accessed through references, and memory is reclaimed by the garbage collector.

> **Interview:** Why is `0.1 + 0.2 !== 0.3` in JavaScript?

JavaScript numbers are IEEE 754 binary floating-point values. 0.1 and 0.2 cannot be represented exactly in binary, so the stored values are tiny approximations, and their sum is 0.30000000000000004. To compare, allow a small tolerance; for money, use integers in the smallest unit or a decimal type.

> **Interview:** What is the difference between concurrency and parallelism?

Concurrency is structuring a program to make progress on many tasks by interleaving them, especially while some are waiting. Parallelism is executing multiple tasks at the same physical moment on multiple cores. Node.js is highly concurrent on one thread; true parallelism requires multiple threads, processes or isolates.

> **Interview:** What is a memory leak in a garbage-collected language?

It is memory that stays in use because the program still holds a reference to objects it no longer needs, so the garbage collector cannot free them. Typical causes are event listeners that are never removed, ever-growing caches, uncleared timers, and, in Flutter, controllers and subscriptions that are not disposed.

> **Interview:** How does Flutter give both hot reload and fast release apps?

In debug mode, Flutter runs on the Dart VM with a JIT compiler, which can load changed code into the running app without restarting it. In release mode, Dart is compiled ahead of time to native machine code, which starts quickly and runs smoothly but cannot be hot-reloaded.

> **Interview:** If TypeScript checks types, why do we still need validation in a NestJS API?

TypeScript types are erased when the code is compiled to JavaScript, so they do not exist at runtime. Data from an HTTP request comes from outside the program and can contain anything. Runtime validation, such as `class-validator` with NestJS's `ValidationPipe` or a Zod schema, is the only way to guarantee the data has the expected shape before it is used.
