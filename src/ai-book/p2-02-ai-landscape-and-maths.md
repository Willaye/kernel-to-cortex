# Chapter 2: The AI Landscape and the Maths You Need

Until now this book has been about building software where you write the rules. A NestJS guard checks a role, a Prisma query filters donors within 10 km, a Flutter widget shows a red badge when an alert arrives. Every behaviour comes from an `if` statement that a person wrote. Artificial intelligence changes that. Instead of writing the rules, you give a program examples and let it find the rules itself. ScamShield AI is the clearest case in your own work: nobody can write an `if` statement for every scam message in Urdu and English, but a model that has seen millions of messages can spot the pattern.

Many developers jump straight to calling the OpenAI API and stop there. That works for a demo. It stops working the first time a client asks why the model is wrong, why the bill tripled, whether you should fine-tune, or why your similarity search returns nonsense. To answer those questions you need two things: a clear map of the field (what the words mean, where the ideas came from, who does what job) and a small, solid core of maths. The good news is that the maths is much smaller than people fear. Vectors, matrices, a little calculus, a little probability and one or two functions such as softmax and the logarithm cover almost everything in the next eight chapters.

This chapter opens Part II. We start with history and vocabulary, set up a Python environment for AI work, and then build every mathematical idea from zero with NumPy code you can run. We finish by training a tiny scam classifier from scratch using nothing but the maths in this chapter.

**What you will learn in this chapter**

- What AI, machine learning, deep learning, generative AI and large language models are, and how they nest inside each other
- The history of AI from Alan Turing to today's frontier models, and why each era rose and fell
- The four main types of learning: supervised, unsupervised, self-supervised and reinforcement
- The roles in the field (data scientist, ML engineer, AI engineer, research scientist, MLOps engineer) and what an AI engineer actually does all day
- Setting up a Python environment for AI: uv, conda, Jupyter, NumPy, pandas, Matplotlib, GPUs and Google Colab
- Vectors, matrices, the dot product and matrix multiplication, with NumPy
- Norms, distance and cosine similarity, the maths behind embeddings and search
- Derivatives, gradients and the chain rule, explained without heavy notation
- Gradient descent: how every model learns
- Probability: distributions, conditional probability and Bayes' theorem
- Statistics: mean, variance and standard deviation
- Logarithms, softmax and cross-entropy, the three functions behind every classifier and every LLM
- A complete tiny classifier built from scratch with only NumPy

> **Analogy:** Think of a model as a new trainee at a pharmacy counter. A traditional program is a trainee with a thick rule book: "if the customer says X, do Y". A machine learning model is a trainee who has watched thousands of real customers and learned the patterns by feel. The maths in this chapter is the trainee's brain: vectors are how she remembers things, matrices are how she combines them, gradients are how she notices she was wrong, and gradient descent is how she improves a little after every mistake. We will come back to this trainee throughout the chapter.

## 2.1 What "AI" actually means

The word "AI" is used for everything from a spam filter to a chatbot to a self-driving car. In engineering conversations you need more precise words.

### The nested circles

The terms form a set of circles, each inside the previous one.

```text
+-------------------------------------------------------------+
| ARTIFICIAL INTELLIGENCE                                     |
| Any technique that makes a machine act "intelligently".     |
| Includes hand-written rules, search, planning, logic.       |
|                                                             |
|   +-----------------------------------------------------+   |
|   | MACHINE LEARNING                                    |   |
|   | The machine learns rules from data instead of       |   |
|   | being told them. Linear regression, decision trees. |   |
|   |                                                     |   |
|   |   +---------------------------------------------+   |   |
|   |   | DEEP LEARNING                               |   |   |
|   |   | Machine learning with many-layered neural   |   |   |
|   |   | networks. Images, speech, text.             |   |   |
|   |   |                                             |   |   |
|   |   |   +-------------------------------------+   |   |   |
|   |   |   | GENERATIVE AI                       |   |   |   |
|   |   |   | Deep models that create new text,   |   |   |   |
|   |   |   | images, audio or code.              |   |   |   |
|   |   |   |                                     |   |   |   |
|   |   |   |   +-----------------------------+   |   |   |   |
|   |   |   |   | LARGE LANGUAGE MODELS       |   |   |   |   |
|   |   |   |   | Generative models of text:  |   |   |   |   |
|   |   |   |   | GPT, Claude, Gemini, Llama  |   |   |   |   |
|   |   |   |   +-----------------------------+   |   |   |   |
|   |   |   +-------------------------------------+   |   |   |
|   |   +---------------------------------------------+   |   |
|   +-----------------------------------------------------+   |
+-------------------------------------------------------------+
```

| Term | Simple definition | Example in your world |
|---|---|---|
| **Artificial intelligence (AI)** | The broad goal of making machines do tasks that seem to need human intelligence | A route planner, a chess engine, ScamShield AI |
| **Machine learning (ML)** | A subset of AI where the program learns patterns from examples (data) instead of following hand-written rules | A model that predicts whether a BloodBridge donor will respond, trained on past responses |
| **Deep learning (DL)** | A subset of ML that uses neural networks with many layers | Recognising text in a screenshot of a scam message |
| **Generative AI** | Deep learning models that produce new content rather than only labels or numbers | Writing an explanation of why a message is a scam |
| **Large language model (LLM)** | A very large neural network trained on huge amounts of text to predict the next piece of text | GPT, Claude, Gemini, Llama |

> **Difference:** **AI vs machine learning.** AI is the goal (intelligent behaviour); machine learning is one way of reaching it (learning from data). A NOX rule "send an alert if a device leaves its zone" is a tiny piece of rule-based AI with no learning at all. A model that learns from months of GPS traces which movements are *unusual* is machine learning. All machine learning is AI, but not all AI is machine learning.

> **Difference:** **machine learning vs deep learning.** Classic machine learning (linear regression, decision trees, random forests) usually works on tables of numbers that a person has prepared, called **features**, such as "message length" or "number of links". Deep learning uses neural networks that learn their own features from raw data such as pixels or characters. Deep learning needs much more data and computing power, but wins on images, audio and text. For a small table of pharmacy sales, classic ML is often better and cheaper.

> **Difference:** **generative AI vs discriminative (predictive) AI.** A **discriminative** model answers "which one?": scam or not scam, donor will reply or not, price next week. A **generative** model answers "make one": write a reply, draw an image, produce code. ScamShield AI uses both ideas: a verdict (discriminative) and a written explanation in Urdu or English (generative).

### Three ways to build an "intelligent" feature

```text
1. RULES (classic programming)
   Data + Rules  --->  [ program ]  --->  Answers
   You write the rules.

2. MACHINE LEARNING (training)
   Data + Answers  --->  [ training ]  --->  Rules (a model)
   The computer finds the rules.

3. USING THE MODEL (inference)
   New data + Model  --->  [ inference ]  --->  Answers
```

The middle box is the big idea of the whole field. In normal programming, you supply rules. In machine learning, you supply examples with the correct answers, and the training process produces the rules for you, stored as a large collection of numbers called **parameters** or **weights**.

> **Key idea:** A trained model is just a function with a very large number of adjustable numbers inside it. Training means choosing those numbers so that the function's outputs match the examples. Everything else in this part of the book is detail on top of that sentence.

### Model, training and inference

Three words appear on every page from here on.

- A **model** is the function with its learned numbers. Physically, it is a file of weights plus code that knows how to use them.
- **Training** is the process of finding good weights from data. It is slow and expensive, and usually done once (or occasionally).
- **Inference** is using a trained model to get an answer for new input. It happens every time a user sends a message to ScamShield AI.

> **Difference:** **training vs inference.** Training is like a student studying for months; inference is the student answering one exam question in a few seconds. Training needs large datasets, many GPUs and hours or weeks. Inference needs one input and, for small models, can run on a phone. When you call the OpenAI API, you are only doing inference; OpenAI did the training.

> **Common mistake:** Saying "the model learns from my users" when you call an LLM API. By default, calling an API does not change the model's weights at all. The model is frozen; it only *appears* to remember because you send the earlier conversation again with every request. Real learning from your data needs training or fine-tuning (Chapter 9, Fine-Tuning, Evaluation and Deploying AI Systems), or retrieval (Chapter 7, Embeddings, Vector Databases and RAG).

> **In one line:** AI is the goal, machine learning learns rules from data, deep learning does it with many-layered neural networks, generative AI creates new content, and LLMs are generative models of text.

> **Looking ahead:** Most companies are already building AI features by calling or adapting a foundation model instead of training their own from zero, and that trend is likely to continue. Expect more of these models to run in smaller versions on laptops and phones, and expect the line between "a normal app" and "an AI app" to fade. That does not make the inner circles of the diagram less important. When a model gives a strange answer, the people who understand training, data and loss are the ones who can find out why. What to learn now: the vocabulary and maths of this chapter, so that model choices and evaluation results make sense to you instead of feeling like magic.

## 2.2 A short history of AI

You do not need to memorise dates to build AI systems. You do need the story, because the same pattern repeats: big promises, a hard limit, disappointment, then a new idea plus more data and computing power that breaks through. Knowing the story keeps you calm when the next hype wave arrives. This section is the short version. Chapter 12 (The History of AI, from Logic Machines to AI Agents) tells the full story, with the people, the papers and Python rebuilds of famous systems.

### The timeline at a glance

```text
1950  Turing: "Computing Machinery and Intelligence"
1956  Dartmouth workshop: the name "artificial intelligence"
1958  Rosenblatt's perceptron: the first learning neuron
1959  Arthur Samuel uses the phrase "machine learning"
1966  ELIZA chatbot
1969  "Perceptrons" book shows limits of single-layer networks
1970s FIRST AI WINTER: funding cut, promises not met
1980s Expert systems boom in business
1986  Backpropagation popularised for multi-layer networks
late
1980s SECOND AI WINTER: expert systems too costly to maintain
1990s Statistical machine learning: SVMs, decision trees
1997  IBM Deep Blue beats Garry Kasparov at chess
2009  ImageNet dataset
2012  AlexNet wins ImageNet: the deep learning era begins
2013  word2vec: words as vectors
2014  GANs: networks that generate images
2016  AlphaGo beats Lee Sedol at Go
2017  "Attention Is All You Need": the transformer
2018  BERT and GPT-1
2020  GPT-3 shows abilities appear with scale
2022  ChatGPT: AI reaches the general public
2023+ Frontier models: multimodal, reasoning, agents, open weights
```

### 1950: Turing asks the question

> **The problem it solved:** Before 1950 there was no clear way even to talk about whether a machine could think. The British mathematician **Alan Turing**, who had already described the theoretical "Turing machine" and helped break wartime codes, published the paper "Computing Machinery and Intelligence" in 1950. Instead of arguing about the word "think", he proposed a practical test, the **imitation game**, now called the **Turing test**: if a person chatting by text cannot reliably tell the machine from a human, the machine should be called intelligent. The paper turned a philosophical question into an engineering goal.

The Turing test is no longer used as a serious measure, because modern chatbots can pass casual versions of it while still making basic mistakes. Its lasting value is the idea that intelligence can be judged by behaviour.

### 1956: Dartmouth and symbolic AI

In the summer of 1956, **John McCarthy**, **Marvin Minsky**, **Claude Shannon** and **Nathaniel Rochester** organised a workshop at Dartmouth College in the United States. Their proposal introduced the phrase **"artificial intelligence"** and claimed that every feature of intelligence could, in principle, be described precisely enough for a machine to simulate it. This event is usually called the birth of AI as a field.

The first generation of AI was **symbolic AI**, also called "good old-fashioned AI" (GOFAI). The idea: intelligence is the manipulation of symbols with logical rules. Programs proved maths theorems, solved puzzles and planned moves by searching through possibilities.

```text
Symbolic AI in one picture

  Facts:   bird(tweety).  penguin(pingu).  penguin(X) -> bird(X)
  Rules:   bird(X) AND NOT penguin(X) -> can_fly(X)
  Query:   can_fly(pingu)?
  Answer:  No   (derived by logic, no data, no learning)
```

**ELIZA** (1966), written by Joseph Weizenbaum at MIT, was an early chatbot that imitated a therapist using simple pattern-matching rules. People became emotionally attached to it even though it understood nothing, an effect that is still visible with modern chatbots.

### 1958: the perceptron, a different path

At almost the same time, a second school of thought appeared. **Frank Rosenblatt** built the **perceptron** in 1958: a simple artificial neuron that adds up weighted inputs and fires if the total passes a threshold. The important part: it *learned* its weights from examples. This is the ancestor of every neural network today, and you will build one in Chapter 4 (Deep Learning and Neural Networks).

In 1959 **Arthur Samuel**, who built a checkers program at IBM that improved by playing against itself, used the phrase **machine learning** for "the ability to learn without being explicitly programmed".

In 1969 Minsky and Seymour Papert published the book *Perceptrons*, which proved that a single-layer perceptron cannot learn some very simple patterns, such as XOR ("one or the other, but not both"). Multi-layer networks could solve it, but nobody had a good way to train them yet. Interest in neural networks dropped sharply.

### The first AI winter

An **AI winter** is a period when funding and interest collapse because results did not match promises. Early researchers had predicted human-level AI within a generation. Instead, programs worked on toy problems and failed on real ones: language translation was poor, and the number of possibilities to search exploded on bigger problems. In the UK, the 1973 **Lighthill report** criticised the field, and government funding in the UK and US was cut. The 1970s became the first AI winter.

### The 1980s: expert systems

> **The problem it solved:** Businesses wanted the knowledge of their best specialists available all the time. **Expert systems** captured that knowledge as hundreds or thousands of `IF ... THEN ...` rules written together with human experts. A well-known example was XCON at Digital Equipment Corporation, which configured computer orders. For a few years expert systems were a large industry, and companies built special hardware ("Lisp machines") to run them.

```text
An expert-system rule (illustration)

IF   patient has fever
AND  patient has stiff neck
THEN suspect meningitis  (confidence 0.7)
```

Expert systems had a fatal weakness: every rule was written by hand. They were expensive to build, hard to update, and they broke on any case the rule writers had not imagined. When cheaper desktop computers arrived and the special hardware market collapsed in the late 1980s, the **second AI winter** began.

> **Real-world example:** Imagine building ScamShield AI as an expert system. You would write rules such as "IF the message contains 'prize' AND a link THEN scam". Scammers would change one word ("inaam" in Roman Urdu, a different link shortener) and your rule would miss it. Next week you would write a hundred more rules, and they would start to contradict each other. This is exactly why expert systems lost to learning from data.

> **From the past:** In 1982 Japan's Ministry of International Trade and Industry (MITI) launched the **Fifth Generation Computer Systems** project, a ten-year national programme. Its plan was to build parallel computers that ran logic programs at high speed, as a base for machines that could reason and hold conversations. The project alarmed other countries, and the United States and the United Kingdom started their own large AI research programmes in response. By the early 1990s it had produced interesting hardware and research, but nothing close to its promised intelligent machines, and it was wound down. The lesson for you: a bet on one approach (here, symbolic logic) can fail even with a national budget behind it. Judge AI plans by what the method can already do on real data, not by the size of the announcement.

### Backpropagation and the statistical turn

In 1986 **David Rumelhart, Geoffrey Hinton and Ronald Williams** published a paper that popularised **backpropagation**, an efficient way to train multi-layer neural networks using the chain rule from calculus (section 2.12). This solved the XOR problem in practice. However, computers were still too slow and datasets too small for big networks.

