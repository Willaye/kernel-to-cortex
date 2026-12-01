# Course outlines: Kernel to Cortex

Five study tracks built from the book's existing chapters. Each module lists the
sections to read, in order. Section numbers refer to *Kernel to Cortex* (for
example, 22.9 is Chapter 22, section 9).

Durations assume about 2 hours a day, 5 days a week. Each module ends with the
chapter's exercises and interview questions.

| Track | Length | Starts after |
|---|---|---|
| 1. Node.js and Express | 4 weeks | Chapters 4, 14, 15 |
| 2. NestJS | 5 weeks | Track 1, Chapter 31 |
| 3. Next.js (with React) | 5 weeks | Chapters 11–15 |
| 4. Python | 4 weeks | Chapter 4 |
| 5. Data Science, ML and AI | 10 weeks | Track 4 |

---

## Track 1: Node.js and Express

**Prerequisites:** Chapter 4 (4.15–4.18 async, event loop, modules), Chapter 14
(14.17–14.20, 14.32), Chapter 15 (15.1–15.13).

**Project:** BloodBridge donors API in Express with PostgreSQL.

### Module 1: How Node works (week 1)
- 22.1 The problem Node.js solved
- 22.2 Installing and running Node.js
- 22.3 V8, libuv and the event loop
- 22.4 The `process` object
- 22.5 CommonJS and ES modules
- Chapter 8: `package.json`, semver, lock files, npm vs pnpm

### Module 2: Core modules (week 2)
- 22.6 Files, paths and the operating system
- 22.7 Events and EventEmitter
- 22.8 Buffers
- 22.9 Streams and backpressure
- 22.10 crypto, child processes and worker threads
- 22.11 Environment variables and configuration
- 22.12 An HTTP server with plain `node:http`

### Module 3: Express (week 3)
- 22.13 The first app
- 22.14 Routing in depth
- 22.15 Request body and responses
- 22.16 Middleware in depth
- 22.17 Error handling
- 22.18 CORS, security headers, rate limiting, logging
- 22.19 Validation with Zod

### Module 4: A real service (week 4)
- 22.20 Structuring an Express app
- 22.21 PostgreSQL with `pg`
- 22.22 Graceful shutdown, clustering and PM2
- 22.23 Testing with supertest
- 22.24 Express vs Fastify vs NestJS
- 22.25 **Project:** the BloodBridge donors API

---

## Track 2: NestJS

**Prerequisites:** Track 1, Chapter 15 (15.19–15.20 classes and decorators),
Chapter 5 (SOLID, dependency injection), Chapter 31 (Prisma).

**Project:** BloodBridge backend with auth, jobs and real-time alerts.

### Module 1: Foundations (week 1)
- 23.1 The problem NestJS solved
- 23.2 The Nest CLI
- 23.3 Project structure and config files
- 23.4 `main.ts`
- 23.5 Decorators and metadata
- 23.6 Modules
- 23.7 Controllers
- 23.8 Providers and services
- 23.9 Dependency injection in depth

### Module 2: The request pipeline (week 2)
- 23.10 DTOs and `ValidationPipe`
- 23.11 Pipes
- 23.12 Exception filters
- 23.13 Guards
- 23.14 Interceptors
- 23.15 Middleware
- 23.16 Custom decorators
- 23.17 The request lifecycle

### Module 3: Data and configuration (week 3)
- 23.18 `@nestjs/config`
- 23.19 PostgreSQL with Prisma
- 31.19 Prisma in NestJS
- 23.20 Global prefix and versioning
- 23.21 Swagger and OpenAPI
- 23.22 Logging
- 23.23 **Project:** BloodBridge donors module

### Module 4: Production (week 4)
- 24.2 Password hashing with argon2 and bcrypt
- 24.3 to 24.7 JWT, Passport, refresh tokens, roles and `@CurrentUser()`
- 24.8 Ownership checks and IDOR
- 24.9 File uploads
- 24.10 to 24.14 Emails, scheduled tasks, BullMQ queues, Redis caching,
  rate limiting
