# Chapter 43: Fine-Tuning, Evaluation and Deploying AI Systems

In Chapters 40 to 42 you built AI features by calling models: you wrote prompts, added retrieval with RAG and gave models tools. That is how most AI products start, and many never need more. But sooner or later a client asks harder questions. "Can it answer in our exact format every time?" "Can we run it on our own server so customer data never leaves?" "Why did it get worse after last Tuesday's prompt change?" "How much will this cost at 100,000 users a month?" None of these questions is answered by a better prompt. They are answered by fine-tuning, evaluation and deployment engineering.

This chapter is about the part of AI engineering that happens after the demo works. You will learn when changing the model's weights (fine-tuning) is worth the effort, how to do it cheaply with LoRA and QLoRA on a free Colab GPU, and how to prepare the dataset that decides whether fine-tuning succeeds. Then you will learn the skill that separates hobby projects from products: **evaluation**. You will build evaluation sets, use one model to grade another, write regression tests for prompts that run in CI, and compare versions with A/B tests.

The last third of the chapter is about running AI in production. You will serve models with FastAPI, vLLM and Ollama, cut latency and cost with caching, batching and quantisation, track experiments with MLflow, monitor drift, and secure the whole system against prompt injection and data leakage. We finish by shipping ScamShield AI v2, a fine-tuned scam classifier with an evaluation suite, a monitored API and a production checklist.

**What you will learn in this chapter**

- How to choose between prompting, RAG and fine-tuning, with a decision table
- What fine-tuning actually changes inside a model: SFT, preference tuning and distillation
- Full fine-tuning vs parameter-efficient fine-tuning (PEFT), LoRA and QLoRA, with the maths
- How to prepare a fine-tuning dataset: formats, quality, size, splits and cleaning
- Hosted fine-tuning APIs (including the state of the OpenAI fine-tuning platform)
- Fine-tuning an open model with Hugging Face `transformers`, `peft` and `trl` on Colab
- Distillation: teaching a small, cheap model to copy a large one
- Evaluating LLM systems: eval sets, metrics, LLM-as-judge, human evaluation and A/B tests
- Regression tests for prompts that run in GitHub Actions
- MLOps and LLMOps: experiment tracking, model registry, versioning and drift monitoring
- Serving models with FastAPI, vLLM, TGI, Ollama and serverless GPUs
- Latency and cost optimisation: caching, batching, quantisation, smaller models
- Responsible AI, regulation overview and AI security
- A complete production checklist for shipping an AI feature

> **Analogy:** Think of a large language model as a newly hired, very well-read graduate. **Prompting** is giving her clear instructions for today's task. **RAG** is handing her the right folder of company documents before she answers. **Fine-tuning** is sending her on a two-week training course, so that she changes how she works by habit. **Evaluation** is her performance review, with a fixed set of test cases so that you can compare this month to last month. **Deployment** is giving her a desk, a phone line and a work schedule so that customers can actually reach her. We will come back to this new hire throughout the chapter.

## 43.1 Prompting vs RAG vs fine-tuning

Before you touch a training script, you must answer one question: what is actually wrong with the current system? The three main ways to improve an LLM application fix different problems.

### Three levers, three problems

| Lever | What it changes | Fixes | Does not fix |
|---|---|---|---|
| **Prompt engineering** | The instructions and examples sent with each request | Unclear task, wrong tone, missing format rules | Missing knowledge, very long prompts, consistent style at scale |
| **RAG** (Chapter 41) | The facts placed in the context window at request time | Missing or private knowledge, freshness, citations | How the model reasons, formats or behaves |
| **Fine-tuning** | The model's weights, permanently | Consistent behaviour, format, style, narrow skills, cost and latency (smaller model) | New facts that change often, missing knowledge in general |

> **Key idea:** RAG changes what the model **knows** at the moment of answering. Fine-tuning changes how the model **behaves** by default. If the model gives wrong facts, reach for RAG. If it gives the right facts in the wrong way, reach for prompting first and fine-tuning second.