Through the 1990s and 2000s, the field moved towards **statistical machine learning**: methods with solid maths behind them, such as support vector machines, decision trees, random forests and Bayesian methods. Spam filters, credit scoring and recommendation systems quietly used these methods. In 1997 IBM's **Deep Blue** beat world chess champion Garry Kasparov, mostly using fast search and hand-tuned evaluation, not learning.

### 2012: the deep learning explosion

> **The problem it solved:** Computers were bad at seeing. Recognising whether a photo contains a cat, a car or a pill bottle needed hand-designed image features, and accuracy had plateaued. Fei-Fei Li's team built **ImageNet**, a dataset of millions of labelled images, and ran a yearly competition. In 2012 **AlexNet**, a deep convolutional neural network by **Alex Krizhevsky, Ilya Sutskever and Geoffrey Hinton**, won by a very large margin. It was trained on **GPUs** (graphics cards), which turned out to be perfect for the matrix maths that neural networks need.

Three things came together in 2012, and the same three still drive progress:

```text
        +-----------+
        |   DATA    |   ImageNet, then the whole web
        +-----+-----+
              |
              v
+-----------+   +-----------+
|  COMPUTE  |-->|  MODELS   |   GPUs  -->  deep neural networks
+-----------+   +-----------+
              |
              v
        +-----------+
        | ALGORITHMS|   better training tricks: ReLU, dropout,
        +-----------+   better optimisers, later: transformers
```

After AlexNet, deep learning won one field after another: speech recognition, translation, and games. **word2vec** (2013, Tomas Mikolov and colleagues at Google) showed that words could be represented as vectors where similar words sit close together, an idea you will use for search in Chapter 7. **GANs** (generative adversarial networks, 2014, Ian Goodfellow and colleagues) generated realistic images. In 2016 DeepMind's **AlphaGo** beat Lee Sedol at Go, a game long thought too complex for computers.

### 2017: the transformer

Language was still hard. The networks of the time, **recurrent neural networks** (RNNs) and LSTMs, read text one word at a time, which was slow to train and bad at remembering the start of long sentences.

> **The problem it solved:** In 2017 a team at Google published **"Attention Is All You Need"** (Vaswani and colleagues). It introduced the **transformer**, a network that looks at all the words in a sentence at once and learns which words should pay attention to which others. Because it processes words in parallel, it trains far faster on GPUs, and it handles long-range meaning much better. Almost every modern language model, and many image and audio models, is a transformer. Chapter 5 (NLP, Transformers and Large Language Models) explains it in depth.

### 2018 to 2022: GPT and ChatGPT

OpenAI's **GPT** ("Generative Pre-trained Transformer") models were trained on a simple task: given some text, predict the next piece. **GPT-1** (2018), **GPT-2** (2019) and **GPT-3** (2020) were each much larger than the one before. Google's **BERT** (2018) used the transformer to *understand* text and improved search. GPT-3 showed something surprising: with enough scale, a model trained only to predict the next word could translate, summarise, answer questions and write code when simply asked, with a few examples in the prompt.

On **30 November 2022** OpenAI released **ChatGPT**, a GPT model further trained to follow instructions and hold a conversation, using human feedback. It reached an enormous number of users within weeks and made AI a topic for every company, government and family. For developers, the important change was that powerful models became available through a simple HTTP API.

### Today: frontier models

The most capable models at any moment are called **frontier models**. Since 2023 the field has moved quickly in a few clear directions:

- **Closed models** offered through APIs: OpenAI's GPT family, Anthropic's Claude family and Google's Gemini family.
- **Open-weight models** whose weights you can download and run yourself: Meta's Llama, Mistral, Alibaba's Qwen, DeepSeek and Google's Gemma.
- **Multimodal** models that take text, images and audio as input, and sometimes produce them as output. This is how ScamShield AI can read a screenshot.
- **Reasoning** models that spend extra computation "thinking" step by step before answering, which helps in maths, code and planning.
- **Agents**: models that call tools, read results and act in loops (Chapter 8, AI Agents and Tool Use).
- **Small models** that run on laptops and phones.

> **Note:** Model names and rankings change every few months, so this book does not quote benchmark scores. The skills in Part II, such as prompting, retrieval, evaluation and cost control, stay useful no matter which model is on top.

> **Key idea:** Every breakthrough in AI history came from the same recipe: more data, more compute, and an algorithm that can use both. Every winter came from promises that ran ahead of that recipe.

| Era | Main idea | Why it rose | Why it hit limits |
|---|---|---|---|
| Symbolic AI (1956 to 1970s) | Logic and search over symbols | Elegant, worked on puzzles | Real world too messy, search exploded |
| Expert systems (1980s) | Hand-written expert rules | Business value in narrow areas | Costly to build and maintain, brittle |
| Statistical ML (1990s to 2000s) | Learn patterns from data with solid maths | More data, better theory | Needed hand-made features |
| Deep learning (2012 onward) | Neural networks learn their own features | GPUs plus big datasets | Needs lots of labelled data |
| Transformers and LLMs (2017 onward) | Attention, pre-training on huge text | Scales with data and compute | Cost, hallucinations, evaluation |

> **In one line:** AI moved from hand-written logic to learning from data, and the modern era is deep neural networks, especially transformers, trained on huge datasets with GPUs.

## 2.3 How machines learn: the four types of learning

Machine learning methods are grouped by **what kind of feedback** the model gets during training.

### Supervised learning

In **supervised learning**, every training example comes with the correct answer, called a **label**. The model learns to map inputs to labels.

```text
Input (features)                               Label
-------------------------------------------    ---------
"You won Rs 50,000! Claim at bit.ly/xyz"   ->  scam
"Ammi, I will reach home by 8"             ->  not scam
"Your account is blocked, send your PIN"   ->  scam
```

There are two main kinds:

- **Classification**: the label is a category. Scam or not scam; donor blood group; which pill is in a photo.
- **Regression**: the label is a number. Tomorrow's stock of paracetamol at a pharmacy; a NOX device's battery life in hours.

> **Difference:** **classification vs regression.** Classification predicts a *category* from a fixed set ("scam", "safe"); regression predicts a *continuous number* (42.7 hours). A useful test: if averaging two answers makes sense (40 hours and 50 hours average to 45), it is regression. Averaging "scam" and "safe" makes no sense, so it is classification.

Supervised learning is the most common type in industry. Its main cost is labels: somebody has to mark thousands of messages as scam or safe.

### Unsupervised learning

In **unsupervised learning**, there are no labels. The model finds structure on its own.

- **Clustering**: group similar items. Group Pillpoint pharmacies by what they sell; group NOX devices by movement pattern.
- **Dimensionality reduction**: squeeze many numbers into a few while keeping the shape of the data, often to plot it.
- **Anomaly detection**: find items that do not fit. A NOX device moving at 300 km/h is probably a GPS error.

### Self-supervised learning

**Self-supervised learning** creates labels automatically from the data itself. Hide part of the data and train the model to predict it.

```text
Original text:  "Please donate blood at the city hospital today"

Training pairs created automatically:
  "Please"                                 -> "donate"
  "Please donate"                          -> "blood"
  "Please donate blood"                    -> "at"
  "Please donate blood at the city"        -> "hospital"
```

No human labelled anything, yet every sentence on the internet becomes thousands of training examples. This is how LLMs are **pre-trained**: next-token prediction on huge amounts of text.

> **Difference:** **unsupervised vs self-supervised learning.** Both use data with no human labels. Unsupervised learning looks for structure such as groups or outliers, and has no "right answer" to check against. Self-supervised learning manufactures a right answer from the data (the hidden next word, the masked patch of an image) and then trains exactly like supervised learning. Self-supervised learning is what made LLMs possible, because it turns the whole web into labelled data for free.

### Reinforcement learning

In **reinforcement learning** (RL), an **agent** takes **actions** in an **environment** and receives **rewards** or penalties. It learns a strategy, called a **policy**, that earns the most reward over time.

```text
        action
  +-------------------+
  |                   v
+-------+       +-------------+
| AGENT |       | ENVIRONMENT |
+-------+       +-------------+
  ^                   |
  +-------------------+
    new state + reward
```

AlphaGo improved by playing millions of games against itself, getting a reward for winning. For LLMs, RL is used after pre-training: **RLHF** (reinforcement learning from human feedback) trains a model to prefer answers that people rated as helpful and safe. ChatGPT's conversational behaviour came largely from this step.

> **Difference:** **supervised vs reinforcement learning.** In supervised learning the model is told the right answer for every example. In reinforcement learning it is only told how good its *result* was, often much later ("you won the game"), and must work out which actions caused that. Supervised learning is like a teacher marking every answer; RL is like learning a game where you only see the final score.

| Type | Feedback | Typical task | Example in your projects |
|---|---|---|---|
| Supervised | Correct label for every example | Classify, predict a number | Scam vs safe SMS in ScamShield AI |
| Unsupervised | None | Group, compress, find outliers | Cluster pharmacies in Pillpoint |
| Self-supervised | Labels made from the data | Pre-train language and image models | How GPT models learned language |
| Reinforcement | Reward after actions | Games, robots, aligning chatbots | RLHF behind the chat models you call |

> **Note:** Real systems mix types. A modern LLM is pre-trained with self-supervised learning, then instruction-tuned with supervised learning, then aligned with reinforcement learning. A practical ScamShield AI pipeline might use an LLM (self-supervised), a small supervised classifier as a cheap first filter, and clustering to find new scam campaigns.

> **In one line:** Supervised learning learns from labelled answers, unsupervised finds structure without labels, self-supervised makes its own labels from raw data, and reinforcement learning learns from rewards.

> **From the past:** In December 2016 researchers at **OpenAI** published a blog post called "Faulty Reward Functions in the Wild". They had trained a reinforcement learning agent to play **CoastRunners**, a boat racing game, and rewarded it for the points it scored. The agent found a small lagoon where it could circle forever, hitting the same targets again and again while crashing and catching fire, and it scored more than players who actually finished the race. It never learned to race, because the reward never asked for that. The lesson for you: a learning system optimises exactly what you measure, not what you meant. Whenever you write a reward, a loss or an evaluation metric, ask how a lazy but clever system could score well without doing the real job.

## 2.4 The roles in AI

Job titles in AI are used loosely, and two companies can mean different things by the same title. The work itself falls into a few clear kinds, though.

```text
     RESEARCH                                            PRODUCT
  (new methods)                                     (features users touch)
       |                                                   |
       v                                                   v
+--------------+  +---------------+  +-------------+  +-------------+
|   Research   |  |     Data      |  |     ML      |  |     AI      |
|  scientist   |  |   scientist   |  |  engineer   |  |  engineer   |
+--------------+  +---------------+  +-------------+  +-------------+
  invents new       finds insight     trains and       builds apps on
  architectures     in data, builds   ships models,    top of models:
  and training      first models,     pipelines,       prompts, RAG,
  methods           analysis          serving          agents, evals
                         \               |               /
                          \              |              /
                           +-------------------------+
                           |     MLOps / platform    |
                           |  infra, deployment,     |
                           |  monitoring, GPUs, CI   |
                           +-------------------------+
```

| Role | Main question they answer | Daily tools | Typical output |
|---|---|---|---|
| **Research scientist** | "Can we invent a better method?" | PyTorch, JAX, maths, papers, large GPU clusters | Papers, new architectures, new training recipes |
| **Data scientist** | "What does the data tell us, and can we predict it?" | SQL, pandas, Jupyter, scikit-learn, charts | Analyses, dashboards, prototype models, A/B test results |
| **ML engineer** | "How do we train this model reliably and serve it at scale?" | PyTorch, scikit-learn, feature stores, Docker, cloud ML platforms | Production training pipelines and model services |
| **AI engineer** | "How do we build a useful product on top of foundation models?" | LLM APIs, Python/TypeScript, vector databases, eval tools, FastAPI, Next.js | Chatbots, RAG systems, agents, AI features in apps |
| **MLOps engineer** | "How do we deploy, version and monitor models safely?" | Kubernetes, CI/CD, MLflow, monitoring, GPU infrastructure | Platforms that other teams use to ship models |

> **Difference:** **data scientist vs ML engineer.** A data scientist is closer to the business question: she explores data, tests ideas in notebooks and explains results to managers. An ML engineer is closer to software engineering: he turns a promising model into a reliable, tested, monitored service. In small companies one person often does both.

> **Difference:** **ML engineer vs AI engineer.** An ML engineer usually trains models, often from the company's own data, and cares about training pipelines and model accuracy. An AI engineer usually *uses* large pre-trained models (often through an API) and cares about prompts, retrieval, tool calling, evaluation, latency, cost and the user experience. The ML engineer builds the engine; the AI engineer builds the car around it. The AI engineer role grew quickly after 2022, when strong models became available as APIs.

> **Difference:** **research scientist vs engineer.** A research scientist's success is a new idea that works better than the previous best, usually published. An engineer's success is a system that works reliably for users today. Researchers need deep maths and usually a PhD; engineers need strong software skills plus enough maths to understand and debug what they use.

> **Real-world example:** Picture a company building a national version of ScamShield AI. A data scientist analyses 200,000 reported messages and finds that most scams in one month were fake parcel-delivery messages. An ML engineer trains a small, fast classifier to filter obvious cases on the server. An AI engineer builds the FastAPI endpoint that sends uncertain cases to an LLM with a carefully designed prompt, returns a structured verdict and an Urdu explanation, and measures accuracy on a test set. An MLOps engineer sets up deployment, GPU hosting for the classifier and alerts when accuracy drops. You, as a full-stack developer, are already closest to the AI engineer.

> **In one line:** Researchers invent methods, data scientists find insight, ML engineers ship models, AI engineers build products on foundation models, and MLOps keeps it all running.

> **Looking ahead:** The AI engineer role grew quickly once good models became available through APIs, and job adverts now often mix it with ordinary full-stack work. Expect the boundaries between these roles to keep blurring, with more software engineers expected to add AI features as a normal part of their job. Expect the rarer and better-paid skill to be judging quality: building evaluation sets, reading failures and deciding when a model is good enough to ship. Titles will keep changing, but that skill stays useful in every version of the role. What to learn now: strong software basics plus the habit of measuring a model on real examples before trusting it.

## 2.5 What an AI engineer actually does

The AI engineer role fits your current skills best, because most of the work is software engineering around a model.

### A typical feature, step by step

```text
1. Understand the problem
   "Users forward suspicious SMS. Tell them if it is a scam and why."

2. Choose an approach
   Rules?  Classic ML?  LLM prompt?  LLM + retrieval?  Fine-tune?

3. Build an evaluation set FIRST
   200 real messages with correct labels, in Urdu and English

4. Prototype
   A prompt or a small model in a notebook. Measure on the eval set.

5. Engineer it
   FastAPI endpoint, structured output, retries, timeouts, caching,
   logging, rate limits, API keys on the server only

6. Integrate
   Flutter app  -->  NestJS or FastAPI  -->  model  -->  response

7. Ship and monitor
   Track accuracy, latency, cost per request, user reports

8. Improve
   Better prompts, retrieval, a smaller model, fine-tuning
```

### The skills mix

| Skill area | What it means in practice | Where in this book |
|---|---|---|
| Software engineering | APIs, databases, testing, deployment, security | Volume 1, Parts I to VI |
| Python for AI | NumPy, pandas, notebooks, FastAPI | Chapter 1, this chapter |
| ML fundamentals | Training, evaluation, overfitting, metrics | Chapter 3 |
| Deep learning | Neural networks, PyTorch, embeddings | Chapter 4 |
| LLMs | How transformers work, tokens, sampling, limits | Chapter 5 |
| Prompting and APIs | Prompts, structured outputs, tool calling, streaming | Chapter 6 |
| Retrieval | Embeddings, vector databases, RAG | Chapter 7 |
| Agents | Tool use, loops, guardrails | Chapter 8 |
| Evaluation and production | Eval sets, fine-tuning, MLOps, cost | Chapter 9 |