- 24.15 to 24.19 helmet, health checks, structured logging, errors,
  environment config

### Module 5: Testing, deployment and real time (week 5)
- 24.20 Unit tests with mocked providers
- 24.21 End-to-end tests with a test database
- 24.22 Dockerising NestJS
- 24.23 Performance and the Fastify adapter
- 24.24 **Project:** one urgent blood request, end to end
- 25.1 to 25.10 WebSockets, Socket.IO and NestJS gateways
- 25.16 Scaling with the Redis adapter
- 25.20 **Project:** NOX remote lock, end to end

---

## Track 3: Next.js (with React)

**Prerequisites:** Chapter 11 (HTML), Chapter 12 (CSS), Chapter 13 (Tailwind),
Chapter 14 (JavaScript), Chapter 15 (TypeScript, especially 15.24).

**Project:** Pillpoint medicine search, and your portfolio site.

### Module 1: React basics (week 1)
- 16.1 The problem React solved
- 16.2 Creating a project
- 16.3 Components and JSX
- 16.4 Props and children
- 16.5 Lists and conditional rendering
- 16.6 Events
- 16.7 `useState`
- 16.8 How rendering really works

### Module 2: React in depth (week 2)
- 16.9 `useEffect` correctly
- 16.10 to 16.14 `useRef`, memoisation, `useReducer`, `useContext`,
  custom hooks
- 16.15 Forms
- 16.16 TanStack Query
- 16.17 State management options
- 16.18 React 19 features
- 16.19 Server Components (the concept)
- 16.20 to 16.23 Error boundaries, performance, structure, testing
- 16.24 **Project:** BloodBridge donor search

### Module 3: Next.js routing and rendering (week 3)
- 17.1 The problem Next.js solved
- 17.2 Creating a project
- 17.3 App Router file conventions
- 17.4 Routing in depth
- 17.5 Parallel and intercepting routes
- 17.6 Server and Client Components
- 17.7 Rendering strategies: SSR, SSG, ISR, CSR
- 17.8 Data fetching and caching

### Module 4: Full-stack Next.js (week 4)
- 17.9 Server Actions and forms
- 17.10 Route Handlers
- 17.11 Proxy (formerly middleware)
- 17.14 Environment variables
- 17.15 Authentication patterns
- 17.16 Connecting to a NestJS backend
- 31.20 Prisma in Next.js

### Module 5: Shipping (week 5)
- 17.12 Metadata and SEO
- 17.13 Image, font, link and script
- 17.17 `next.config.ts`
- 17.18 Project structure
- 17.19 Deploying to Vercel
- 17.20 Core Web Vitals
- 17.21 Common errors, such as hydration mismatch
- 17.22 **Project:** Pillpoint medicine search

---

## Track 4: Python

**Prerequisites:** Chapter 4 (every example there also has Python code).

**Project:** ScamShield AI backend with FastAPI.

### Module 1: The language (week 1)
- 4.1 to 4.14 Fundamentals (read the Python versions)
- 26.1 Why Python on the backend
- 26.2 Installing Python, `venv` and `uv`
- 26.3 Types and type hints
- 26.4 Collections and comprehensions
- 26.5 Functions, `*args` and `**kwargs`

### Module 2: Intermediate Python (week 2)
- 26.6 Decorators
- 26.7 Context managers
- 26.8 Classes, dataclasses and enums
- Chapter 5: OOP (Python examples), ABC and Protocol
- 26.9 Exceptions
- 26.10 Modules and packages
- 26.11 async/await and asyncio
- Chapters 6 and 7: data structures and algorithms (practise them in Python)

### Module 3: FastAPI (week 3)
- 26.12 First app
- 26.13 Path, query and body parameters
- 26.14 Pydantic v2
- 26.15 Response models and errors
- 26.16 Dependency injection with `Depends`
- 26.17 Routers and project structure
- 26.18 Async vs sync endpoints
- 26.19 SQLAlchemy 2.0 and Alembic