> **Difference:** **RAG vs fine-tuning.** RAG adds knowledge at request time by retrieving documents; updating knowledge means updating the index, which takes seconds. Fine-tuning bakes behaviour into weights through training; updating means another training run, which takes minutes to hours and costs money. Fine-tuning is a poor way to teach facts, because models memorise facts from a small dataset unreliably and you cannot cite or delete them. Use RAG for "what", fine-tuning for "how", and often both together.

### The order professionals follow

Teams that ship AI products almost always climb the same ladder, one step at a time, measuring at each step.

```text
          start here
              │
              ▼
   ┌─────────────────────────┐
   │ 1. Better prompt        │  hours, almost free
   │    clear rules, format, │
   │    few-shot examples    │
   └───────────┬─────────────┘
               │ still failing? measure first
               ▼
   ┌─────────────────────────┐
   │ 2. RAG / tools          │  days, low running cost
   │    give it the facts    │
   └───────────┬─────────────┘
               │ facts fine, behaviour wrong?
               ▼
   ┌─────────────────────────┐
   │ 3. Fine-tune            │  days to weeks, needs data
   │    change the habits    │
   └───────────┬─────────────┘
               │ need it cheaper or faster?
               ▼
   ┌─────────────────────────┐
   │ 4. Distil to a small    │  needs an eval set and
   │    model and self-host  │  serving infrastructure
   └─────────────────────────┘
```

Each step is more expensive and harder to undo than the one before it. Each step also needs a way to measure whether it helped, which is why evaluation (sections 43.8 to 43.10) is not optional.

### Decision table

| Situation | Best first choice | Why |
|---|---|---|
| Answers must quote the latest Pillpoint stock levels | RAG or a tool call | Data changes every hour |
| ScamShield must return exactly `{verdict, confidence, reasons}` | Structured outputs (Chapter 40) | The API enforces the JSON schema; no training needed |
| ScamShield must label Roman Urdu scam texts the way your human reviewers do | Fine-tuning | A narrow classification habit learned from labelled examples |
| A support bot must speak in the client's brand voice in every reply | Prompt first, fine-tune if the prompt grows huge | Style is a behaviour |
| The prompt has 40 few-shot examples and costs too much per call | Fine-tuning | The examples move into the weights; the prompt shrinks |
| You need the same quality at a tenth of the price | Distillation into a smaller model | Small models are cheap once trained |
| Customer data must never leave your servers | Self-hosted open model (plus RAG or fine-tuning) | Privacy requirement, not a quality requirement |
| The model does not know your company's policies | RAG | Knowledge problem |
| The model refuses or ignores instructions in a niche domain | Prompting, then fine-tuning | Behaviour problem |

> **Common mistake:** Fine-tuning a model on your company's documents so that it "knows" them. It usually learns the writing style of the documents and some fragments of content, then confidently invents the rest. You also cannot update one fact without retraining. The fix is RAG for documents, and fine-tuning only for behaviour, using question-and-answer examples that show the behaviour you want.

> **Real-world example:** In ScamShield AI, the first version used a prompt with eight examples of scam and safe messages. It worked in English but mislabelled many Roman Urdu messages ("Aap ka JazzCash account band ho gaya hai, foran is link par click karein"). A longer prompt helped a little and doubled the cost. Fine-tuning on 1,500 labelled messages from real users fixed the Roman Urdu problem and let the team drop the eight examples from every request. Retrieval was never needed, because the task is judgement, not knowledge.

> **In one line:** Prompt for instructions, RAG for knowledge, fine-tuning for habits, and measure before you climb to the next step.

## 43.2 What fine-tuning actually changes

### From pre-training to your model

Recall from Chapter 39 (NLP, Transformers and Large Language Models) how a modern chat model is made.

