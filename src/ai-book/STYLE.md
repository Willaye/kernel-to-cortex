# Style guide for Volume 2: AI Engineering

Follow the shared style guide in `src/book/STYLE.md` and its reference chapters. Every rule there applies here, including "Additions for later chapters". This file only lists what is different in Volume 2.

## Numbering and references

- Chapters are numbered from 1 within this volume. Files are `pN-XX-name.md` in `src/ai-book/`, where N is the part and XX the chapter number. The plan is in `src/ai-book/PLAN.md`.
- A chapter of this volume is written as "Chapter 7". A chapter of Volume 1 is written with the volume first: "(Volume 1, Chapter 26, Python for Backend and FastAPI)" or "Volume 1, section 26.18".
- Do not re-teach full-stack topics that Volume 1 covers (FastAPI, PostgreSQL, Docker, CI/CD, deployment). Show the AI-specific part and point to Volume 1 for the rest.

## Examples

- The reader may not have read Volume 1. Explain each project example in one sentence the first time it appears in a chapter, for example "ScamShield AI, a Flutter app with a FastAPI backend that flags scam messages".
- Prefer everyday situations and the general domains listed in the shared guide (online store, ride-hailing, payments, hospital, school, food delivery) over the author's own projects. At most half of the `Real-world example` boxes in a chapter should use BloodBridge, NOX, Pillpoint or ScamShield AI.

## Accuracy of AI facts

- Model names, prices, context sizes and library versions change quickly. Write them as "at the time of writing (December 2026)" and never invent benchmark numbers.
- Mark ideas that science has not settled as hypotheses ("one leading theory is ..."), especially when comparing AI with the brain.
- Name a research paper with its authors and year only when you are sure of them.
