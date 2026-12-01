# Modern languages and frameworks: full outline

Status of every modern language and framework for *Kernel to Cortex*.
Only tools in active, mainstream use today are listed. Older or fading tools
(for example jQuery, AngularJS, Create React App, Ruby on Rails, R, plain C)
are left out on purpose.

**Legend**

| Mark | Meaning |
|---|---|
| ✅ | Taught in the book (chapter or section given) |
| 🟡 | Only mentioned or compared; not taught |
| ❌ | Not in the book yet |
| ➜ | Planned chapter number |

---

## 1. JavaScript and TypeScript

| Area | Tool | Status | Where |
|---|---|---|---|
| Language | JavaScript | ✅ | Ch 14 |
| Language | TypeScript | ✅ | Ch 15 |
| Frontend | React | ✅ | Ch 16 |
| Frontend | Next.js | ✅ | Ch 17 |
| Frontend | Vue + Nuxt | 🟡 | ➜ Ch 57 |
| Frontend | Angular | 🟡 | ➜ Ch 57 |
| Frontend | Svelte + SvelteKit | 🟡 | ➜ Ch 57 |
| Frontend | Astro | 🟡 | ➜ Ch 57 |
| Styling | Tailwind CSS | ✅ | Ch 13 |
| Styling | shadcn/ui, Radix | ✅ | Ch 13 |
| State/data | TanStack Query | ✅ | 16.16 |
| State/data | Zustand, Redux Toolkit | ✅ | 16.17 |
| Forms/validation | React Hook Form, Zod | ✅ | 16.15, 15.23 |
| Runtime | Node.js | ✅ | Ch 22 |
| Runtime | Bun, Deno | 🟡 | ➜ Ch 58 |
| Backend | Express | ✅ | Ch 22 |
| Backend | NestJS | ✅ | Ch 23, 24 |
| Backend | Fastify | 🟡 | 22.24 (comparison), ➜ Ch 58 |
| Backend | Hono | ❌ | ➜ Ch 58 |
| API style | REST + OpenAPI | ✅ | 23.21 |
| API style | GraphQL | 🟡 | ➜ Ch 58 |
| API style | tRPC | ❌ | ➜ Ch 58 |
| Real time | Socket.IO, WebSockets, SSE | ✅ | Ch 25, 40.10 |
| ORM | Prisma | ✅ | Ch 31 |
| ORM | Drizzle | 🟡 | 31.2 (comparison), ➜ Ch 58 |
| Mobile | React Native + Expo | 🟡 | ➜ Ch 58 |
| Desktop | Electron, Tauri | 🟡 | ➜ Ch 58 |
| Testing | Vitest, Jest, Playwright, Testing Library | ✅ | Ch 10, 16.23, 24.20 |
| Build tools | Vite, esbuild, SWC, Turbopack | ✅ | 14.31 |
| AI | OpenAI SDK, Vercel AI SDK | ✅ | Ch 40 |

## 2. Python

| Area | Tool | Status | Where |
|---|---|---|---|
| Language | Python | ✅ | Ch 4, 26.1–26.11 |
| Tooling | uv, Ruff, pytest, Pydantic | ✅ | Ch 26 |
| Backend | FastAPI | ✅ | Ch 26 |
| Backend | Django + Django REST Framework | 🟡 | 26.28 (comparison), ➜ Ch 59 |
| Backend | Flask | 🟡 | 26.28 (comparison), ➜ Ch 59 |
| Database | SQLAlchemy 2.0, Alembic | ✅ | 26.19 |
| Data | NumPy | ✅ | Ch 36 |
| Data | pandas | ✅ | 37.4–37.5, more in ➜ Ch 44 |
| Data | Polars, DuckDB | 🟡 | ➜ Ch 44 |
| Charts | Matplotlib | 🟡 | ➜ Ch 44 |
| Charts | Seaborn, Plotly | ❌ | ➜ Ch 44 |
| Dashboards | Streamlit | 🟡 | ➜ Ch 44 |
| Notebooks | Jupyter, Google Colab | ✅ | 36.6 |
| ML | scikit-learn | ✅ | Ch 37 |
| ML | XGBoost, LightGBM | 🟡 | 37.12, more in ➜ Ch 45 |
| Deep learning | PyTorch | ✅ | Ch 38 |
| Deep learning | TensorFlow + Keras, JAX | 🟡 | 38.21 (comparison), ➜ Ch 45 |
| LLMs | Hugging Face transformers, datasets | ✅ | Ch 39 |
| LLMs | Ollama, llama.cpp | ✅ | 39.17 |
| LLMs | OpenAI SDK, Anthropic, Gemini | ✅ | Ch 40 |
| RAG | pgvector, Chroma | ✅ | Ch 41 |
| RAG/agents | LangChain, LlamaIndex, LangGraph | 🟡 | 41.15, 42.12, code in ➜ Ch 45 |
| Agents | OpenAI Agents SDK, MCP | ✅ | Ch 42 |
| Fine-tuning | PEFT, TRL, LoRA/QLoRA | ✅ | Ch 43 |
| Serving | vLLM, TGI | ✅ | 43.12 |
| Tracking | MLflow, Weights & Biases | ✅ | 43.11 |
| Computer vision | OpenCV, YOLO | ❌ | ➜ Ch 45 |
| Generative | GANs, diffusion models | ❌ | ➜ Ch 45 |
| RL | Reinforcement learning, Gymnasium | ❌ | ➜ Ch 45 |