> **Common mistake:** Skipping the evaluation set. Many developers try a prompt on five messages, see good answers and ship. Then the model fails on real Urdu messages written in Roman script, and nobody knows whether a new prompt is better or worse. Build a labelled test set before you tune anything. Without one, every change is a guess.

> **Common mistake:** Believing you must master all the maths before you start. You do not need to derive backpropagation by hand to build a RAG system. You do need to *understand* what a vector, a dot product, a probability and a loss are, so that you can read documentation, choose settings and debug. That is exactly the level of this chapter.

> **Tip:** Start every AI feature by asking "could a simple rule or a classic model do this?" Rules are free, instant and explainable. If 70% of scam messages contain a known bad link, check the link list first and send only the rest to an LLM. Good AI engineers use the most expensive tool only where it earns its cost.

> **In one line:** An AI engineer is a software engineer who chooses the right model, measures it honestly and wraps it in reliable, safe, affordable software.

## 2.6 A Python environment for AI work

Python is the language of AI. Nearly every research paper, model library and tutorial uses it, because of a set of fast libraries written in C, C++ and CUDA that Python simply calls. You set up Python, uv and JupyterLab in Chapter 1 (Python for AI). Here we add the AI-specific pieces.

### The core libraries

| Library | What it does | Install name |
|---|---|---|
| **NumPy** | Fast arrays and maths on them; the base of everything else | `numpy` |
| **pandas** | Tables (DataFrames): load CSVs, clean, filter, group | `pandas` |
| **Matplotlib** | Plots and charts | `matplotlib` |
| **scikit-learn** | Classic machine learning (Chapter 3) | `scikit-learn` |
| **PyTorch** | Deep learning (Chapter 4) | `torch` |
| **Jupyter** | Interactive notebooks in the browser | `jupyterlab` |

> **The problem it solved:** Plain Python is slow at maths. A Python `for` loop over a million numbers runs each step through the interpreter. **NumPy** (released in 2006 by Travis Oliphant, merging two earlier libraries) stores numbers in compact arrays and runs operations in compiled C code, often 10 to 100 times faster than a loop. Almost every AI library in Python, including pandas, scikit-learn and PyTorch, either builds on NumPy or copies its style.

### Option 1: uv (recommended)

You met **uv** in Chapter 1. It creates the project, the virtual environment and the lock file in one tool.

```bash
# create a new project folder with pyproject.toml
uv init ai-maths
cd ai-maths

# add the libraries (creates .venv and uv.lock automatically)
uv add numpy pandas matplotlib scikit-learn

# add Jupyter as a development dependency
uv add --dev jupyterlab ipykernel

# run a script inside the project's environment
uv run python main.py

# start JupyterLab in the browser
uv run jupyter lab
```

The resulting project:

```text
ai-maths/
├── .venv/              the virtual environment (never commit)
├── .python-version     which Python version uv uses
├── pyproject.toml      project name and dependencies
├── uv.lock             exact versions of everything (commit this)
├── main.py             a starter script
├── notebooks/          your .ipynb notebooks
│   └── 01-vectors.ipynb
└── data/               CSV files and datasets (often gitignored)
```

And the `pyproject.toml` that uv writes:

```ini
[project]
name = "ai-maths"
version = "0.1.0"
description = "Maths for AI, with NumPy"
readme = "README.md"
requires-python = ">=3.12"
dependencies = [
    "matplotlib>=3.9",
    "numpy>=2.0",
    "pandas>=2.2",
    "scikit-learn>=1.5",
]

[dependency-groups]
dev = [
    "ipykernel>=6.29",
    "jupyterlab>=4.2",
]
```

| Field | Meaning |
|---|---|
| `name`, `version` | The project's identity, like `name` and `version` in `package.json` |
| `requires-python` | Which Python versions the project supports |
| `dependencies` | Libraries needed to run the code, like `dependencies` in `package.json` |
| `[dependency-groups] dev` | Tools needed only while developing, like `devDependencies` |

> **Note:** The exact version numbers uv writes depend on the day you run `uv add`. Do not copy the numbers above; let uv choose them and keep `uv.lock` in Git.

### Option 2: conda

**conda** (with the lighter **Miniconda** or **Miniforge** installers) is a package and environment manager that is popular in data science. Its advantage is that it installs non-Python pieces too, such as specific CUDA libraries and C compilers.

```bash
# create and activate an environment with a chosen Python version
conda create -n ai python=3.12
conda activate ai

# install packages from the conda-forge channel
conda install -c conda-forge numpy pandas matplotlib jupyterlab

# leave the environment
conda deactivate
```

> **Difference:** **uv vs conda.** uv manages Python projects with `pyproject.toml` and the standard PyPI package index; it is very fast and feels like npm. conda manages whole environments, including non-Python libraries, from its own channels. For web-style AI engineering (FastAPI plus API calls plus scikit-learn), uv is simpler. Choose conda when a tutorial or a GPU library specifically needs it. Avoid mixing `pip`, `conda` and `uv` in the same environment, because they do not know about each other's installs.

### Jupyter notebooks

A **notebook** (`.ipynb` file) mixes code cells, their output (numbers, tables, charts) and text notes in one document. You run one cell at a time and the variables stay in memory, which is perfect for exploring data.

```text
+--------------------------------------------------------+
| [1]  import numpy as np                                |
|      x = np.array([1, 2, 3])                           |
+--------------------------------------------------------+
| [2]  x * 2                                             |
|      -> array([2, 4, 6])                               |
+--------------------------------------------------------+
| ## Notes                                               |
| Multiplying an array multiplies every element.         |
+--------------------------------------------------------+
```

| Keys (command mode) | Action |
|---|---|
| **Shift + Enter** | Run the cell and move to the next |
| **A / B** | Insert a cell above / below |
| **M / Y** | Turn the cell into Markdown / code |
| **D, D** | Delete the cell |
| **Esc / Enter** | Leave / enter edit mode |

VS Code can open `.ipynb` files directly; choose the `.venv` interpreter as the kernel.

> **Difference:** **notebook vs script.** A notebook is for exploring: try ideas, see charts, keep notes. A `.py` script is for code that must run the same way every time: a training pipeline, a FastAPI server, a test. Notebooks hide state (a cell you ran an hour ago and then deleted can still affect the variables), so move anything important into scripts and modules once it works.

> **Common mistake:** Running notebook cells out of order and trusting the result. Cell 5 might use a variable that cell 3 changed after you edited it. Before you share or trust a notebook, use "Restart kernel and run all cells". If it fails, the notebook was only working because of hidden state.

### GPUs and why they matter

A **CPU** has a few powerful cores that are good at doing different things one after another. A **GPU** (graphics processing unit) has thousands of small cores that do the *same* simple maths on many numbers at once. Neural networks are mostly huge matrix multiplications (section 2.10), which is exactly what GPUs are good at.

```text
CPU: 8 to 32 strong cores           GPU: thousands of simple cores
+----+ +----+ +----+ +----+         ................................
|core| |core| |core| |core|         ................................
+----+ +----+ +----+ +----+         ................................
good for: logic, branching,         good for: the same multiply-add
web servers, databases              on millions of numbers at once
```

NVIDIA GPUs dominate AI, because of **CUDA**, NVIDIA's platform for running general maths on its GPUs. PyTorch and other libraries use CUDA under the hood. Apple Silicon Macs have their own GPU backend (MPS) that PyTorch also supports.

```bash
# on a machine with an NVIDIA GPU and drivers installed
nvidia-smi           # shows the GPU model, memory use and running processes
```

> **Note:** You do **not** need a GPU for this chapter, for Chapter 3, or for calling LLM APIs. NumPy and scikit-learn run on the CPU. You need a GPU when training neural networks of real size (Chapter 4) or running open models locally at speed (Chapter 5).

### Google Colab

**Google Colab** is a free, hosted Jupyter notebook service that runs in your browser and can give you a GPU for a limited time. NumPy, pandas, Matplotlib, scikit-learn and PyTorch are already installed.

- Open colab.research.google.com and create a new notebook.
- Choose **Runtime, Change runtime type** and select a GPU if you need one.
- Install anything extra in a cell with `!pip install <package>`.
- Files you upload disappear when the session ends; save to Google Drive or download them.

> **Warning:** Never paste API keys directly into a notebook that you share or save to GitHub. Colab has a **Secrets** panel (the key icon) for values such as `OPENAI_API_KEY`; locally, use a `.env` file that is in `.gitignore`. A notebook's output cells can also leak data, so clear outputs before committing.

### Check your setup

Save this as `check_env.py` and run it with `uv run python check_env.py`:

```python
import platform

import numpy as np
import pandas as pd

print("Python:", platform.python_version())
print("NumPy:", np.__version__)
print("pandas:", pd.__version__)

# a tiny calculation to prove NumPy works
a = np.array([1.0, 2.0, 3.0])
print("Sum:", a.sum())  # 6.0

# optional: is a GPU visible to PyTorch? (only if torch is installed)
try:
    import torch

    print("CUDA GPU available:", torch.cuda.is_available())
except ImportError:
    print("PyTorch not installed (fine for this chapter)")
```

> **In one line:** Use uv to create a project with NumPy, pandas, Matplotlib and Jupyter; use notebooks to explore, scripts to ship, and Colab when you need a free GPU.

> **From the past:** In 2019 a team of Brazilian and American researchers led by **João Felipe Pimentel** published a large study of Jupyter notebooks shared publicly on GitHub, hundreds of thousands of them. They tried to re-run the notebooks automatically and found that most failed or gave different results from the ones saved in the file. Common causes were missing or unpinned dependencies, files that only existed on the author's computer, and cells that had been run out of order. A notebook can look finished while its saved outputs depend on a hidden order of steps nobody recorded. The lesson for you: before you share a notebook, restart the kernel and run every cell from top to bottom, and keep your dependencies in a lock file such as `uv.lock`.

## 2.7 Why the maths, and NumPy in ten minutes

Every model you will meet, from linear regression to GPT, does the same three things:

```text
1. REPRESENT   turn the input into numbers           -> vectors, matrices
2. COMPUTE     combine the numbers with weights      -> dot products,
                                                        matrix multiplication
3. LEARN       measure the error, adjust the weights -> derivatives,
                                                        gradients, loss,
                                                        probability
```

That is the whole maths syllabus of this chapter. Each idea gets a plain explanation, a picture and NumPy code. Run the code yourself in a notebook; the numbers are the explanation.

> **Analogy:** Back to the pharmacy trainee. Representing is how she writes each customer on an index card as a few numbers. Computing is how she weighs those numbers to make a guess. Learning is how she checks the real answer, sees how wrong she was, and adjusts how much each number matters. The maths sections follow exactly this order.

### Arrays: the one data structure

NumPy has one main type, the **`ndarray`** (n-dimensional array): a grid of numbers that all have the same type.

```python
import numpy as np

x = np.array([1, 2, 3])            # a 1-D array (a vector)
print(x.shape)                     # (3,)   -> 3 elements
print(x.dtype)                     # int64  -> the type of every element
print(x.ndim)                      # 1      -> number of dimensions

m = np.array([[1, 2, 3],
              [4, 5, 6]])          # a 2-D array (a matrix)
print(m.shape)                     # (2, 3) -> 2 rows, 3 columns
print(m[0])                        # [1 2 3]  first row
print(m[:, 1])                     # [2 5]    second column (":" = all rows)
print(m[1, 2])                     # 6        row 1, column 2 (0-based)
```

The **shape** is the single most useful thing to print when debugging AI code. Most errors in NumPy and PyTorch are shape errors.

### Creating arrays

```python
import numpy as np

np.zeros((2, 3))            # 2x3 matrix of 0.0
np.ones(4)                  # [1. 1. 1. 1.]
np.arange(0, 10, 2)         # [0 2 4 6 8]       like range(), but an array
np.linspace(0, 1, 5)        # [0. 0.25 0.5 0.75 1.]  5 evenly spaced values
np.eye(3)                   # 3x3 identity matrix (1s on the diagonal)

rng = np.random.default_rng(42)   # a random generator with a fixed seed
rng.normal(size=3)                # 3 numbers from a normal distribution
rng.integers(0, 10, size=5)       # 5 random integers from 0 to 9
```

> **Tip:** Always create random numbers through a generator with a fixed **seed**, such as `np.random.default_rng(42)`. The same seed gives the same "random" numbers every run, so your experiments are **reproducible**. This is the same reason the portfolio site's particle engine uses a seeded random generator.

### Vectorised operations and broadcasting

NumPy applies arithmetic to every element at once. This is called **vectorisation**.

```python
import numpy as np

m = np.array([[1, 2, 3],
              [4, 5, 6]])

m + 10                    # [[11 12 13] [14 15 16]]   10 is added to every element
m * 2                     # every element doubled
m * np.array([10, 100, 1000])
# [[  10  200 3000]
#  [  40  500 6000]]      the row [10, 100, 1000] is applied to EACH row

m.sum()                   # 21        everything
m.sum(axis=0)             # [5 7 9]   down the columns (one result per column)
m.sum(axis=1)             # [ 6 15]   across the rows  (one result per row)
m.mean()                  # 3.5
m.T                       # transpose: rows become columns, shape (3, 2)
m.reshape(3, 2)           # same 6 numbers, new shape (3, 2)
```

The third example uses **broadcasting**: when shapes differ, NumPy stretches the smaller array to match, if the trailing dimensions are equal or one of them is 1. A `(2, 3)` matrix times a `(3,)` vector works; a `(2, 3)` times a `(2,)` does not.

```text
Broadcasting (2, 3) * (3,)

  [[1, 2, 3],        [10, 100, 1000]     [[  10,  200, 3000],
   [4, 5, 6]]   *    [10, 100, 1000]  =   [  40,  500, 6000]]
                     ^ copied for each row
```

> **Difference:** **`axis=0` vs `axis=1`.** `axis=0` collapses the rows, giving one answer per **column** (for example, the average of each feature across all messages). `axis=1` collapses the columns, giving one answer per **row** (for example, the total score of each message). A memory trick: the axis you name is the one that disappears.

> **Common mistake:** Writing Python `for` loops over NumPy arrays. `total = 0; for v in arr: total += v` gives the right answer but can be a hundred times slower than `arr.sum()`. If you are looping over the numbers inside an array, there is almost always a vectorised NumPy function that does it.