```text
 Stage 1: PRE-TRAINING              Stage 2: POST-TRAINING
 trillions of tokens of text        thousands to millions of examples
 task: predict the next token       task: follow instructions, be safe
        │                                   │
        ▼                                   ▼
   ┌──────────┐   instruction tuning  ┌───────────┐  preference tuning
   │  BASE    │ ────────────────────► │ INSTRUCT  │ ─────────────────►
   │  model   │      (SFT)            │  model    │  (RLHF / DPO)
   └──────────┘                       └─────┬─────┘
                                            │ Stage 3: YOUR fine-tune
                                            ▼  hundreds to thousands
                                      ┌───────────┐  of your examples
                                      │  YOUR     │
                                      │  model    │
                                      └───────────┘
```

**Fine-tuning** means continuing to train an already trained model on a smaller, task-specific dataset. The model starts with everything it learned in pre-training and post-training. You only nudge its weights so that, for inputs like yours, it produces outputs like yours.

> **The problem it solved:** Before about 2018, most NLP models were trained from scratch for every task: one model for sentiment, another for spam, another for translation. Each needed a large labelled dataset and a lot of compute. Work such as ULMFiT (Jeremy Howard and Sebastian Ruder, 2018) and BERT (Google, 2018) showed that a model pre-trained on general text could be fine-tuned for a new task with far less data. This idea, called **transfer learning** (Chapter 38), became the standard way to build NLP systems. When models grew to billions of parameters, even fine-tuning became too expensive for most teams, which led to the parameter-efficient methods in section 43.3.

### Kinds of fine-tuning

| Method | Training data | What the model learns | Typical use |
|---|---|---|---|
| **Supervised fine-tuning (SFT)** | Input and ideal output pairs | Copy the ideal outputs | Classification, extraction, format, style, tone |
| **Preference tuning (DPO, RLHF)** | Input, a preferred output and a rejected output | Prefer one kind of answer over another | Making answers more helpful, shorter, safer |
| **Reinforcement fine-tuning (RFT)** | Inputs and a grader that scores outputs | Get high scores from the grader | Reasoning tasks with checkable answers |
| **Continued pre-training** | Large amounts of raw domain text | The vocabulary and patterns of a domain | Medical or legal language, a low-resource language |
| **Distillation** | Outputs of a large "teacher" model | Imitate the teacher | Making a small, cheap model as good on one task |

**SFT** is what most people mean by fine-tuning, and it is what you will do in this chapter. The loss is the same next-token cross-entropy you met in Chapter 36: for every token of the ideal answer, the model is penalised by how little probability it gave to that token.

**DPO** (Direct Preference Optimisation, introduced by Rafailov and colleagues in 2023) trains on pairs of answers. Instead of saying "this is the answer", you say "this answer is better than that one". It reached results close to RLHF without training a separate reward model, so it became popular for open models.

> **Difference:** **SFT vs DPO.** SFT shows the model one correct answer per input and teaches it to copy that answer. DPO shows two answers per input and teaches it which one people prefer. Use SFT when you can write the ideal output (a label, a JSON object, a well-formatted reply). Use DPO when "ideal" is hard to write but easy to judge, such as "this explanation is clearer than that one". In practice teams usually run SFT first and DPO on top.

### What fine-tuning cannot do

- It cannot reliably add new facts. Use RAG.
- It cannot make a small model as generally capable as a large one. It can make it as good **on your narrow task**.
- It cannot fix a task you cannot describe with examples. If your human reviewers disagree on labels, the model learns the disagreement.
- It can make things worse. Training on a narrow dataset can make a model forget general skills or safety behaviour. This is called **catastrophic forgetting**.

> **Warning:** Fine-tuning can weaken a model's safety training, even when your data looks harmless. Researchers have shown that a small amount of fine-tuning can undo refusals that took the provider months to build. Always run your safety and abuse tests (section 43.15) on the fine-tuned model, not only on the base model.

> **In one line:** Fine-tuning continues training a pre-trained model on your examples so that its default behaviour matches your task.

## 43.3 Full fine-tuning, PEFT, LoRA and QLoRA

### Full fine-tuning and why it is expensive

In **full fine-tuning** every weight in the model is updated. That sounds simple, but the memory bill is large. During training with the Adam optimiser (Chapter 38), the GPU must hold, for every parameter:

| Item | Bytes per parameter (typical mixed precision) |
|---|---|
| The weight itself (16-bit) | 2 |
| The gradient (16-bit) | 2 |
| Adam first moment (32-bit) | 4 |
| Adam second moment (32-bit) | 4 |
| A 32-bit master copy of the weight | 4 |
| **Total, before activations** | **about 16** |

For a 7-billion-parameter model, that is roughly 7 × 10⁹ × 16 bytes ≈ 112 GB, before you even count activations. That needs several data-centre GPUs. You also end up with a full 14 GB copy of the model for every task you fine-tune.

```python
# Quick memory estimate for full fine-tuning (rule of thumb only)
def full_finetune_gb(params_billions: float, bytes_per_param: int = 16) -> float:
    return params_billions * 1e9 * bytes_per_param / 1e9   # bytes -> GB

for size in [0.5, 1.5, 7, 70]:
    print(f"{size:>5}B params -> ~{full_finetune_gb(size):,.0f} GB of GPU memory")
# 0.5B -> ~8 GB, 1.5B -> ~24 GB, 7B -> ~112 GB, 70B -> ~1,120 GB
```

### Parameter-efficient fine-tuning (PEFT)

**Parameter-efficient fine-tuning (PEFT)** freezes almost all the original weights and trains only a small number of new or selected parameters. The frozen weights need no gradients and no optimiser state, so memory drops sharply. The result of training is a small file, often a few megabytes, that you load on top of the unchanged base model.

> **The problem it solved:** By 2021, models had grown so large that full fine-tuning was out of reach for almost everyone outside big labs, and storing one full copy per task was wasteful. Several PEFT methods appeared, including adapters (small layers inserted into the network) and prompt tuning (learned "virtual tokens"). The method that won was **LoRA**, Low-Rank Adaptation, published by Edward Hu and colleagues at Microsoft in 2021. In 2023, Tim Dettmers and colleagues published **QLoRA**, which combined LoRA with 4-bit quantisation and made it possible to fine-tune large models on a single GPU.

> **Analogy:** Back to the new hire. Full fine-tuning is rewriting her whole education. LoRA is giving her a slim notebook of corrections she keeps next to her. Her original knowledge is untouched; for your tasks she checks the notebook. You can give different notebooks to different clients and swap them in seconds.

### How LoRA works

A transformer layer contains large weight matrices, for example the attention projection `W` with shape `d × d`, where `d` might be 4,096. Fine-tuning would learn an update `ΔW` of the same shape, and the new weight would be `W + ΔW`.

The LoRA authors observed that useful updates are usually **low-rank**: they can be written, approximately, as the product of two thin matrices. So instead of learning `ΔW` directly, LoRA learns `B` (shape `d × r`) and `A` (shape `r × d`), where the **rank** `r` is small, such as 8 or 16.

```text
 Normal layer:      y = W x

 LoRA layer:        y = W x  +  (alpha / r) · B A x
                        │              │
                    frozen         trainable
                   (d × d)     B: d × r,  A: r × d

             x ──────┬──────────────► [ W  (frozen) ] ──────┐
                     │                                      ▼
                     └──► [ A ] ──► [ B ] ──► × alpha/r ──► (+) ──► y
                         r × d     d × r
```

Count the parameters for `d = 4096` and `r = 8`:

- Full update `ΔW`: 4,096 × 4,096 ≈ 16.8 million parameters.
- LoRA: 4,096 × 8 + 8 × 4,096 = 65,536 parameters, about 0.4 % of that.

`B` starts at zero, so at step 0 the LoRA path adds nothing and the model behaves exactly like the base model. Training then grows `B` and `A` only as far as the data demands.

```python
import numpy as np

d, r, alpha = 4096, 8, 16
rng = np.random.default_rng(0)

W = rng.normal(size=(d, d)).astype(np.float32)          # frozen base weight
A = rng.normal(scale=0.01, size=(r, d)).astype(np.float32)  # trainable, small random
B = np.zeros((d, r), dtype=np.float32)                   # trainable, starts at zero

x = rng.normal(size=(d,)).astype(np.float32)

y_base = W @ x
y_lora = W @ x + (alpha / r) * (B @ (A @ x))   # compute A x first: cheap
print(np.allclose(y_base, y_lora))             # True: B = 0 means no change at start

print("full update params:", d * d)            # 16,777,216
print("LoRA params:       ", d * r + r * d)    # 65,536
```