## 3. Dart

| Area | Tool | Status | Where |
|---|---|---|---|
| Language | Dart | ✅ | Ch 18 |
| Mobile/web/desktop | Flutter | ✅ | Ch 19–21 |
| State | Riverpod | ✅ | Ch 20 |
| State | Bloc | 🟡 | Ch 20 (comparison) |
| Navigation | GoRouter | ✅ | Ch 20 |
| Networking | Dio | ✅ | Ch 20 |
| Backend services | Firebase (Auth, FCM, Firestore, Crashlytics) | ✅ | Ch 21 |
| Code generation | freezed, json_serializable | ✅ | Ch 18, 20 |

## 4. Databases and SQL

| Tool | Status | Where |
|---|---|---|
| SQL | ✅ | Ch 28 |
| PostgreSQL | ✅ | Ch 28, 29 |
| MySQL | ✅ | Ch 29 |
| MongoDB | ✅ | Ch 30 |
| Redis | ✅ | 24.12–24.13, 25.16 |
| SQLite | 🟡 | 20 (mobile storage) |
| Supabase, Neon | 🟡 | 29 (managed PostgreSQL) |
| pgvector and vector databases | ✅ | Ch 41 |
| Prisma, Drizzle | ✅ / 🟡 | Ch 31 |

## 5. DevOps

| Tool | Status | Where |
|---|---|---|
| Git, GitHub | ✅ | Ch 32 |
| Docker, Docker Compose | ✅ | Ch 33 |
| GitHub Actions | ✅ | Ch 34 |
| Vercel, Railway, VPS, Nginx | ✅ | Ch 35 |
| AWS, GCP, Azure (overview) | ✅ | Ch 35 |
| Kubernetes | 🟡 | 33 (overview) |

---

## 6. New languages (not in the book yet)

Each one gets its own full chapter, basic to advanced, with its main frameworks.

| ➜ Ch | Language | Frameworks and tools in the chapter | Used for |
|---|---|---|---|
| 60 | Java | Spring Boot, Spring Security, Spring Data JPA (Hibernate), Maven/Gradle, JUnit | Bank and enterprise backends |
| 61 | Kotlin | Coroutines, Jetpack Compose (Android), Ktor, Kotlin Multiplatform / Compose Multiplatform | Android apps, backends |
| 62 | Swift | SwiftUI, Swift concurrency, SwiftData, Swift Package Manager, Vapor | iPhone, iPad and Mac apps |
| 63 | C# | .NET, ASP.NET Core (Web API, minimal APIs), Entity Framework Core, Blazor, .NET MAUI, Unity | Enterprise backends, games, Windows |
| 64 | Go | Standard `net/http`, Gin, Echo, Fiber, sqlc, GORM, goroutines and channels | Cloud services, DevOps tools, microservices |
| 65 | Rust | Cargo, ownership and borrowing, Tokio, Axum, Actix Web, Serde, SQLx, Tauri | Fast and safe systems, CLIs, WebAssembly |
| 66 | Modern C++ (C++20/23) | CMake, smart pointers, STL, Qt, Unreal Engine (overview) | Games, browsers, high-performance code |
| 67 | PHP | Modern PHP 8, Composer, Laravel, Symfony (overview) | Websites, WordPress, SaaS backends |

---

## 7. Updated plan for Parts VIII–XI

This replaces the earlier plan. Chapters 1–43 do not change.

| Part | Ch | Title |
|---|---|---|
| VIII: Data Science and AI | 44 | Data Science and Statistics: pandas, Polars, DuckDB, Matplotlib, Seaborn, Plotly, Streamlit, hypothesis tests, A/B tests, time series |
| | 45 | AI, ML and DL from A to Z: every algorithm in order, XGBoost/LightGBM, TensorFlow/Keras, computer vision (OpenCV, YOLO), GANs, diffusion, reinforcement learning, recommenders, LangChain/LlamaIndex/LangGraph in code |
| IX: Revision Notes | 46–56 | JavaScript, TypeScript, Python, Dart, SQL, Databases, Data Structures, Algorithms, Node.js and Express, NestJS, React and Next.js |
| X: Modern Languages and Frameworks | 57 | More frontend frameworks: Vue + Nuxt, Angular, Svelte + SvelteKit, Astro |
| | 58 | JavaScript beyond Node and React: Bun, Deno, Hono, Fastify, GraphQL, tRPC, Drizzle, React Native + Expo, Electron and Tauri |
| | 59 | Python web frameworks: Django + DRF, Flask |
| | 60–67 | Java, Kotlin, Swift, C#, Go, Rust, Modern C++, PHP (table above) |
| XI: Closing | 68 | AI Tools for Engineers and Your Roadmap (moved from Ch 44) |
| Appendix A | | A–Z dictionary of every term in the book |