### Module 4: Production Python (week 4)
- 26.20 OAuth2 and JWT
- 26.21 CORS and middleware
- 26.22 Background tasks and uploads
- 26.23 OpenAPI docs
- 26.24 Testing with pytest
- 26.25 Uvicorn, workers and Docker
- 26.26 Calling the OpenAI API
- 26.27 **Project:** ScamShield AI backend
- 26.28 FastAPI vs NestJS vs Django vs Flask

---

## Track 5: Data Science, ML and AI

**Prerequisites:** Track 4.

**Project:** ScamShield AI from a TF-IDF baseline to an LLM system.

### Module 1: Tools and maths (weeks 1–2)
- 36.1 to 36.5 What AI is, its history, types of learning, roles
- 36.6 Python environment: Jupyter, NumPy, pandas, Matplotlib, Colab
- 36.7 NumPy in ten minutes
- 36.8 to 36.10 Vectors, dot product, cosine similarity, matrices
- 36.11 to 36.13 Derivatives, chain rule, gradient descent
- 36.14 Probability
- 36.15 Statistics
- 36.16 Logarithms, softmax, cross-entropy
- 36.17 **Project:** scam classifier from scratch

### Module 2: Data analysis (week 3)
- 37.1 to 37.3 The ML workflow and project setup
- 37.4 Cleaning data with pandas
- 37.5 Exploratory data analysis
- 37.6 Feature engineering
- Chapter 28: SQL aggregates, GROUP BY and window functions for analysis

### Module 3: Machine learning (weeks 4–5)
- 37.7 Train/validation/test and data leakage
- 37.8 to 37.9 Linear regression and its metrics
- 37.10 to 37.12 Classification and its metrics
- 37.13 Overfitting and regularisation
- 37.14 Cross-validation and tuning
- 37.15 Imbalanced data
- 37.16 scikit-learn pipelines
- 37.17 k-means and PCA
- 37.18 **Project:** scam SMS classifier
- 37.19 to 37.21 Saving, serving with FastAPI, combining with an LLM

### Module 4: Deep learning (week 6)
- 38.1 to 38.9 Neurons, activations, loss, backpropagation, optimisers,
  normalisation, dropout
- 38.10 to 38.15 PyTorch: tensors, autograd, `nn.Module`, DataLoader, training
- 38.16 to 38.19 CNNs, LSTMs, embeddings, transfer learning
- 38.20 to 38.22 GPUs, frameworks, training tips
- 38.23 **Project:** scam-message network

### Module 5: LLMs (week 7)
- Chapter 39: tokenisation, attention, transformers, a mini GPT, how LLMs are
  trained, sampling, hallucination, Hugging Face, Ollama
- Chapter 40: prompt engineering, OpenAI API, structured output, tools,
  streaming, security, ScamShield end to end

### Module 6: RAG and agents (weeks 8–9)
- Chapter 41: embeddings, pgvector, the RAG pipeline, hybrid search,
  evaluation, Pillpoint medicine assistant
- Chapter 42: agent loops, memory, MCP, guardrails, human approval,
  BloodBridge support agent

### Module 7: Production AI and career (week 10)
- Chapter 43: fine-tuning, LoRA/QLoRA, evaluation, LLMOps, serving, cost
- Chapter 44: AI tools, freelancing and your roadmap

---

## Gaps in the book for these tracks

These topics are not covered in enough depth for a full course yet:

| Track | Missing or thin |
|---|---|
| Python | File I/O and `pathlib`, `logging`, `itertools`/`functools`, packaging a library for PyPI, scripting and CLIs |
| Data Science | Data visualisation in depth (Matplotlib, Seaborn, Plotly), statistics beyond the basics (hypothesis tests, A/B test maths, confidence intervals), Polars, working with time series, dashboards (Streamlit) |
| Node.js | GraphQL, ORMs other than Prisma (Drizzle in code), monorepos for Node services |
| Next.js | Internationalisation (Urdu/English, right-to-left), a full shadcn/ui walkthrough |