After training, you can either keep the adapter separate (to swap adapters per customer) or **merge** it into the base weights (`W_new = W + (alpha/r)·B·A`) so that inference has no extra cost.

### The LoRA settings you will choose

| Setting | Meaning | Common starting value |
|---|---|---|
| `r` (rank) | Width of the thin matrices; capacity of the adapter | 8 to 16 for classification and style; 32 to 64 for harder tasks |
| `lora_alpha` | Scaling factor; the update is multiplied by `alpha / r` | Often `2 × r` |
| `lora_dropout` | Dropout on the LoRA path during training | 0.05 |
| `target_modules` | Which weight matrices get adapters | Attention projections (`q_proj`, `k_proj`, `v_proj`, `o_proj`), often also the MLP (`gate_proj`, `up_proj`, `down_proj`); `"all-linear"` in PEFT targets every linear layer |
| Learning rate | Step size for the adapter weights | About `1e-4` to `2e-4`, higher than full fine-tuning |

> **Tip:** Applying LoRA to all linear layers, not only attention, usually gives better results for a small extra cost. In PEFT, `target_modules="all-linear"` does this without you having to know each model's layer names.

### QLoRA: LoRA on a 4-bit model

LoRA removes the optimiser cost for the frozen weights, but the frozen weights themselves still sit in GPU memory. For a 7B model in 16-bit, that is 14 GB. **QLoRA** loads the frozen base model in **4-bit** precision (about 3.5 GB for 7B), while the small LoRA matrices are trained in 16-bit. Gradients flow through the 4-bit weights, which are temporarily converted to 16-bit for each calculation.

QLoRA introduced three tricks:

- **NF4** (4-bit NormalFloat): a 4-bit number format designed for weights that follow a bell-shaped (normal) distribution.
- **Double quantisation**: the scaling constants used for quantisation are themselves quantised, saving a little more memory.
- **Paged optimisers**: optimiser state can move to CPU memory when the GPU runs short, avoiding out-of-memory crashes.

| Method | Trainable params (7B model) | Approx. GPU memory to train 7B | Output |
|---|---|---|---|
| Full fine-tuning | 7 billion | 100+ GB (several GPUs) | A full new model |
| LoRA (16-bit base) | 10 to 40 million | about 16 to 24 GB | Adapter file (tens of MB) |
| QLoRA (4-bit base) | 10 to 40 million | about 6 to 10 GB | Adapter file (tens of MB) |

These numbers are rough. Real memory use depends on sequence length, batch size and whether you use gradient checkpointing.

> **Difference:** **LoRA vs QLoRA.** Both train the same small adapter matrices. LoRA keeps the frozen base model in 16-bit; QLoRA keeps it in 4-bit. QLoRA uses much less memory and is a little slower, and its quality is usually close to LoRA. Use QLoRA when GPU memory is your limit (free Colab, a gaming GPU). Use LoRA when you have enough memory and want maximum speed.

> **Difference:** **Full fine-tuning vs PEFT.** Full fine-tuning updates every weight, can reach slightly higher quality on large datasets, needs a lot of hardware and produces a full model copy per task. PEFT updates under 1 % of weights, runs on one GPU, produces small swappable adapters and keeps the base model intact, which also reduces catastrophic forgetting. For almost every application team, PEFT is the right default.

> **Common mistake:** Using a very high rank (`r = 256`) "for more power" on a dataset of 500 examples. The adapter then has enough capacity to memorise the training set, and validation loss rises after the first epoch. Start with `r = 8` or `16`, and only increase it if validation results improve.

> **In one line:** LoRA trains two thin matrices beside each frozen weight matrix, and QLoRA does the same on a 4-bit model, so a single small GPU can fine-tune billions of parameters.

