<div align="center">

<img src="assets/cover.png" alt="Kernel to Cortex book cover" width="340">

# Kernel to Cortex

### Full-Stack & AI Engineering from First Principles

**by Syeda Willaye Haider**

*The Willaye Haider Engineering Handbook · Edition 1.0 · 2026*

![Parts](https://img.shields.io/badge/parts-7-8a5a35)
![Chapters](https://img.shields.io/badge/chapters-44-8a5a35)
![Languages](https://img.shields.io/badge/examples-TypeScript%20%7C%20Dart%20%7C%20Python%20%7C%20SQL-14110e)
![Status](https://img.shields.io/badge/status-in%20progress-c9a77c)

[📖 Read the PDF](Kernel_to_Cortex_Syeda_Willaye_Haider.pdf) · [🗺️ Chapter plan](src/book/PLAN.md) · [✍️ Style guide](src/book/STYLE.md)

</div>

---

## About the book

Most programming material teaches you *how* to type something. **Kernel to Cortex** also teaches you *why* it exists, *what problem* it was created to solve, *how it differs* from the alternatives, and *how it connects* to everything else in a real project.

The name describes the journey. It starts at the **kernel**: how a computer, an operating system and the internet actually work. It ends at the **cortex**: neural networks, large language models and AI agents. Everything a modern engineer needs in between is covered in one continuous book.

## Why this book matters

- **One book instead of fifty tutorials.** Frontend, mobile, backend, databases, DevOps and AI are taught as one connected system, so you see how each piece fits into a real product.
- **Understanding over memorising.** Every technology starts with the problem it solved. You learn to reason about tools, which keeps your knowledge useful when the tools change.
- **Built on a real, hireable stack.** Next.js, Flutter, NestJS, FastAPI, PostgreSQL and modern AI tooling, the same stack used in production apps today.
- **Ready for interviews and clients.** Each chapter ends with interview questions and model answers, and the professional chapters cover freelancing, estimation and code review.

## Top 10 features

| # | Feature | What it gives you |
|---|---|---|
| 1 | **First-principles approach** | Every topic starts with *"The problem it solved"*: the history and the pain that led to the technology. |
| 2 | **Complete modern stack in one place** | 7 parts and 44 chapters, from how a CPU runs code to fine-tuning and deploying LLMs. |
| 3 | **Side-by-side multi-language examples** | Core ideas shown in **TypeScript, Dart and Python** together, so you learn concepts, not just syntax. |
| 4 | **Real projects as running examples** | Concepts applied to real apps: **BloodBridge** (blood donor matching), **NOX** (live location monitoring), **Pillpoint** and **ScamShield AI**. |
| 5 | **Eight kinds of learning boxes** | *Analogy, Difference, Key idea, Common mistake, Real-world example, Try it, In one line* and *The problem it solved* break every idea into easy steps. |
| 6 | **Interview preparation built in** | Each chapter ends with interview questions and model answers, plus 12+ classic coding problems fully solved. |
| 7 | **Exercises and key-term tables** | Every chapter closes with a summary, a key-terms table and hands-on exercises. |
| 8 | **Production-grade practice** | Authentication, security (OWASP), testing, Docker, CI/CD with GitHub Actions, VPS and cloud deployment, monitoring and backups. |
| 9 | **A full AI engineering track** | Maths with NumPy, machine learning, deep learning with PyTorch, transformers, LLM APIs, RAG with pgvector, agents and fine-tuning. |
| 10 | **Career roadmap** | Professional practices, freelancing guidance, portfolio ideas and a month-by-month plan from full-stack developer to AI engineer. |

## What's inside

| Part | Title | Chapters | Topics |
|---|---|---|---|
| I | **Foundations** | 1–10 | Computers, internet, terminal & Linux, programming, OOP & design patterns, data structures, algorithms, project anatomy, architecture, professional practice |
| II | **Frontend Engineering** | 11–17 | HTML, CSS, Tailwind CSS, JavaScript, TypeScript, React, Next.js |
| III | **Mobile Engineering** | 18–21 | Dart, Flutter, Riverpod, GoRouter, Dio, Firebase, publishing to app stores |
| IV | **Backend Engineering** | 22–26 | Node.js, Express, NestJS, auth & security, WebSockets & Socket.IO, Python & FastAPI |
| V | **Database Engineering** | 27–31 | Database design, SQL, PostgreSQL in production, MySQL, MongoDB, Prisma |
| VI | **Tools and DevOps** | 32–35 | Git & GitHub, Docker, CI/CD with GitHub Actions, deployment & cloud |
| VII | **AI Engineering** | 36–44 | AI maths, machine learning, deep learning, LLMs, prompt engineering, RAG, agents, fine-tuning, AI tools & career |

The detailed outline of every chapter is in [`src/book/PLAN.md`](src/book/PLAN.md).

## How to study with this book

1. Read a section once without stopping, to see the whole picture.
2. Read it again and **type every example yourself**. Do not copy and paste.
3. Before running code, **predict** what it will print.
4. Explain the idea out loud using the analogy, as if you were teaching it.
5. Do the exercises, then answer the interview questions before reading the answers.

## Repository structure

```text
.
├── Kernel_to_Cortex_Syeda_Willaye_Haider.pdf   # Built book
├── assets/cover.png                             # Cover image
├── src/book/
│   ├── book.json        # Title, author and chapter order
│   ├── 00-preface.md    # Preface
│   ├── pN-00-part.md    # Part openers
│   ├── pN-XX-*.md       # Chapters (Markdown)
│   ├── PLAN.md          # Full chapter plan
│   └── STYLE.md         # Writing style guide
└── tools/
    ├── build-book.js    # Markdown → HTML → PDF builder
    └── book.css         # Book typography and layout
```

## Building the PDF

The book is written in Markdown and compiled to PDF with [marked](https://github.com/markedjs/marked), [highlight.js](https://highlightjs.org/) and headless Chrome via [Puppeteer](https://pptr.dev/).

```bash
cd tools
npm install
node build-book.js ../src/book ../Kernel_to_Cortex_Syeda_Willaye_Haider.pdf
```

Requires Node.js 18+ and Google Chrome at `/usr/bin/google-chrome`. Chapters included in the PDF are listed in `src/book/book.json`.

## Author

**Syeda Willaye Haider** is a full-stack and AI engineer working with Next.js, Flutter, NestJS, FastAPI and PostgreSQL.

GitHub: [@Willaye](https://github.com/Willaye)

## License

© 2026 Syeda Willaye Haider. All rights reserved. No part of this book may be reproduced without the written permission of the author.