> **Try it:** In a notebook, compare speed. Create `a = np.random.default_rng(0).random(1_000_000)`, then time `sum(a)` (Python's built-in) with `%timeit sum(a)` and NumPy's `%timeit a.sum()`. The difference shows why all AI code is written with arrays.

> **In one line:** NumPy arrays are grids of same-typed numbers with a shape; operations apply to every element at once, and broadcasting stretches smaller arrays to fit.

> **Looking ahead:** NumPy, PyTorch, CuPy and JAX all have arrays, but each library's arrays have been slightly different. A group called the Consortium for Python Data API Standards has published an **array API standard** so that one piece of code can work with any of them, and libraries such as SciPy and scikit-learn have started adding support. Expect more tools to accept "any array" and run the same maths on a CPU or a GPU without code changes. Expect the NumPy style of shapes, broadcasting and vectorised operations to stay the common language underneath. What to learn now: think in whole-array operations and shapes rather than Python loops, because that habit carries over to every array library.

## 2.8 Vectors: how a model sees anything

### What a vector is

A **vector** is an ordered list of numbers. That is all. `[3, 4]` is a vector with 2 numbers; we say it has **2 dimensions**. An embedding from the OpenAI API is a vector with 1,536 or more dimensions.

Vectors have two useful pictures:

```text
Picture 1: a point / arrow in space       Picture 2: a description
                                          of something by its features
  y
  4 |       * (3, 4)                      SMS message as a vector:
  3 |      /                                [ length  = 62,
  2 |     /                                   links   = 1,
  1 |    /                                    has_prize_word = 1,
  0 +---+---+---+---> x                       urgency_words  = 2 ]
    0   1   2   3                           -> [62, 1, 1, 2]
```

The second picture is the important one for AI. Anything can become a vector: a message (word counts), a NOX device reading (latitude, longitude, speed, battery), a BloodBridge donor (age, days since last donation, distance), an image (pixel brightness), a word (an embedding). Once things are vectors, the same maths works on all of them.

> **Key idea:** Machine learning only ever works on numbers. The first step of every AI system is turning the real world into vectors. Choosing *which* numbers is called **feature engineering** (Chapter 3); letting a neural network choose them is **representation learning** (Chapter 4).

### Vector arithmetic

```python
import numpy as np

a = np.array([3.0, 4.0])
b = np.array([1.0, 2.0])

a + b        # [4. 6.]   add element by element
a - b        # [2. 2.]   subtract element by element
2 * a        # [6. 8.]   scaling: same direction, twice as long
```

```text
Adding vectors: walk along a, then along b

  y
  6 |           * a + b = (4, 6)
  5 |          /
  4 |     a  */  b
  3 |       /
  2 |      /
  1 |     /
  0 +----+----+----+----> x
    0    1    2    3    4
```

A famous example from word2vec shows why vector arithmetic matters: the vector for "king", minus "man", plus "woman", lands near the vector for "queen". Meaning becomes direction.

### Length: the norm

The **norm** of a vector is its length. The usual one is the **L2 norm** (Euclidean length), which is Pythagoras' theorem:

```text
||a|| = sqrt(a1^2 + a2^2 + ... + an^2)

For a = (3, 4):  sqrt(9 + 16) = sqrt(25) = 5
```

```python
import numpy as np

a = np.array([3.0, 4.0])
np.linalg.norm(a)            # 5.0   L2 norm (straight-line length)
np.linalg.norm(a, ord=1)     # 7.0   L1 norm (|3| + |4|, "city block" length)
np.sqrt((a ** 2).sum())      # 5.0   the same L2 norm, written by hand
```

> **Difference:** **L1 norm vs L2 norm.** The **L2 norm** is the straight-line length, like a bird flying. The **L1 norm** adds the absolute values, like a taxi driving along a grid of streets. Both measure "how big" a vector is. In Chapter 3 you will see them again as **regularisation**: L2 (ridge) shrinks all weights a little, L1 (lasso) pushes some weights to exactly zero.

### Unit vectors and normalisation

A **unit vector** has length 1. Dividing a vector by its norm gives a unit vector pointing the same way. This is called **normalising** the vector.

```python
import numpy as np

a = np.array([3.0, 4.0])
unit = a / np.linalg.norm(a)     # [0.6 0.8]
np.linalg.norm(unit)             # 1.0
```

Normalising throws away the length and keeps only the direction. For text embeddings, direction carries the meaning, so many systems normalise every vector before storing it.

### Distance between two vectors

The **Euclidean distance** between two points is the norm of their difference:

```python
import numpy as np

u = np.array([1.0, 2.0, 3.0])
v = np.array([2.0, 4.0, 6.0])
np.linalg.norm(u - v)            # 3.7416...  the straight-line distance
```

> **Real-world example:** In BloodBridge you find donors within 10 km of a hospital. On a small area, latitude and longitude form a 2-D vector, and distance is a norm. (For real Earth distances you use the haversine formula or PostGIS, because the Earth is curved, as Volume 1, Chapter 29 explains.) The 10 km search and a semantic search over messages are the same idea: find the vectors closest to a query vector.

> **In one line:** A vector is a list of numbers describing something; its norm is its length, and the distance between two vectors is the norm of their difference.

## 2.9 The dot product and cosine similarity

The dot product is the single most important operation in AI. A neuron is a dot product. Attention in a transformer is dot products. Semantic search is dot products.

### Computing it

The **dot product** of two vectors of the same length is: multiply matching elements, then add everything up.

```text
a = [ 3,  4]
b = [ 1,  2]
     |    |
     3*1 + 4*2  =  3 + 8  =  11
```

```python
import numpy as np

a = np.array([3.0, 4.0])
b = np.array([1.0, 2.0])

np.dot(a, b)          # 11.0
a @ b                 # 11.0   the @ operator means "matrix/dot product"
(a * b).sum()         # 11.0   the definition, written out
```

### What it means: a weighted score

Think of one vector as **features** and the other as **weights** (how much each feature matters). The dot product is the weighted score.

```python
import numpy as np

# features of one SMS: [has_link, has_prize_word, asks_for_pin, from_contact]
message = np.array([1.0, 1.0, 0.0, 0.0])

# how strongly each feature points towards "scam" (learned by a model)
weights = np.array([1.5, 2.0, 3.0, -2.5])

score = message @ weights     # 1*1.5 + 1*2.0 + 0*3.0 + 0*(-2.5) = 3.5
print(score)                  # 3.5  -> a high score: probably a scam
```

The negative weight on `from_contact` means "a message from a saved contact is *less* likely to be a scam". This tiny calculation is exactly what a single artificial neuron does, and what logistic regression does before squashing the score into a probability (section 2.16).

### What it means: alignment

Geometrically, the dot product measures how much two vectors point the **same way**:

```text
a . b = ||a|| * ||b|| * cos(angle between them)

        b                         b
       /                          |               a <----- * -----> b
      /  small angle              |  90 degrees
     *-------> a                  *-------> a
  dot product: large positive   dot product: 0     dot product: negative
  "similar"                     "unrelated"        "opposite"
```

### Cosine similarity

If you divide the dot product by both lengths, you remove the effect of size and keep only the angle. That is **cosine similarity**:

```text
                      a . b
cos_sim(a, b) = -----------------
                 ||a|| * ||b||

 1.0  -> same direction (very similar)
 0.0  -> at right angles (unrelated)
-1.0  -> opposite directions
```

```python
import numpy as np


def cosine_similarity(a: np.ndarray, b: np.ndarray) -> float:
    """Return the cosine of the angle between two vectors (-1 to 1)."""
    return float(a @ b / (np.linalg.norm(a) * np.linalg.norm(b)))


u = np.array([1.0, 2.0, 3.0])
v = np.array([2.0, 4.0, 6.0])     # same direction as u, twice as long
w = np.array([-1.0, 0.5, 0.0])    # at right angles to u

print(cosine_similarity(u, v))    # 1.0  -> identical direction
print(cosine_similarity(u, w))    # 0.0  -> unrelated
```

`u` and `v` have different lengths but a cosine similarity of exactly 1, because cosine only cares about direction.

### A tiny semantic search

Real embeddings have hundreds of dimensions learned by a model. To see the idea, imagine a 4-dimensional "meaning" space where each number means something we can read: `[money, urgency, family, link]`.

```python
import numpy as np

# each message described by [money, urgency, family, link]
messages = {
    "You won a prize! Claim now at bit.ly/...": np.array([0.9, 0.8, 0.0, 0.9]),
    "Bank alert: verify your account today":   np.array([0.7, 0.9, 0.0, 0.6]),
    "Ammi, I reached home safely":             np.array([0.0, 0.2, 0.9, 0.0]),
    "Dinner at nani's house tonight?":         np.array([0.1, 0.1, 0.8, 0.0]),
}

# a new message the user forwarded: "Claim your Rs 50,000 reward, link inside"
query = np.array([0.8, 0.7, 0.1, 0.8])

# stack the vectors into one matrix: shape (4 messages, 4 dimensions)
texts = list(messages.keys())
matrix = np.stack(list(messages.values()))

# normalise every row and the query to length 1
matrix_n = matrix / np.linalg.norm(matrix, axis=1, keepdims=True)
query_n = query / np.linalg.norm(query)

# one matrix-vector product gives the cosine similarity with every message
scores = matrix_n @ query_n            # shape (4,)
order = np.argsort(-scores)            # indices from most to least similar

for i in order:
    print(f"{scores[i]:.3f}  {texts[i]}")
```

Output:

```text
0.997  You won a prize! Claim now at bit.ly/...
0.972  Bank alert: verify your account today
0.212  Dinner at nani's house tonight?
0.187  Ammi, I reached home safely
```

The forwarded message is closest to the known scams. This is the core of **semantic search** and **RAG** (Chapter 7). The only differences in production are that a model creates the vectors, they have far more dimensions, and a vector database such as pgvector finds the nearest ones quickly among millions.

> **Key idea:** After normalising vectors to length 1, the dot product *is* the cosine similarity. That is why vector databases often store normalised embeddings and use the faster dot product.

> **Difference:** **dot product vs cosine similarity vs Euclidean distance.** The **dot product** grows with both alignment and length, so long vectors score higher. **Cosine similarity** ignores length and measures only direction, from -1 to 1; it is the usual choice for text embeddings. **Euclidean distance** measures how far apart two points are; smaller means more similar. For normalised vectors all three give the same ranking. pgvector offers all three as operators (Chapter 7).

> **Common mistake:** Comparing embeddings made by two different models. A vector from one embedding model and a vector from another live in different spaces, and their cosine similarity is meaningless, even if both have the same number of dimensions. If you switch embedding models, you must re-embed every stored document.

> **Common mistake:** Treating a cosine similarity of 0.8 as "80% similar". Cosine similarity is not a percentage, and the typical range depends on the model: with some embedding models even unrelated texts score 0.7. Compare scores relative to each other (rank them) and choose any cut-off by testing on real examples.

> **In one line:** The dot product multiplies matching numbers and adds them up; divided by both lengths, it becomes cosine similarity, the standard measure of how alike two embeddings are.

> **Looking ahead:** A few years ago, searching embeddings by cosine similarity usually meant running a separate vector database. Today PostgreSQL can do it with the pgvector extension, and many other databases and search engines have added vector search too. Expect vector search to become an ordinary database feature, used next to normal filters and keyword search in the same query. You will then choose the distance metric when you create an index, and a wrong choice gives quietly worse results. What to learn now: the difference between dot product, cosine similarity and Euclidean distance, and why normalising vectors to length 1 makes the first two give the same ranking.

## 2.10 Matrices and matrix multiplication

### What a matrix is

A **matrix** is a rectangular grid of numbers with rows and columns. Its shape is written `rows x columns`.

```text
        col 0  col 1  col 2
row 0  [  1      2      3  ]
row 1  [  4      5      6  ]       shape (2, 3): 2 rows, 3 columns
```

Two common uses:

1. **A dataset**: one row per example, one column per feature. 10,000 SMS messages with 4 features each is a `(10000, 4)` matrix. pandas DataFrames turn into exactly this.
2. **A layer of weights**: a neural network layer that turns 4 input numbers into 2 output numbers stores a `(4, 2)` weight matrix.

### Matrix multiplication

To multiply matrix `A` by matrix `B`, each element of the result is the **dot product of a row of A with a column of B**.

```text
      A (3x2)         B (2x3)                A @ B (3x3)
   [ 1  2 ]      [  7   8   9 ]       [ 1*7+2*10  1*8+2*11  1*9+2*12 ]
   [ 3  4 ]  @   [ 10  11  12 ]   =   [ 3*7+4*10  ...                ]
   [ 5  6 ]                           [ ...                          ]

                                      [ 27   30   33 ]
                                   =  [ 61   68   75 ]
                                      [ 95  106  117 ]
```

```python
import numpy as np

A = np.array([[1, 2],
              [3, 4],
              [5, 6]])            # shape (3, 2)
B = np.array([[7, 8, 9],
              [10, 11, 12]])      # shape (2, 3)

C = A @ B
print(C.shape)                    # (3, 3)
print(C)
# [[ 27  30  33]
#  [ 61  68  75]
#  [ 95 106 117]]

print(B @ A)                      # shape (2, 2): a completely different result
# [[ 76 100]
#  [103 136]]
```

### The shape rule

This rule prevents most bugs:

```text
   (m, n)  @  (n, p)   ->   (m, p)
       ^       ^
       these must match; they "cancel out"

   (3, 2)  @  (2, 3)   ->   (3, 3)    OK
   (2, 3)  @  (3, 2)   ->   (2, 2)    OK
   (3, 2)  @  (3, 2)   ->   ERROR     inner sizes 2 and 3 differ
```

```python
import numpy as np

A = np.ones((3, 2))
try:
    A @ A
except ValueError as e:
    print(e)    # matmul: Input operand 1 has a mismatch in its core dimension 0 ...
print((A @ A.T).shape)   # (3, 3)  transposing fixes the shapes
```

> **Difference:** **`*` vs `@` in NumPy.** `A * B` multiplies **element by element** and needs equal (or broadcastable) shapes. `A @ B` is **matrix multiplication**: rows times columns, and the inner sizes must match. Mixing them up is one of the most common bugs in AI code, and often it does not crash, it just gives wrong numbers.

> **Difference:** **matrix multiplication vs ordinary multiplication.** With ordinary numbers, `3 * 4` equals `4 * 3`. With matrices, `A @ B` is usually **not** equal to `B @ A`, and often only one of them is even allowed. Order matters.

### Why AI is "just" matrix multiplication

A neural network layer takes a batch of inputs, multiplies by a weight matrix and adds a **bias** vector:

```text
  outputs  =  inputs  @  weights  +  bias
  (batch, out)  (batch, in)  (in, out)   (out,)
```

```python
import numpy as np

# 2 messages, each with 3 features: [has_link, prize_words, urgency]
X = np.array([[0.9, 0.8, 0.9],
              [0.0, 0.2, 0.0]])            # shape (2, 3)

# a layer turning 3 features into 2 outputs: [scam_score, safe_score]
W = np.array([[1.0, -0.5],
              [2.0,  0.0],
              [1.5, -1.0]])                # shape (3, 2)
b = np.array([-2.0, 0.5])                  # shape (2,), broadcast to every row

out = X @ W + b                            # shape (2, 2)
print(out)
# [[ 1.85 -0.85]     message 1: scam score high, safe score low
#  [-1.6   0.5 ]]    message 2: scam score low, safe score higher
```

One line computed six dot products at once (2 messages times 2 outputs, each over 3 features). A GPT model runs layers like this with matrices of thousands of rows and columns, many times per token. This is why GPUs, which multiply matrices in parallel, made modern AI possible.

> **Real-world example:** In NOX, imagine each device sends a reading `[speed, battery, signal, minutes_since_last_ping]` every minute. With 50,000 devices, the readings for one minute form a `(50000, 4)` matrix. Scoring every device for "is this unusual?" with a small model is one matrix multiplication, which NumPy does in milliseconds. Looping over devices one by one in Python would be far slower.

### Transpose and the identity matrix

- The **transpose** `A.T` flips rows and columns: shape `(3, 2)` becomes `(2, 3)`. You will often transpose to make shapes fit.
- The **identity matrix** `np.eye(n)` has 1s on the diagonal and 0s elsewhere. Multiplying by it changes nothing, like multiplying a number by 1.

> **Common mistake:** Confusing a 1-D array of shape `(3,)` with a 2-D row `(1, 3)` or column `(3, 1)`. They hold the same numbers but broadcast differently. Adding a `(3,)` array to a `(3, 1)` array gives a `(3, 3)` result, which is almost never what you want. When in doubt, print `.shape` and use `.reshape(-1, 1)` or `.reshape(1, -1)` to be explicit. The `-1` means "work this size out for me".

> **In one line:** A matrix is a grid of numbers; matrix multiplication computes many dot products at once, needs the inner sizes to match, and is the operation that every neural network layer performs.

> **Looking ahead:** Chip makers now design hardware around one job: multiplying large matrices of low-precision numbers very fast. Recent GPUs support 8-bit number formats for this, and many new laptops and phones include a separate neural processing unit (NPU). Expect more models to run with smaller number formats, often called quantised models, so that they fit on cheaper devices and answer faster. The speed and memory of a model will keep coming down to how many matrix multiplications it does and how big the matrices are. What to learn now: be able to read the shapes of a layer and estimate how many multiplications and how much memory it needs.

## 2.11 Derivatives and gradients: which way is downhill?

Vectors and matrices let a model **compute** an answer. Calculus lets it **learn**: it tells the model which way to change each weight to make the error smaller. You need only one idea from calculus, the derivative, and its many-variable version, the gradient.

### The derivative as a slope

The **derivative** of a function at a point is how fast the output changes when you nudge the input a tiny bit. On a graph, it is the **slope** of the curve at that point.

```text
f(x) = x^2

  f(x)
   9 |                      *        at x = 3 the slope is 6:
     |                    / .        nudge x up by 0.01 and
     |                  /   .        f(x) goes up by about 0.06
   4 |           *    /     .
     |         .    /       .
   1 |     *  .   /         .        at x = 0 the slope is 0:
     |  .     . /           .        the bottom of the valley
   0 +---*----+-------------+---> x
         0    1     2       3
```

Read the slope like this:

- **Positive** derivative: the function goes **up** if you increase x.
- **Negative** derivative: the function goes **down** if you increase x.
- **Zero** derivative: you are at a flat point, often a minimum or maximum.
- The **size** of the derivative says how steep it is.

A few rules cover most of what you will see. You do not need to derive them; just recognise them.

| Function | Derivative | Note |
|---|---|---|
| `c` (a constant) | `0` | Constants do not change |
| `x` | `1` | |
| `x^2` | `2x` | |
| `x^n` | `n * x^(n-1)` | The power rule |
| `c * f(x)` | `c * f'(x)` | Constants come along |
| `f(x) + g(x)` | `f'(x) + g'(x)` | Derivatives add |
| `e^x` | `e^x` | The exponential is its own derivative |
| `ln(x)` | `1 / x` | The natural logarithm (section 2.16) |

The notation `f'(x)`, or `df/dx`, means "the derivative of f with respect to x".

### Checking a derivative with code

You can always estimate a derivative numerically: nudge the input a tiny amount `h` in both directions and see how much the output moves.

```python
def f(x: float) -> float:
    return x ** 2


def numerical_derivative(f, x: float, h: float = 1e-5) -> float:
    """Estimate the slope of f at x using a tiny step h on both sides."""
    return (f(x + h) - f(x - h)) / (2 * h)


print(numerical_derivative(f, 3.0))   # 6.000000000039306  (exact answer: 2 * 3 = 6)
print(numerical_derivative(f, 0.0))   # 0.0                (bottom of the valley)
```

This trick is called **gradient checking**. Library authors use it to test that their exact derivative formulas are right.

### Many inputs: partial derivatives and the gradient

A real model's error depends on many weights at once, not one x. A **partial derivative** asks: "if I nudge **only this one** input and keep the others fixed, how fast does the output change?" The **gradient** is the vector of all the partial derivatives, one per input.

```text
g(w0, w1) = (w0 - 3)^2 + 2 * (w1 + 1)^2

partial derivative with respect to w0:  2 * (w0 - 3)
partial derivative with respect to w1:  4 * (w1 + 1)

gradient:  grad g = [ 2 * (w0 - 3),  4 * (w1 + 1) ]

at w = (0, 0):  grad g = [ -6, 4 ]
```

```python
import numpy as np


def g(w: np.ndarray) -> float:
    """A bowl-shaped function with its lowest point at w = (3, -1)."""
    return (w[0] - 3) ** 2 + 2 * (w[1] + 1) ** 2


def grad_g(w: np.ndarray) -> np.ndarray:
    """The exact gradient of g, worked out with the rules above."""
    return np.array([2 * (w[0] - 3), 4 * (w[1] + 1)])


def numerical_gradient(f, w: np.ndarray, h: float = 1e-5) -> np.ndarray:
    """Estimate every partial derivative by nudging one input at a time."""
    grad = np.zeros_like(w)
    for i in range(len(w)):
        step = np.zeros_like(w)
        step[i] = h
        grad[i] = (f(w + step) - f(w - step)) / (2 * h)
    return grad


w = np.array([0.0, 0.0])
print(grad_g(w))                 # [-6.  4.]
print(numerical_gradient(g, w))  # [-6.  4.]  the two methods agree
```

### What the gradient tells you

The gradient is a vector that points in the direction where the function **increases fastest**. Its length says how steep that direction is. So the **negative** of the gradient points **downhill**, towards a smaller value.

```text
Looking down at the bowl g(w0, w1) from above (contour lines)

   w1
    |        .-------------.
    |      .'   .-------.   '.
    |     |    |    *    |    |      * = the minimum at (3, -1)
    |      '.   '-------'   .'
    |        '-------------'
    |                     ^
    |                     |  -gradient points towards the centre
    |   o (0, 0)  -------'   gradient at (0,0) = [-6, 4]
    +---------------------------------- w0
```

> **Key idea:** The gradient answers the only question training ever asks: "for every weight, should I make it a bit bigger or a bit smaller, and how much does it matter?" A positive partial derivative means "decrease this weight"; a negative one means "increase it".

> **Analogy:** You are on a foggy hillside at night and want to reach the valley. You cannot see the valley, but you can feel the slope under your feet. The gradient is the slope you feel. You step the opposite way, feel again, and step again. This is our pharmacy trainee too: after each mistake she does not know the perfect rule, only which direction to adjust.

> **Difference:** **derivative vs gradient.** A **derivative** is one number: the slope of a function of one input. A **gradient** is a vector of partial derivatives, one for each input of a function with many inputs. A model with 7 billion weights has a gradient with 7 billion numbers.

> **In one line:** A derivative is the slope of a function; the gradient collects the slopes for every input into one vector that points uphill, so its negative points downhill.

## 2.12 The chain rule: how errors flow backwards

Models are built from functions inside functions: a layer feeds a layer feeds a layer feeds the loss. To know how the loss changes when you nudge a weight deep inside, you need the **chain rule**.

### The rule in words

If `y` depends on `u`, and `u` depends on `x`, then:

```text
  how much y changes      how much y changes      how much u changes
  when x changes      =   when u changes      *   when x changes

        dy/dx          =        dy/du          *        du/dx
```

Multiply the slopes along the chain.

### A worked example

Take `y = (3x + 1)^2` at `x = 2`.

```text
Break it into simple steps:

   x  --->  u = 3x + 1  --->  y = u^2
   2          7                 49

Local slopes:
   du/dx = 3          (u = 3x + 1)
   dy/du = 2u = 14    (y = u^2, at u = 7)

Chain rule:
   dy/dx = dy/du * du/dx = 14 * 3 = 42
```

```python
def numerical_derivative(f, x: float, h: float = 1e-5) -> float:
    return (f(x + h) - f(x - h)) / (2 * h)


x = 2.0
u = 3 * x + 1          # forward step 1: u = 7
y = u ** 2             # forward step 2: y = 49

dy_du = 2 * u          # local slope of step 2: 14
du_dx = 3              # local slope of step 1: 3
print(dy_du * du_dx)   # 42.0  chain rule

print(numerical_derivative(lambda t: (3 * t + 1) ** 2, 2.0))   # 42.0000000009
```

### Why it matters: backpropagation

A neural network is a long chain. The **forward pass** computes the output from the input, step by step. The **backward pass** starts at the loss and multiplies local slopes backwards through every step, giving the gradient for every weight. This is **backpropagation**, the 1986 idea from section 2.2.

```text
FORWARD PASS (compute the answer)

  input --> [layer 1] --> [layer 2] --> [layer 3] --> prediction --> LOSS

BACKWARD PASS (compute the gradients with the chain rule)

  input <-- [layer 1] <-- [layer 2] <-- [layer 3] <-- prediction <-- LOSS
             dL/dW1        dL/dW2        dL/dW3        dL/dpred

  each arrow multiplies by that step's local slope
```

> **Note:** You will never write backpropagation by hand in real work. PyTorch's **autograd** records every operation in the forward pass and applies the chain rule automatically when you call `loss.backward()` (Chapter 4). Knowing the chain rule explains why problems such as **vanishing gradients** happen: multiply many small slopes together (say 0.1 twenty times) and the gradient reaching the first layers is almost zero, so they stop learning.

> **In one line:** The chain rule multiplies local slopes along a chain of functions, and backpropagation uses it to send the error backwards through a network to every weight.

## 2.13 Gradient descent: how every model learns

Now the pieces join. To train a model:

1. Define a **loss function**: one number that measures how wrong the model is on the training data. Smaller is better.
2. Compute the **gradient** of the loss with respect to every weight.
3. Move every weight a small step **against** its gradient.
4. Repeat until the loss stops falling.

This is **gradient descent**. The size of each step is controlled by the **learning rate**.

```text
   new_weight  =  old_weight  -  learning_rate  *  gradient
```

### Gradient descent on the bowl

```python
import numpy as np


def g(w: np.ndarray) -> float:
    return (w[0] - 3) ** 2 + 2 * (w[1] + 1) ** 2


def grad_g(w: np.ndarray) -> np.ndarray:
    return np.array([2 * (w[0] - 3), 4 * (w[1] + 1)])


w = np.array([0.0, 0.0])     # starting guess
lr = 0.1                     # learning rate

for step in range(51):
    if step % 10 == 0:
        print(step, np.round(w, 4), round(g(w), 6))
    w = w - lr * grad_g(w)   # the whole of gradient descent in one line
```

Output:

```text
0 [0. 0.] 11.0
10 [ 2.6779 -0.994 ] 0.103836
20 [ 2.9654 -1.    ] 0.001196
30 [ 2.9963 -1.    ] 1.4e-05
40 [ 2.9996 -1.    ] 0.0
50 [ 3. -1.] 0.0
```

Starting from `(0, 0)`, the weights walk to the true minimum `(3, -1)` without anyone telling the code where it was.

### Training a real model: fitting a line

Here is gradient descent training an actual model. A Pillpoint pharmacy records how many boxes of paracetamol are left each day after a delivery. We want a line `stock = w * day + b` that predicts the stock. The loss is the **mean squared error** (MSE): the average of the squared differences between predictions and real values.

```text
MSE = mean( (prediction - actual)^2 )

Gradients (worked out with the chain rule):
  dMSE/dw = 2 * mean( (prediction - actual) * day )
  dMSE/db = 2 * mean(  prediction - actual        )
```

```python
import numpy as np

# days since the last delivery, and paracetamol boxes left at one pharmacy
x = np.array([1.0, 2.0, 3.0, 4.0, 5.0, 6.0, 7.0, 8.0])
y = np.array([52.0, 49.0, 47.0, 41.0, 40.0, 2.0, 33.0, 30.0])

w, b = 0.0, 0.0          # start with a useless model: predict 0 for everything
lr = 0.01                # learning rate

for epoch in range(5001):
    pred = w * x + b                 # 1. predict
    err = pred - y                   # 2. how wrong is each prediction?
    loss = (err ** 2).mean()         # 3. mean squared error (one number)
    if epoch in (0, 100, 1000, 5000):
        print(f"epoch {epoch:5d}  loss {loss:9.3f}  w {w:7.3f}  b {b:7.3f}")
    dw = 2 * (err * x).mean()        # 4. gradient of the loss with respect to w
    db = 2 * err.mean()              #    gradient of the loss with respect to b
    w -= lr * dw                     # 5. step downhill
    b -= lr * db

print(f"prediction for day 10: {w * 10 + b:.1f} boxes")
```

Output:

```text
epoch     0  loss  1735.000  w   0.000  b   0.000
epoch   100  loss   272.462  w   3.272  b  19.021
epoch  1000  loss     0.762  w  -3.014  b  54.365
epoch  5000  loss     0.560  w  -3.190  b  55.357
prediction for day 10: 23.5 boxes
```

The model learned that stock starts around 55 boxes and falls by about 3.2 boxes per day. NumPy's exact least-squares fit, `np.polyfit(x, y, 1)`, gives `[-3.190, 55.357]`, the same answer. You have just trained a **linear regression** model from scratch. Chapter 3 does the same with scikit-learn in two lines, and now you know what those two lines do.

> **Real-world example:** Pillpoint could use this model to show "likely to run out in about 7 days" next to each medicine, and to alert the pharmacist before a stock-out. One line per medicine per pharmacy is cheap to train every night with a cron job (Volume 1, Chapter 3).

### The learning rate

The learning rate is the most important setting in training. Here is gradient descent on `f(x) = x^2` (gradient `2x`), starting from `x = 10`, for 20 steps:

```python
for lr in [0.01, 0.1, 0.9, 1.1]:
    x = 10.0
    for _ in range(20):
        x = x - lr * 2 * x
    print(lr, round(x, 4))
```

```text
0.01 6.6761      too small: still far from 0 after 20 steps
0.1 0.1153       good: close to the minimum
0.9 0.1153       too big: jumps from side to side, but still shrinks
1.1 383.376      far too big: every step overshoots more, it explodes
```

```text
Too small                 Good                      Too big
 \           /             \           /         o----------------->o
  o          /              o          /           \             /
   o        /                \        /             \           /
    o      /                  o      /         o<------------------o
     o    /                    \    /                \       /
      o  /                      o  /                  \     /
       \/                        \/                    \___/
 tiny steps, slow        a few steps arrive     bounces further away
```

> **Common mistake:** Seeing the loss become `nan` (not a number) or shoot up to huge values and blaming the data. The usual cause is a learning rate that is too high, so the weights overshoot and explode. Lower the learning rate by a factor of 10 and try again before changing anything else.

> **Common mistake:** Forgetting to scale the features. If one feature is "message length" (0 to 1,000) and another is "has link" (0 or 1), the gradients for the first are hundreds of times larger, and no single learning rate suits both. Standardise features to similar ranges first (section 2.15 shows how).

### Batch, stochastic and mini-batch

In the example above, every step used **all** eight data points. With millions of examples that is too slow.

| Variant | Data used per step | Trade-off |
|---|---|---|
| **Batch** gradient descent | All the training data | Accurate steps, but very slow on big data |
| **Stochastic** gradient descent (SGD) | One example | Fast, noisy steps |
| **Mini-batch** gradient descent | A small group, such as 32 or 256 examples | The usual choice: fast and stable enough, fits GPUs well |

One full pass over all the training data is called an **epoch**. In practice, people say "SGD" even when they mean mini-batch. Improved versions such as **Adam** adapt the step size for each weight automatically (Chapter 4).

> **Difference:** **loss vs gradient.** The **loss** is one number saying how wrong the model is right now. The **gradient** is a vector saying which way to change every weight to make the loss smaller. Training watches the loss and follows the gradient.

> **Difference:** **parameters vs hyperparameters.** **Parameters** (weights and biases, like `w` and `b` above) are learned by gradient descent. **Hyperparameters** (learning rate, number of epochs, batch size) are chosen by you before training. Gradient descent never changes the learning rate; you do.

> **Note:** A complex model's loss is not a simple bowl. It can have flat areas and many dips. Gradient descent only promises to go downhill, not to find the lowest point on the whole surface. In practice, for large neural networks, the points it reaches are usually good enough.

> **In one line:** Gradient descent repeatedly measures the loss, computes its gradient and moves every weight a small step downhill; the learning rate sets the size of that step.

## 2.14 Probability: reasoning about uncertainty

Models are almost never certain. ScamShield AI should not say "scam" or "safe"; it should say "93% likely to be a scam". An LLM does not choose the next word; it gives a probability to every possible next token and then picks one. Probability is the language of that uncertainty.

### The basics

A **probability** is a number from 0 to 1 that says how likely something is. 0 means impossible, 1 means certain, 0.5 means even odds.

| Idea | Notation | Example |
|---|---|---|
| Probability of an event A | `P(A)` | `P(scam) = 0.02`: 2% of all messages are scams |
| Not A | `P(not A) = 1 - P(A)` | `P(safe) = 0.98` |
| A and B both happen | `P(A and B)` | A message is a scam **and** contains a link |
| A or B (or both) | `P(A or B) = P(A) + P(B) - P(A and B)` | Subtract the overlap so it is not counted twice |
| Independent events | `P(A and B) = P(A) * P(B)` | Two separate dice rolls |

The probabilities of all possible outcomes always add up to exactly 1.

### Random variables and distributions

A **random variable** is a quantity whose value depends on chance: the result of a dice roll, the number of donors who reply, tomorrow's temperature. Its **probability distribution** says how likely each value is.

- A **discrete** distribution has separate values you can list: dice faces, blood groups, the next token from a vocabulary.
- A **continuous** distribution has values on a smooth range: height, GPS error in metres, response time.

```python
import numpy as np

rng = np.random.default_rng(7)

# a fair die: a uniform discrete distribution, every face has probability 1/6
rolls = rng.integers(1, 7, size=60_000)
counts = np.bincount(rolls)[1:]          # how many times each face 1..6 appeared
print(counts / len(rolls))
# [0.165 0.166 0.166 0.165 0.169 0.169]  all close to 1/6 = 0.1667
```

### The normal distribution

The **normal distribution** (or **Gaussian**, the "bell curve") appears everywhere: heights, measurement errors, the starting values of neural network weights. It has two settings: the **mean** (the centre) and the **standard deviation** (the spread).

```text
                       mean
                        |
                     .-'''-.
                   .'   |   '.
                  /     |     \
                 /      |      \
              _.'       |       '._
          _.-'  |       |       |  '-._
   ------'------+-------+-------+------'------
            mean - sd       mean + sd

   about 68% of values lie within 1 standard deviation of the mean
   about 95% lie within 2 standard deviations
```

```python
import numpy as np

rng = np.random.default_rng(7)
heights = rng.normal(loc=160, scale=7, size=100_000)   # mean 160 cm, spread 7 cm

print(heights.mean().round(2))                          # 160.01
print(heights.std().round(2))                           # 7.0
print(((heights > 153) & (heights < 167)).mean().round(3))   # 0.682  about 68%
```

### Conditional probability

**Conditional probability** is the probability of A **given that** you already know B happened. It is written `P(A | B)`, read "probability of A given B".

```text
               P(A and B)
  P(A | B) =  ------------
                 P(B)
```

```text
1,000 messages

                   has link    no link     total
  scam                18           2          20
  safe                98         882         980
  total              116         884       1,000

P(scam)              = 20 / 1000  = 0.02
P(has link | scam)   = 18 / 20    = 0.90   of scams, 90% have links
P(scam | has link)   = 18 / 116   = 0.155  of messages with links,
                                           only 15.5% are scams
```

> **Difference:** **`P(A | B)` vs `P(B | A)`.** They are different numbers, and mixing them up is a classic error. "90% of scams contain a link" is `P(link | scam) = 0.9`. It does **not** mean "90% of messages with a link are scams". Because most messages are safe, and many safe messages contain links too, `P(scam | link)` is only about 0.155. Flagging every link as a scam would annoy most of your users.

### Bayes' theorem

**Bayes' theorem** turns one conditional probability into the other. It is how you update a belief when you see new evidence.

```text
                  P(B | A) * P(A)
   P(A | B)  =   -----------------
                       P(B)

   posterior  =  likelihood * prior / evidence
```

| Part | Name | In the scam example |
|---|---|---|
| `P(A)` | **Prior**: belief before seeing evidence | `P(scam) = 0.02` |
| `P(B \| A)` | **Likelihood**: how likely the evidence is if A is true | `P(link \| scam) = 0.9` |
| `P(B)` | **Evidence**: how likely the evidence is overall | `P(link) = 0.116` |
| `P(A \| B)` | **Posterior**: updated belief after the evidence | `P(scam \| link) = ?` |

```python
p_scam = 0.02                 # prior: 2% of messages are scams
p_link_given_scam = 0.90      # 90% of scams contain a link
p_link_given_safe = 0.10      # 10% of safe messages contain a link

# total probability of seeing a link (scam path + safe path)
p_link = p_link_given_scam * p_scam + p_link_given_safe * (1 - p_scam)
print(p_link)                 # 0.116

# Bayes' theorem
p_scam_given_link = p_link_given_scam * p_scam / p_link
print(round(p_scam_given_link, 3))   # 0.155
```

Seeing a link raised the probability of a scam from 2% to about 15.5%. That is a big increase, but still far from certain. Add more evidence (a prize word, a request for a PIN, an unknown sender) and each one updates the belief further. The classic **Naive Bayes** spam filter, which you will build in Chapter 3, does exactly this for every word in a message.

> **Real-world example:** In BloodBridge, suppose 30% of donors usually reply to an urgent request, but donors who donated in the last 90 days cannot donate. Bayes' theorem lets you combine evidence such as "replied last time", "within 10 km" and "app opened this week" into an updated chance that a donor will reply, so you can notify the most likely donors first instead of everyone at once.

> **Common mistake:** Ignoring the **base rate** (the prior). A test that is 99% accurate sounds perfect, but if only 1 in 1,000 messages is a scam, most messages it flags will still be safe ones. Always ask how common the thing is before trusting a positive result. Chapter 3 turns this into precision and recall.

> **In one line:** Probability measures uncertainty from 0 to 1; conditional probability is the chance of A once B is known; Bayes' theorem updates a prior belief with new evidence.

> **From the past:** In 1999 **Sally Clark**, an English solicitor, was convicted of murdering her two baby sons, who had died suddenly as infants. A paediatrician told the court that the chance of two natural cot deaths in such a family was about 1 in 73 million, a figure he got by multiplying the chance for one death by itself. That multiplication assumed the two deaths were independent, which ignored shared genetic and family factors. The figure was also easy to misread as the chance that she was innocent, a mix-up of two different conditional probabilities. The Royal Statistical Society publicly criticised the evidence, and her conviction was overturned in 2003. The lesson for you: multiply probabilities only when events really are independent, and never confuse P(evidence | innocent) with P(innocent | evidence), which is exactly the gap that Bayes' theorem fills.

## 2.15 Statistics: describing data

Probability reasons about chance; **statistics** describes real data you have collected. Before training any model, you summarise the data to understand it. This is the first step of **exploratory data analysis** (Chapter 3).

### Mean, median and mode

- The **mean** (average): add everything, divide by how many.
- The **median**: the middle value after sorting. Half the values are below it, half above.
- The **mode**: the most common value.

```python
import numpy as np

# API response times in milliseconds for 8 requests to the ScamShield endpoint
latency = np.array([120, 135, 110, 128, 140, 125, 2400, 130])

print(latency.mean())        # 411.0   pulled up by the single slow request
print(np.median(latency))    # 129.0   the typical request
```

> **Difference:** **mean vs median.** The **mean** uses every value, so a single extreme value (an **outlier**) can drag it far away: one 2,400 ms request made the mean 411 ms when almost every request took about 130 ms. The **median** ignores how extreme the outliers are. Use the median (and percentiles) for latency, salaries and prices; use the mean when values are roughly symmetric with no wild outliers.

### Variance and standard deviation

The mean says where the data is centred. **Variance** and **standard deviation** say how spread out it is.

```text
variance   =  mean of (value - mean)^2       units: squared (ms^2)
std dev    =  sqrt(variance)                 units: the same as the data (ms)

Step by step for [2, 4, 6]:
  mean           = 4
  differences    = [-2, 0, 2]
  squared        = [ 4, 0, 4]
  variance       = 8 / 3 = 2.667
  std deviation  = sqrt(2.667) = 1.633
```

```python
import numpy as np

latency = np.array([120, 135, 110, 128, 140, 125, 2400, 130])
print(latency.var())                 # 565233.25   in ms squared, hard to read
print(latency.std().round(1))        # 751.8       in ms

normal = latency[latency < 1000]     # drop the outlier
print(normal.mean().round(1), normal.std().round(1))   # 126.9 9.1
```

Without the outlier, requests take about 127 ms, give or take about 9 ms. That one sentence describes the data.

> **Note:** NumPy's `std()` divides by `n` (the **population** standard deviation). pandas' `.std()` divides by `n - 1` (the **sample** standard deviation) by default. The results differ slightly on small datasets. Use `np.std(x, ddof=1)` to match pandas.

### Percentiles

A **percentile** is the value below which a given percentage of the data falls. The median is the 50th percentile. Production systems are measured by **p95** and **p99** latency: the time within which 95% or 99% of requests finish.

```python
import numpy as np

latency = np.array([120, 135, 110, 128, 140, 125, 2400, 130])
print(np.percentile(latency, 50))   # 129.0  (the median)
print(np.percentile(latency, 95))   # 1609.0 (the slowest requests dominate)
```

### Standardisation (z-scores)

**Standardising** a feature means subtracting its mean and dividing by its standard deviation. The result, called a **z-score**, has mean 0 and standard deviation 1, and tells you how many standard deviations each value is from the average. This is the feature scaling that gradient descent needs (section 2.13).

```python
import numpy as np

message_length = np.array([10.0, 200.0, 600.0, 900.0])
z = (message_length - message_length.mean()) / message_length.std()
print(z.round(3))        # [-1.206 -0.657  0.498  1.365]
print(z.mean().round(6), z.std())   # 0.0 1.0
```

> **Common mistake:** Computing the mean and standard deviation for scaling on **all** your data, including the test set. The test set then leaks into training and your accuracy looks better than it really is. Compute them on the training set only and reuse those numbers for validation, test and production. This is **data leakage**, covered in Chapter 3.

> **Real-world example:** In NOX, a device's normal speed might average 35 km/h with a standard deviation of 15 km/h. A reading of 260 km/h has a z-score of (260 - 35) / 15 = 15: fifteen standard deviations from normal. That is almost certainly a GPS glitch, not a real car, and a simple z-score rule can flag it before it triggers a false alert to the control room.

> **In one line:** The mean and median describe the centre of data, variance and standard deviation describe its spread, and standardising rescales features to mean 0 and standard deviation 1.

## 2.16 Logarithms, softmax and cross-entropy

These three functions appear in every classifier and every language model. When the OpenAI API returns "logprobs", when a training log prints "loss: 2.31", or when you set `temperature`, these are the functions at work.

### Logarithms

The **logarithm** answers: "what power do I need?" The natural logarithm `ln(x)` (written `np.log` in NumPy) uses the base `e` (about 2.718).

```text
  e^1 = 2.718    so   ln(2.718) = 1
  e^0 = 1        so   ln(1)     = 0
  e^-0.693 = 0.5 so   ln(0.5)   = -0.693
```

For probabilities between 0 and 1, the log is always **negative**, and it becomes a very large negative number as the probability approaches 0.

```text
   p       ln(p)
  1.0      0.000
  0.5     -0.693
  0.1     -2.303
  0.01    -4.605
  0.0     minus infinity
```

Two properties make logs essential in AI:

1. **Logs turn multiplication into addition**: `ln(a * b) = ln(a) + ln(b)`.
2. **Logs keep tiny numbers usable.** Multiply 1,000 probabilities of 0.01 and the result is too small for a computer to store; add their logs and you get an ordinary number.

```python
import numpy as np

p = np.array([0.9, 0.8, 0.7])
print(np.prod(p))                    # 0.504
print(np.exp(np.log(p).sum()))       # 0.504  same answer via logs

tiny = np.full(1000, 0.01)           # 1,000 probabilities of 0.01
print(np.prod(tiny))                 # 0.0      underflow: the true value is 1e-2000
print(np.log(tiny).sum())            # -4605.17 perfectly fine as a log
```

The probability of a whole sentence is the product of the probabilities of every token in it, so language models always work with **log-probabilities**.

### The sigmoid: a score into a probability

In section 2.9 the dot product gave a scam **score** of 3.5. A score can be any number. The **sigmoid** function squashes any number into the range 0 to 1, so it can be read as a probability.

```text
              1
sigmoid(z) = ----------
              1 + e^(-z)

 1.0 |                    ...------
     |                .-'
 0.5 |- - - - - - - -*
     |           .-'
 0.0 |------...'
     +-------------+--------------> z
                   0
   large negative -> near 0    0 -> 0.5    large positive -> near 1
```

```python
import numpy as np


def sigmoid(z):
    return 1 / (1 + np.exp(-z))


print(sigmoid(3.5))    # 0.9707  a score of 3.5 means about 97% likely to be a scam
print(sigmoid(0.0))    # 0.5
```

Dot product plus sigmoid is **logistic regression**, the classic baseline for yes/no classification.

### Softmax: many scores into probabilities

When there are more than two classes (scam, spam, safe; or 100,000 possible next tokens), you need to turn a vector of scores into a vector of probabilities that add up to 1. The raw scores are called **logits**. **Softmax** does the conversion:

```text
                  e^(z_i)
softmax(z)_i = ------------------
                sum over j of e^(z_j)

logits:         [ 2.0,   1.0,   0.1 ]       any numbers
e^z:            [ 7.39,  2.72,  1.11]       all positive
divide by sum:  [ 0.659, 0.242, 0.099]      add up to 1
```

```python
import numpy as np


def softmax(z: np.ndarray) -> np.ndarray:
    """Turn a vector of scores (logits) into probabilities that sum to 1."""
    z = z - z.max()          # subtract the largest score for numerical safety
    e = np.exp(z)
    return e / e.sum()


logits = np.array([2.0, 1.0, 0.1])     # scores for [scam, spam, safe]
print(softmax(logits).round(3))        # [0.659 0.242 0.099]
```

The line `z = z - z.max()` does not change the answer (it cancels out in the division), but it prevents overflow. Without it, `np.exp(1000)` is infinity and the result becomes `nan`:

```python
import numpy as np


def softmax(z: np.ndarray) -> np.ndarray:
    z = z - z.max()
    e = np.exp(z)
    return e / e.sum()


z = np.array([1000.0, 999.0])
print(np.exp(z) / np.exp(z).sum())     # [nan nan]  overflow (with a warning)
print(softmax(z))                      # [0.73105858 0.26894142]  correct
```

### Temperature

LLM APIs let you set a **temperature**. It divides the logits before softmax:

```python
import numpy as np


def softmax(z):
    z = z - z.max()
    e = np.exp(z)
    return e / e.sum()


logits = np.array([2.0, 1.0, 0.1])
for t in [0.5, 1.0, 2.0]:
    print(t, softmax(logits / t).round(3))
```

```text
0.5 [0.864 0.117 0.019]    low temperature: sharper, the top choice dominates
1.0 [0.659 0.242 0.099]    the model's normal distribution
2.0 [0.502 0.304 0.194]    high temperature: flatter, more random choices
```

> **Key idea:** Temperature does not make a model smarter or more creative in any deep way. It only sharpens or flattens the softmax distribution before a token is sampled. Low temperature (such as 0 to 0.3) suits classification and structured output like ScamShield AI's verdict; higher temperature suits brainstorming. Chapter 5 covers sampling in detail.

> **Difference:** **sigmoid vs softmax.** **Sigmoid** turns one score into one probability, for a yes/no question (scam or not). **Softmax** turns a vector of scores into probabilities over several mutually exclusive classes that add up to 1 (scam, spam or safe; or the next token). Softmax with two classes gives the same result as sigmoid on the difference of the two scores.

> **Difference:** **logits vs probabilities.** **Logits** are raw scores from the last layer of a model: any real number, not adding up to anything. **Probabilities** come out of sigmoid or softmax: between 0 and 1, adding up to 1. Many library loss functions expect logits, not probabilities, and apply softmax themselves for numerical safety.

### Cross-entropy: the loss for classification

For regression we used mean squared error. For classification, the standard loss is **cross-entropy**. For a single example it is simply:

```text
loss = -ln( probability the model gave to the CORRECT class )
```

```text
probability on the correct class     loss = -ln(p)
           0.90                          0.105    confident and right: small
           0.60                          0.511
           0.30                          1.204
           0.01                          4.605    confident and wrong: huge
```

```python
import numpy as np


def cross_entropy(probs: np.ndarray, correct: int) -> float:
    """Loss for one example: minus the log of the probability on the right class."""
    return float(-np.log(probs[correct]))


probs = np.array([0.659, 0.242, 0.099])   # model output for [scam, spam, safe]
print(round(cross_entropy(probs, 0), 3))  # 0.417  the message really was a scam
print(round(cross_entropy(probs, 2), 3))  # 2.313  the message was actually safe
```

Cross-entropy punishes confident wrong answers very hard, which pushes the model to be well calibrated. For a whole dataset, you take the **mean** cross-entropy over all examples.

> **Key idea:** An LLM is trained by exactly this loss. At every position in the training text, it outputs a softmax over the whole vocabulary, and the loss is `-ln(probability of the true next token)`. The famous "training loss" curves of GPT models are cross-entropy averaged over billions of tokens.

> **Common mistake:** Applying softmax twice: once in your model and again inside a loss function such as PyTorch's `nn.CrossEntropyLoss`, which expects raw logits. The model still trains, but badly and slowly, and the bug is hard to see. Read whether a loss function wants logits or probabilities.

> **Common mistake:** Computing `np.log(0)` when a probability becomes exactly zero, which gives minus infinity and a `nan` loss. Libraries avoid this by working with logits and log-softmax directly. In your own NumPy code, clip probabilities first: `np.clip(p, 1e-12, 1.0)`.

> **In one line:** Logs turn tiny products into manageable sums, softmax turns scores into probabilities, temperature sharpens or flattens them, and cross-entropy (minus the log-probability of the right answer) is the loss behind every classifier and LLM.

> **From the past:** In 1614 the Scottish mathematician **John Napier** published the first tables of **logarithms**. Astronomers and navigators of the time spent days multiplying long numbers by hand, and every step was a chance for a mistake. With a log table they looked up two numbers, added their logarithms and looked up the answer, so a multiplication became an addition. Henry Briggs soon produced base-10 tables, and the slide rule, which engineers used until pocket calculators arrived in the 1970s, works on the same idea. Machine learning uses this trick too: multiplying thousands of small probabilities underflows to zero, while adding their logs stays accurate. The lesson for you: work with log-probabilities instead of multiplying tiny numbers together, and subtract the maximum before softmax.

## 2.17 Putting it all together: a scam classifier from scratch

Time to use every idea from this chapter in one program. We build a tiny version of the ScamShield AI first filter: a **logistic regression** classifier, trained with **gradient descent**, using only NumPy. It will not beat an LLM, and with 16 training messages it is a toy. The point is that every line maps to a section you have just read, so nothing in the next chapters will feel like magic.

```text
"You won! Claim at bit.ly/..."
            |
            v
  1. FEATURES      text  ->  vector of word counts          (2.8)
            |
            v
  2. SCORE         vector . weights + bias                  (2.9, 2.10)
            |
            v
  3. PROBABILITY   sigmoid(score)  ->  0.97                 (2.16)
            |
            v
  4. LOSS          cross-entropy against the true label     (2.16)
            |
            v
  5. GRADIENT      chain rule through sigmoid and dot       (2.11, 2.12)
            |
            v
  6. UPDATE        weights -= learning_rate * gradient      (2.13)
            |
            +----> repeat for many epochs, then use the model
```

### The project

```text
scam-from-scratch/
├── pyproject.toml        created by uv init; depends on numpy
├── uv.lock
├── train.py              builds features, trains, evaluates, saves the model
├── scam_model.npz        the saved weights, bias and vocabulary (output)
└── serve.py              optional: a FastAPI endpoint that loads the model
```

```bash
uv init scam-from-scratch
cd scam-from-scratch
uv add numpy
# create train.py with the code below, then:
uv run python train.py
```

### train.py

```python
"""A tiny scam-message classifier built from scratch with NumPy.

Uses only the maths from Chapter 2: vectors, matrix multiplication,
sigmoid, cross-entropy, gradients and gradient descent.
"""

import re

import numpy as np

# 1. DATA: a small labelled set (1 = scam, 0 = safe), English and Roman Urdu
messages = [
    ("Congratulations! You won Rs 50000. Claim now at bit.ly/win", 1),
    ("Your bank account is blocked. Send your PIN to verify", 1),
    ("Mubarak ho! Aap ka inaam nikla hai, link par click karein", 1),
    ("URGENT: verify your Easypaisa account today or it will close", 1),
    ("You have won a free iPhone, click the link to claim", 1),
    ("Apna CNIC aur PIN bhejein warna account band ho jayega", 1),
    ("Final notice: pay the fine now via this link", 1),
    ("Claim your prize reward today, limited time only", 1),
    ("Ammi, I will reach home by 8", 0),
    ("Meeting moved to 3 pm tomorrow, see you there", 0),
    ("Kal dinner nani ke ghar hai, time par aa jana", 0),
    ("Your parcel was delivered to the front desk", 0),
    ("Can you send me the notes from today's lecture?", 0),
    ("Happy birthday! Have a wonderful day", 0),
    ("Bhai, match kitne baje shuru hoga?", 0),
    ("The pharmacy has your medicine in stock now", 0),
]

# 2. FEATURES: turn each message into a vector of word counts
VOCAB = [
    "won", "win", "claim", "prize", "reward", "inaam", "link", "click",
    "pin", "cnic", "verify", "account", "blocked", "urgent", "now", "today",
    "free", "fine", "band",
]


def tokenize(text: str) -> list[str]:
    """Lower-case the text and split it into simple words."""
    return re.findall(r"[a-z]+", text.lower())


def to_vector(text: str) -> np.ndarray:
    """Count how often each vocabulary word appears in the text."""
    words = tokenize(text)
    return np.array([words.count(w) for w in VOCAB], dtype=float)


X = np.stack([to_vector(text) for text, _ in messages])   # shape (16, 19)
y = np.array([label for _, label in messages], dtype=float)  # shape (16,)
print("X shape:", X.shape, " y shape:", y.shape)

# 3. MODEL: logistic regression = dot product + bias, then sigmoid


def sigmoid(z: np.ndarray) -> np.ndarray:
    return 1 / (1 + np.exp(-z))


def predict_proba(X: np.ndarray, w: np.ndarray, b: float) -> np.ndarray:
    return sigmoid(X @ w + b)                              # shape (n,)


def bce_loss(p: np.ndarray, y: np.ndarray) -> float:
    """Binary cross-entropy: -mean(y*ln(p) + (1-y)*ln(1-p))."""
    p = np.clip(p, 1e-12, 1 - 1e-12)                       # avoid log(0)
    return float(-np.mean(y * np.log(p) + (1 - y) * np.log(1 - p)))


# 4. TRAINING: gradient descent
rng = np.random.default_rng(42)
w = rng.normal(scale=0.01, size=X.shape[1])                # small random start
b = 0.0
lr = 0.5

for epoch in range(301):
    p = predict_proba(X, w, b)
    loss = bce_loss(p, y)
    # gradients of binary cross-entropy through the sigmoid (chain rule)
    grad_w = X.T @ (p - y) / len(y)                        # shape (19,)
    grad_b = float(np.mean(p - y))
    w -= lr * grad_w
    b -= lr * grad_b
    if epoch % 100 == 0:
        acc = np.mean((p >= 0.5) == y)
        print(f"epoch {epoch:3d}  loss {loss:.4f}  accuracy {acc:.2f}")

# 5. INSPECT: which words push towards "scam"?
top = np.argsort(-w)[:5]
print("Most scam-like words:", [(VOCAB[i], round(float(w[i]), 2)) for i in top])

# 6. INFERENCE: new messages the model has never seen
tests = [
    "Claim your free reward now, click this link",
    "Account verify karein warna band, PIN bhejein",
    "See you at the lecture tomorrow",
    "Your account statement for May is ready",
]
for text in tests:
    prob = predict_proba(to_vector(text)[None, :], w, b)[0]
    verdict = "SCAM" if prob >= 0.5 else "safe"
    print(f"{prob:.2f}  {verdict:4s}  {text}")

# 7. SAVE: weights, bias and vocabulary in one file
np.savez("scam_model.npz", w=w, b=b, vocab=np.array(VOCAB))
```

### The output

```text
X shape: (16, 19)  y shape: (16,)
epoch   0  loss 0.6920  accuracy 0.38
epoch 100  loss 0.1387  accuracy 1.00
epoch 200  loss 0.0731  accuracy 1.00
epoch 300  loss 0.0492  accuracy 1.00
Most scam-like words: [('link', 3.19), ('account', 2.75), ('claim', 2.75),
('verify', 1.78), ('pin', 1.69)]
1.00  SCAM  Claim your free reward now, click this link
0.98  SCAM  Account verify karein warna band, PIN bhejein
0.04  safe  See you at the lecture tomorrow
0.42  safe  Your account statement for May is ready
```

### Reading the code line by line against the maths

| Code | Maths | Section |
|---|---|---|
| `to_vector(text)` | Represent a message as a vector of 19 numbers | 36.8 |
| `X = np.stack(...)` | A dataset matrix: 16 rows (messages) by 19 columns (features) | 36.10 |
| `X @ w + b` | 16 dot products at once: one score per message | 2.9, 36.10 |
| `sigmoid(...)` | Squash each score into a probability | 36.16 |
| `bce_loss` | Binary cross-entropy: the average of `-ln(p)` on the correct class | 36.16 |
| `np.clip(p, 1e-12, ...)` | Avoid `ln(0)` | 36.16 |
| `X.T @ (p - y) / len(y)` | The gradient of the loss for every weight, from the chain rule | 2.11, 36.12 |
| `w -= lr * grad_w` | One step of gradient descent | 36.13 |
| `rng = np.random.default_rng(42)` | A seeded random start, so results repeat | 36.7 |
| `np.argsort(-w)` | The words with the biggest positive weights | 36.9 |

> **Note:** The neat gradient `X.T @ (p - y) / n` comes from applying the chain rule to cross-entropy and the sigmoid together. The slope of the sigmoid and the slope of the log cancel almost completely, leaving simply "prediction minus truth" for each example, weighted by its features. This tidy result is one reason sigmoid and cross-entropy are always used together.

### What the output teaches

- The **loss** fell from 0.69 to 0.05. A loss of 0.69 is `-ln(0.5)`: at the start the model guessed 50/50 for everything, because the random weights were almost zero.
- The **weights** are readable. "link", "account" and "claim" push hardest towards scam. This is the explainability that simple models give you for free.
- The Roman Urdu test was caught because it shares the words "verify", "account", "band" and "PIN" with training scams.
- The last test is the interesting one. A genuine bank statement scored 0.42, dangerously close to the 0.5 line, only because it contains "account". With 16 examples the model has learned shortcuts, not understanding. This is the motivation for more data, better features (Chapter 3), embeddings that capture meaning (Chapter 7) and LLMs that read the whole sentence (Chapter 6).
- Accuracy of 1.00 is measured on the **training** data, which the model has already seen. That number says almost nothing about real performance. Chapter 3 splits data into training and test sets to measure honestly.

> **Warning:** Never ship a model judged only on its training accuracy. A model can memorise 16 messages perfectly and still fail on the 17th. In a scam detector, a missed scam can cost a user real money, so you need a separate, realistic test set and the right metric (recall on scams), as Chapter 3 explains.

### Serving the model (how it connects)

The saved file `scam_model.npz` holds everything inference needs. A FastAPI endpoint (Volume 1, Chapter 26) can load it once at start-up and score messages in microseconds, which makes it a cheap first filter before any paid LLM call.

```python
# serve.py   run with: uv add fastapi "uvicorn[standard]" && uv run uvicorn serve:app --reload
import re

import numpy as np
from fastapi import FastAPI
from pydantic import BaseModel

data = np.load("scam_model.npz")          # load once, when the server starts
W = data["w"]
B = float(data["b"])
VOCAB = [str(v) for v in data["vocab"]]

app = FastAPI()


class Message(BaseModel):
    text: str


def to_vector(text: str) -> np.ndarray:
    words = re.findall(r"[a-z]+", text.lower())
    return np.array([words.count(w) for w in VOCAB], dtype=float)


@app.post("/score")
def score(msg: Message) -> dict:
    z = float(to_vector(msg.text) @ W + B)            # dot product + bias
    prob = 1 / (1 + np.exp(-z))                        # sigmoid
    return {"scam_probability": round(float(prob), 3)}
```

```text
Flutter app (ScamShield AI)
      |  POST /score  { "text": "..." }
      v
FastAPI serve.py  --->  NumPy: vector . weights + bias, sigmoid
      |
      |  scam_probability < 0.2   -> "looks safe", no LLM call needed
      |  scam_probability > 0.9   -> "scam", explain with a template
      |  in between               -> send to the LLM for a careful
      v                              Urdu/English explanation (Ch 6)
JSON response to the app
```

> **Real-world example:** This "cheap model first, expensive model only when unsure" design is common in production. If the small classifier confidently handles 60% of ScamShield AI's traffic, you pay for LLM calls on only 40% of messages, and those users still get a careful explanation. The thresholds (0.2 and 0.9 here) are chosen by measuring on a labelled test set, not by guessing.

> **In one line:** A classifier is vectors in, a dot product, a sigmoid, a cross-entropy loss and gradient descent; once you can build one from scratch, every library is just a faster, safer version of the same steps.

## Maths for AI cheat sheet

| Idea | Formula or rule | NumPy | Where you meet it |
|---|---|---|---|
| Vector | An ordered list of numbers | `np.array([1.0, 2.0])` | Features, embeddings |
| Shape | Size of each dimension | `x.shape` | Debugging every model |
| Element-wise product | Multiply matching elements | `a * b` | Scaling, masks |
| Dot product | `sum(a_i * b_i)` | `a @ b` | Neurons, attention, search |
| L2 norm | `sqrt(sum(a_i^2))` | `np.linalg.norm(a)` | Length, normalising |
| Cosine similarity | `a . b / (\|\|a\|\| * \|\|b\|\|)` | `a @ b / (norm(a) * norm(b))` | Embedding similarity, RAG |
| Euclidean distance | `\|\|a - b\|\|` | `np.linalg.norm(a - b)` | Nearest neighbours, k-means |
| Matrix multiplication | `(m, n) @ (n, p) -> (m, p)` | `A @ B` | Every neural network layer |
| Transpose | Swap rows and columns | `A.T` | Fixing shapes, gradients |
| Derivative | Slope of a function | `(f(x+h) - f(x-h)) / (2h)` | How a weight affects the loss |
| Gradient | Vector of partial derivatives | one per weight | Direction of steepest increase |
| Chain rule | `dy/dx = dy/du * du/dx` | done by autograd | Backpropagation |
| Gradient descent | `w = w - lr * grad` | one line in a loop | Training every model |
| Mean squared error | `mean((pred - y)^2)` | `((p - y) ** 2).mean()` | Regression loss |
| Bayes' theorem | `P(A\|B) = P(B\|A) P(A) / P(B)` | plain arithmetic | Naive Bayes, reasoning about evidence |
| Mean / median | Average / middle value | `x.mean()`, `np.median(x)` | Describing data |
| Standard deviation | `sqrt(mean((x - mean)^2))` | `x.std()` | Spread, scaling |
| Z-score | `(x - mean) / std` | `(x - x.mean()) / x.std()` | Feature scaling, outliers |
| Sigmoid | `1 / (1 + e^-z)` | `1 / (1 + np.exp(-z))` | Yes/no probability |
| Softmax | `e^z_i / sum(e^z_j)` | subtract max, `exp`, divide by sum | Multi-class, next token |
| Temperature | `softmax(z / T)` | divide logits by `T` | LLM sampling |
| Cross-entropy | `-ln(p_correct)` | `-np.log(p[y])` | Classifier and LLM loss |

## Chapter summary

- **AI** is the broad goal of intelligent machines; **machine learning** learns rules from data; **deep learning** uses many-layered neural networks; **generative AI** creates new content; **LLMs** are generative models of text.
- A trained **model** is a function with learned **parameters**. **Training** finds the parameters from data; **inference** uses them to answer new inputs. Calling an LLM API is inference only.
- AI history moved from **symbolic AI** (1956) through two **AI winters**, **expert systems** in the 1980s and **statistical ML**, to **deep learning** after AlexNet in 2012, the **transformer** in 2017 and **ChatGPT** in 2022. Progress has always come from data, compute and algorithms together.
- **Supervised** learning uses labels, **unsupervised** finds structure, **self-supervised** makes labels from raw data (how LLMs are pre-trained), and **reinforcement** learning learns from rewards (as in RLHF).
- Research scientists invent methods, data scientists analyse data, ML engineers ship trained models, **AI engineers** build products on foundation models, and MLOps engineers run the platform. An AI engineer starts with an evaluation set and treats the model as one part of a reliable system.
- For AI work in Python, use **uv** (or conda) with **NumPy**, **pandas**, **Matplotlib** and **Jupyter**; explore in notebooks, ship scripts, and use **Colab** for a free GPU. GPUs matter because neural networks are mostly matrix multiplication.
- Everything a model sees is a **vector**. The **norm** is its length; the **dot product** is a weighted score and a measure of alignment; **cosine similarity** compares directions and powers semantic search.
- A **matrix** holds a dataset or a layer of weights. **Matrix multiplication** computes many dot products at once and requires `(m, n) @ (n, p)`. `*` is element-wise; `@` is matrix multiplication.
- A **derivative** is a slope; the **gradient** is the vector of slopes for every weight; the **chain rule** multiplies slopes along a chain and powers **backpropagation**.
- **Gradient descent** repeats: predict, measure the loss, compute the gradient, step downhill. The **learning rate** controls the step size; too high explodes, too low crawls.
- **Probability** measures uncertainty; **conditional probability** `P(A | B)` is not `P(B | A)`; **Bayes' theorem** updates a prior with evidence, and base rates matter.
- **Mean**, **median**, **variance** and **standard deviation** summarise data; use the median and percentiles when outliers exist; **standardise** features using training-set statistics only.
- **Logarithms** turn tiny products into sums; **sigmoid** and **softmax** turn scores (logits) into probabilities; **temperature** sharpens or flattens softmax; **cross-entropy** is the loss for classifiers and LLMs.

## Key terms

| Term | Simple meaning |
|---|---|
| Artificial intelligence | Making machines do tasks that seem to need human intelligence |
| Machine learning | Programs that learn patterns from data instead of hand-written rules |
| Deep learning | Machine learning with many-layered neural networks |
| Generative AI | Models that create new text, images, audio or code |
| Large language model (LLM) | A huge neural network trained on text to predict the next token |
| Model | A function plus its learned numbers (weights) |
| Parameters / weights | The numbers inside a model that training adjusts |
| Hyperparameter | A setting you choose before training, such as the learning rate |
| Training | Finding good weights from data |
| Inference | Using a trained model to answer new inputs |
| Feature | One input number describing an example |
| Label | The correct answer attached to a training example |
| Supervised learning | Learning from examples with labels |
| Unsupervised learning | Finding structure in data with no labels |
| Self-supervised learning | Learning from labels made automatically from the data |
| Reinforcement learning | Learning a strategy from rewards for actions |
| AI winter | A period when AI funding and interest collapsed |
| Expert system | A 1980s program built from hand-written expert rules |
| Transformer | The 2017 neural network architecture behind modern LLMs |
| Frontier model | One of the most capable models available at a given time |
| Open-weight model | A model whose weights you can download and run yourself |
| Jupyter notebook | A document mixing runnable code cells, output and notes |
| GPU | A processor with thousands of cores, ideal for matrix maths |
| CUDA | NVIDIA's platform for running general computation on its GPUs |
| ndarray | NumPy's grid of same-typed numbers |
| Broadcasting | NumPy stretching a smaller array to match a bigger one |
| Vector | An ordered list of numbers |
| Norm | The length of a vector |
| Dot product | Multiply matching elements and add them up |
| Cosine similarity | How closely two vectors point in the same direction, -1 to 1 |
| Embedding | A vector that represents the meaning of text, an image or other data |
| Matrix | A rectangular grid of numbers with rows and columns |
| Derivative | The slope of a function at a point |
| Gradient | The vector of partial derivatives, pointing uphill |
| Chain rule | Multiply slopes along a chain of functions |
| Backpropagation | Using the chain rule to get the gradient for every weight |
| Loss function | One number measuring how wrong a model is |
| Gradient descent | Repeatedly stepping the weights against the gradient |
| Learning rate | The size of each gradient descent step |
| Epoch | One full pass over the training data |
| Probability distribution | How likely each possible value of a random variable is |
| Conditional probability | The probability of A once B is known, `P(A \| B)` |
| Bayes' theorem | The rule that updates a prior belief with evidence |
| Standard deviation | The typical distance of values from the mean |
| Z-score | How many standard deviations a value is from the mean |
| Logit | A raw model score before sigmoid or softmax |
| Sigmoid | Squashes one score into a probability between 0 and 1 |
| Softmax | Turns a vector of scores into probabilities that sum to 1 |
| Temperature | Divides logits to make softmax sharper or flatter |
| Cross-entropy | Loss equal to minus the log-probability of the correct answer |

## Exercises

1. Draw the nested circles of AI, ML, deep learning, generative AI and LLMs from memory. For each circle, write one example from your own projects (NOX, BloodBridge, Pillpoint, ScamShield AI or the portfolio site).
2. For each task, say whether it is classification, regression, clustering or reinforcement learning, and why: predicting a NOX device's battery hours; grouping Pillpoint pharmacies by stock; deciding if a BloodBridge donor will reply; a robot learning to walk.
3. Write a one-paragraph history of AI for a beginner, mentioning Turing, Dartmouth, the AI winters, AlexNet, the transformer and ChatGPT, with the reason each mattered.
4. Create a uv project called `ai-maths` with NumPy, pandas, Matplotlib and JupyterLab. Run `check_env.py` and open a notebook with `uv run jupyter lab`. Commit `pyproject.toml` and `uv.lock`, and check that `.venv` is ignored.
5. In NumPy, create a `(3, 4)` matrix of random numbers with seed 0. Print its shape, the mean of each column, the sum of each row, and its transpose's shape. Explain `axis=0` and `axis=1` in your own words.
6. Without a computer, compute the dot product, L2 norms and cosine similarity of `[1, 2, 2]` and `[2, 0, 1]`. Then check your answers with NumPy.
7. Extend the semantic search example in section 2.9 with three more messages of your own and a new query. Print the ranking. Then add a fifth dimension (for example "asks for personal data") and see how the ranking changes.
8. Predict the shapes of `A @ B` for `A` of shape `(5, 3)` and `B` of shape `(3, 2)`, and say whether `B @ A` is allowed. Verify with NumPy, and deliberately trigger and read the error for an invalid product.
9. Write a `numerical_gradient` function and use it to check the gradient of `h(w) = w0^2 + 3 * w0 * w1 + w1^2` at `(1, 2)`. Work out the exact gradient by hand and compare.
10. Run the line-fitting example in section 2.13 with learning rates 0.001, 0.01, 0.03 and 0.05. Plot the loss per epoch with Matplotlib for each one and describe what you see.
11. A test for scam messages catches 95% of scams and wrongly flags 5% of safe messages. If 1% of messages are scams, use Bayes' theorem in Python to find the probability that a flagged message really is a scam. Explain the result to a non-technical client.
12. Implement `softmax` and `cross_entropy` in NumPy. For the logits `[3.0, 1.0, 0.2]`, print the probabilities at temperatures 0.2, 1 and 5, and the loss when the correct class is 0 and when it is 2.
13. Extend the scam classifier in section 2.17: add 10 more messages (at least 4 in Roman Urdu), add 5 new vocabulary words, hold back 6 messages as a test set that is never used in training, and report training and test accuracy separately.
14. Add a `/score` endpoint (section 2.17) to a FastAPI project, call it from `curl` and from a small Flutter or Next.js page, and return `"safe"`, `"scam"` or `"check_with_llm"` using two thresholds you choose by looking at your test set.

## Interview questions

> **Interview:** What is the difference between AI, machine learning, deep learning and an LLM?

AI is the broad field of making machines perform tasks that appear to need intelligence, and it includes rule-based systems with no learning at all. Machine learning is the subset where a system learns patterns from data instead of being given explicit rules. Deep learning is the subset of machine learning that uses neural networks with many layers, which learn their own features from raw data such as text, pixels or audio. A large language model is a deep learning model, almost always a transformer, trained with self-supervised next-token prediction on very large text corpora, and then usually instruction-tuned and aligned so it can follow instructions in a conversation.

> **Interview:** Explain supervised, unsupervised, self-supervised and reinforcement learning with an example of each.

Supervised learning trains on inputs paired with correct labels, for example SMS messages labelled scam or safe. Unsupervised learning has no labels and finds structure, for example clustering pharmacies by what they stock or detecting unusual GPS readings. Self-supervised learning creates labels automatically from the data itself, such as hiding the next word in a sentence and predicting it; this is how LLMs are pre-trained on web-scale text without human labelling. Reinforcement learning has an agent take actions and receive rewards, learning a policy that maximises long-term reward, as in game-playing systems or RLHF, where a chat model is trained to prefer responses that people rated highly.

> **Interview:** What is cosine similarity and why is it used for embeddings?

Cosine similarity is the dot product of two vectors divided by the product of their lengths, which equals the cosine of the angle between them, ranging from -1 for opposite directions to 1 for the same direction. Embedding models place texts with similar meaning in similar directions, while the vector's length often reflects things unrelated to meaning, such as text length. Cosine similarity ignores length and compares only direction, so it measures semantic closeness well. If vectors are normalised to unit length, cosine similarity equals the plain dot product, which is cheaper, so many vector databases store normalised vectors.

> **Interview:** Explain gradient descent and the role of the learning rate.

Gradient descent is an iterative method for minimising a loss function. At each step you compute the loss on the training data (or a mini-batch), compute the gradient of the loss with respect to every parameter, and move each parameter a small amount in the opposite direction of its gradient, because the gradient points towards steepest increase. The learning rate scales that step. If it is too small, training is very slow and may stall; if it is too large, the updates overshoot the minimum, the loss oscillates or diverges and can become `nan`. In practice people use mini-batches, adaptive optimisers such as Adam and learning-rate schedules.

> **Interview:** What is the chain rule and how does it relate to backpropagation?

The chain rule says that the derivative of a composition of functions is the product of the derivatives of each step: if y depends on u and u depends on x, then dy/dx = dy/du times du/dx. A neural network is a long composition of layers ending in a loss. Backpropagation runs a forward pass to compute and store the intermediate values, then walks backwards from the loss, multiplying local derivatives at each step, to obtain the gradient of the loss for every weight efficiently in a single backward pass. Frameworks like PyTorch do this automatically with autograd. Understanding it explains issues such as vanishing and exploding gradients, which come from multiplying many small or large factors together.

> **Interview:** What does softmax do, and why do we subtract the maximum before applying it?

Softmax converts a vector of arbitrary real scores (logits) into a probability distribution: it exponentiates each score, which makes them all positive and amplifies differences, and divides by their sum so the outputs add up to 1. It is used for multi-class classification and for choosing the next token in language models. Subtracting the maximum logit first does not change the result, because the same factor cancels in the numerator and denominator, but it keeps the exponentials from overflowing to infinity on large logits, which would otherwise produce `nan`. Temperature works by dividing the logits before softmax, making the distribution sharper below 1 and flatter above 1.

> **Interview:** Why is cross-entropy used as the loss for classification instead of mean squared error?

Cross-entropy for one example is minus the log of the probability the model assigned to the correct class, so it is near zero when the model is confidently right and very large when it is confidently wrong. That strong penalty gives large, useful gradients exactly when the model is badly wrong, and combined with sigmoid or softmax the gradient simplifies to predicted probability minus the true label, which trains quickly and stably. Mean squared error on probabilities gives weak gradients when the sigmoid saturates, so learning can stall. Cross-entropy also has a clear probabilistic meaning: minimising it is the same as maximising the likelihood of the training labels.

> **Interview:** A classifier is 99% accurate at detecting scams. Is it good?

Not necessarily, and the answer depends on the base rate and on which errors matter. If only 1% of messages are scams, a model that always says "safe" is already 99% accurate while catching no scams at all. Even a model with genuinely high sensitivity can produce mostly false alarms when the positive class is rare, as Bayes' theorem shows. You should look at precision and recall for the scam class, the confusion matrix and the cost of each error type; for a scam detector, missed scams cost users money, so recall on scams usually matters most, balanced against how many false alarms users will tolerate. Accuracy must also be measured on a held-out test set, not the training data.

> **Interview:** What does an AI engineer do differently from an ML engineer?

An ML engineer typically trains and deploys models, often from the company's own data, and owns training pipelines, feature engineering, model accuracy and serving infrastructure. An AI engineer typically builds products on top of large pre-trained foundation models, often accessed through APIs or self-hosted open-weight models, and owns prompt design, retrieval-augmented generation, tool calling and agents, structured outputs, evaluation sets, latency, cost and safety. The overlap is large and titles vary between companies, but the AI engineer's main skill is strong software engineering combined with enough understanding of models and maths to choose, evaluate and debug them.
