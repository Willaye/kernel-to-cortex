# Chapter 12: The History of AI, from Logic Machines to AI Agents

Every tool in this book has a past. The attention layer you met in Chapter 5 came out of a 2014 fix for machine translation. Backpropagation (Chapter 4) was found, forgotten and found again three times between 1970 and 1986. The "agent loop" of Chapter 8 is a modern version of planning programs that ran on a robot called Shakey in the late 1960s. When you know where an idea came from, you understand what it was meant to fix, and you can see its limits before your users do.

History is also the best protection against hype. AI has gone through at least two long "winters", periods when money and interest collapsed because results did not match promises. Each winter followed a boom in which clever people said that human-level machines were only a few years away. If you work as an AI engineer, managers and clients will ask you to judge new announcements every week. The history of the field gives you a calm way to do it: ask what data, what computing power and what method a claim rests on, and whether the same claim has failed before.

This chapter tells the whole story in order, from early logic machines to the AI agents of 2026. Chapter 2, section 2.2 gave a short version. Here you get the full version, with the people, the papers, the reasons each idea rose and fell, and small Python programs that rebuild the famous systems so you can run them yourself. You can read it first, as an introduction to the volume, or last, as a way to tie every other chapter together.

**What you will learn in this chapter**

- Why an AI engineer needs the history, and the pattern of boom and winter that repeats
- The ideas before computers: logic, Boole, Babbage, Lovelace and the word "robot"
- 1943 to 1956: the first artificial neuron, Turing's question and the Dartmouth workshop
- 1956 to 1974: symbolic AI, search, LISP, the perceptron, ELIZA, SHRDLU and Shakey
- The first AI winter: the ALPAC and Lighthill reports and why funding stopped
- The 1980s: expert systems, Lisp machines, Hopfield networks and backpropagation
- The second AI winter and the quiet rise of statistical machine learning
- 2006 to 2012: deep learning returns, ImageNet, GPUs and AlexNet
- 2013 to 2017: word vectors, GANs, ResNet, AlphaGo and the transformer
- 2018 to 2022: BERT, GPT, scaling laws, AlphaFold, diffusion and ChatGPT
- 2023 to 2026: the generative AI boom, open weights, reasoning models, agents and regulation
- The lessons that repeat: the bitter lesson, Moravec's paradox, symbols vs neurons
- How to judge an AI announcement using history
- A project that solves one problem, scam detection, the way each era would have solved it

> **Analogy:** Think of AI history as the **weather over many years**. There are long warm seasons (booms), when money flows, new labs open and newspapers promise thinking machines. There are cold seasons (winters), when funding stops and researchers rename their work so that nobody notices it is "AI". The climate underneath slowly warms: every season starts with more data, faster computers and better methods than the last one. A good engineer watches the climate, not the daily weather. We will come back to this picture of seasons and climate throughout the chapter.

## 12.1 Why an AI engineer should know the history

You could build a RAG chatbot without knowing who Frank Rosenblatt was. So why spend a chapter on the past? There are four practical reasons.

1. **Ideas come back.** Neural networks were popular in 1958, ignored in the 1970s, popular again in 1986, ignored again in the late 1990s and dominant after 2012. Rule-based systems lost to learning, then returned as "guardrails" and tool schemas around LLMs. Knowing the old version helps you use the new one.
2. **Limits come back too.** The weaknesses of expert systems (brittle rules, costly upkeep) are the weaknesses of a huge system prompt full of special cases. The ELIZA effect of 1966 explains why users trust chatbots too much today.
3. **You will be asked to judge claims.** History shows which kinds of claims usually hold (a method that scales with data and compute) and which usually fail (a demo on a narrow, hand-picked set of examples).
4. **It makes you a better teacher.** The reader of this book will explain AI to others. A story with people and dates is much easier to remember than a list of definitions.

### The pattern that repeats

```text
       +------------------+
       |  New idea works  |   a method beats the old one on a real task
       |  on a hard task  |
       +--------+---------+
                |
                v
       +------------------+
       |  Boom and hype   |   money, new labs, "human-level AI soon"
       +--------+---------+
                |
                v
       +------------------+
       |  Hard limit      |   not enough data, compute or the wrong method
       +--------+---------+
                |
                v
       +------------------+
       |  Winter          |   funding cut, the word "AI" avoided
       +--------+---------+
                |
                v
       +------------------+
       |  Quiet progress  |   useful parts survive under new names
       +--------+---------+
                |
                +-------->  back to the top with more data and compute
```

> **Key idea:** Each AI boom started when a method finally had enough data and computing power to work on a real task. Each winter started when promises ran ahead of what the data, computing power and method could deliver.

### The two schools of thought

From the very beginning there were two ways to build a thinking machine. You will see them compete through the whole chapter.

| | Symbolic AI | Connectionist AI |
|---|---|---|
| Core belief | Thinking is following rules over symbols | Thinking comes from many simple units that learn |
| Knowledge comes from | People writing rules and facts | Data and examples |
| Typical systems | Logic programs, expert systems, planners | Perceptrons, neural networks, transformers |
| Strengths | Explainable, exact, needs little data | Handles messy real data, improves with scale |
| Weaknesses | Brittle, rules are costly to write | Needs much data and compute, hard to explain |
| Famous names | McCarthy, Minsky, Newell, Simon | McCulloch, Pitts, Rosenblatt, Hinton, LeCun |

> **Difference:** **Symbolic AI vs connectionist AI.** Symbolic AI gives the machine knowledge directly, as rules and facts that a person writes, such as "IF fever AND stiff neck THEN suspect meningitis". Connectionist AI gives the machine examples and lets a network of simple units adjust its connection weights until it produces the right outputs. Symbolic systems can explain every step but break on cases nobody wrote a rule for. Neural networks handle new, messy cases well but cannot easily tell you why. Modern AI systems often combine both: an LLM (connectionist) that calls tools with strict JSON schemas and rules (symbolic).

> **In one line:** AI history is a long contest between writing knowledge in by hand and learning it from data, and learning has won whenever data and compute were large enough.

## 12.2 Before computers: the dream of mechanical reasoning

The wish to build an artificial mind is very old. Greek myths describe Talos, a bronze giant that guarded Crete. Stories of mechanical servants appear in many cultures. Those are dreams. The ideas that actually led to AI came from logic and mathematics.

### Logic as rules for thinking

The Greek philosopher **Aristotle** described the **syllogism**, a pattern of reasoning such as "All humans are mortal. Socrates is a human. So Socrates is mortal." It was the first attempt to write down correct reasoning as a fixed form that anyone could check, no matter what the words meant.

In the 1600s the German thinker **Gottfried Wilhelm Leibniz**, who also co-invented calculus, dreamed of a universal language of ideas and a "calculus of reasoning". Arguments would be settled by calculation: two people who disagreed would sit down and say "let us calculate".

In 1854 the English mathematician **George Boole** published *An Investigation of the Laws of Thought*. He showed that logic could be written as algebra with only two values, true and false. **Boolean logic** became the base of every digital circuit (Volume 1, Chapter 1, How a Computer Works) and of the first artificial neurons in section 12.3.

### Machines that calculate

In the 1830s the English inventor **Charles Babbage** designed the **Analytical Engine**, a mechanical, general-purpose computer with a memory and a processing unit. It was never finished. **Ada Lovelace** wrote detailed notes on it in 1843, including a method to compute Bernoulli numbers that is often called the first published computer program. She also wrote that the Engine "has no pretensions whatever to originate anything": it can only do what we know how to order it to do.

A century later, Alan Turing quoted this remark in his 1950 paper and called it **"Lady Lovelace's objection"**. It is still the heart of a modern debate: can a machine trained on human text produce anything truly new?

> **Note:** The word **robot** comes from the Czech play *R.U.R.* (*Rossum's Universal Robots*) by **Karel Čapek**, written in 1920. It comes from the Czech word *robota*, meaning forced labour. In the play, the robots are made of artificial flesh and finally rebel. The fear of a creation that turns on its maker is older than any real AI.

> **In one line:** Before computers existed, logic gave AI the idea that reasoning can be written as rules, and Babbage and Lovelace gave it the idea of a general-purpose machine that follows them.

## 12.3 1943 to 1956: the birth of the field

### 1943: the first artificial neuron

> **The problem it solved:** By the 1940s scientists knew the brain was made of cells called neurons that send electrical pulses, but nobody knew how such cells could produce logic and thought. In 1943 the neuroscientist **Warren McCulloch** and the young logician **Walter Pitts** published "A Logical Calculus of the Ideas Immanent in Nervous Activity". They described a very simple model neuron: it receives on/off inputs, adds them up, and fires only if the total reaches a threshold. They showed that networks of these units could compute any logical expression. It was the first link between the brain, logic and computation, and the first ancestor of every neural network in this book.

The McCulloch–Pitts neuron does not learn. A person chooses the weights and the threshold by hand. You can build one in a few lines of Python:

```python
def mp_neuron(inputs: list[int], weights: list[int], threshold: int) -> int:
    # Add up the weighted inputs and fire (1) if the total reaches the threshold
    total = sum(x * w for x, w in zip(inputs, weights))
    return 1 if total >= threshold else 0

def AND(a: int, b: int) -> int:
    return mp_neuron([a, b], [1, 1], threshold=2)   # both inputs needed

def OR(a: int, b: int) -> int:
    return mp_neuron([a, b], [1, 1], threshold=1)   # one input is enough

def NOT(a: int) -> int:
    return mp_neuron([a], [-1], threshold=0)        # an inhibiting input

for a in (0, 1):
    for b in (0, 1):
        print(f"a={a} b={b}  AND={AND(a, b)}  OR={OR(a, b)}  NOT a={NOT(a)}")
```

```text
a=0 b=0  AND=0  OR=0  NOT a=1
a=0 b=1  AND=0  OR=1  NOT a=1
a=1 b=0  AND=0  OR=1  NOT a=0
a=1 b=1  AND=1  OR=1  NOT a=0
```

Because AND, OR and NOT can build any logic circuit, a large enough network of these neurons can, in principle, compute anything a computer can. What was missing was a way for the network to find its own weights. That came 15 years later.

> **Common mistake:** Saying that neural networks "work like the brain". The McCulloch–Pitts neuron was a rough simplification even in 1943, and modern artificial neurons are simpler still: a weighted sum and a function such as ReLU. Real neurons have complex timing, chemistry and thousands of connections that change in ways AI does not copy. Say instead that neural networks were **inspired by** the brain. This keeps you honest when someone claims an AI model "thinks like a human".

### Cybernetics and information

In 1948 the American mathematician **Norbert Wiener** published *Cybernetics*, a book about control and feedback in animals and machines. A thermostat that measures the room and switches the heater on and off is a simple feedback system. Cybernetics treated the brain as a feedback machine too, and many early AI researchers started there.

In the same year **Claude Shannon** published his theory of information, which defined the **bit** as a unit of information. In 1950 he also published "Programming a Computer for Playing Chess", which described how a machine could search through possible moves and score positions. That idea, search plus a scoring function, drove computer chess until Deep Blue in 1997.

### 1950: Turing's question

The British mathematician **Alan Turing** published "Computing Machinery and Intelligence" in the journal *Mind* in 1950. It opens with the question "Can machines think?" and then replaces it with a practical test, the **imitation game**, now called the **Turing test**. A judge chats by text with a hidden human and a hidden machine. If the judge cannot reliably tell which is which, we should accept that the machine is intelligent.

The paper is still worth reading, because Turing answered most of the objections people raise today. He also made a prediction: that in about fifty years, an average judge would have no more than a 70% chance of picking the machine correctly after five minutes of questions. He suggested that instead of programming an adult mind, it might be easier to build a "child machine" and teach it. That is exactly what machine learning does.

> **Difference:** **The Turing test vs a modern benchmark.** The Turing test asks one question: can the machine fool a human judge in conversation? It measures how human the machine seems, not whether it is correct, safe or useful. A modern **benchmark** is a fixed set of tasks with known answers, such as maths problems or coding challenges, that measures one skill and gives a score. Today's chatbots can pass casual Turing tests while still failing simple logic. That is why engineers evaluate systems with their own task-specific test sets (Chapter 9, Fine-Tuning, Evaluation and Deploying AI Systems) and not by how human they sound.

> **From the past:** On 7 January 1954 **IBM** and **Georgetown University** showed the public a computer that translated Russian into English. An operator who knew no Russian typed more than sixty Russian sentences, mostly about chemistry, politics and science, into an IBM 701, and English translations came out of the printer. Newspapers reported it widely, and the organisers suggested that fully automatic translation could be ready within a few years. The system had a vocabulary of about 250 words and only six grammar rules, and the sentences had been chosen carefully so that it would succeed. Real machine translation took more than fifty years and needed statistics, then neural networks. The lesson: a demo on hand-picked inputs tells you very little. Before you trust an AI demo, ask to try your own inputs.

### 1955 to 1956: the Logic Theorist and Dartmouth

In 1955 and 1956 **Allen Newell**, **Herbert Simon** and **Cliff Shaw** wrote the **Logic Theorist**, a program that proved theorems from *Principia Mathematica*, the famous book of logic by Bertrand Russell and Alfred North Whitehead. It searched through possible proof steps, using rules of thumb (**heuristics**) to try the promising steps first. It found proofs for many of the book's theorems and is often called the first AI program.

> **The problem it solved:** In the early 1950s, research on thinking machines was spread across mathematics, psychology, engineering and neuroscience, under names such as cybernetics and automata theory. There was no shared field, no shared name and no shared goal. On 31 August 1955 **John McCarthy** (Dartmouth College), **Marvin Minsky** (Harvard), **Nathaniel Rochester** (IBM) and **Claude Shannon** (Bell Labs) wrote a proposal for a summer research project. It used the term **"artificial intelligence"** and stated that "every aspect of learning or any other feature of intelligence can in principle be so precisely described that a machine can be made to simulate it." The workshop took place at Dartmouth College in the summer of 1956. It produced few results, but it gave the field its name, its first community and its optimism.

The proposal listed topics that are still on the agenda: using language, forming abstractions, solving problems "now reserved for humans", and machines that improve themselves. It also suggested that "a significant advance" could be made in one summer by a small group. That optimism set the tone for the next twenty years, and for the first winter.

> **In one line:** Between 1943 and 1956 AI got its first neuron, its first test, its first program and its name.

## 12.4 1956 to 1974: the golden years of symbolic AI

The two decades after Dartmouth were full of energy. Governments, especially the US military research agency now called **DARPA**, gave money to a few labs: MIT, Carnegie Mellon, Stanford and later Edinburgh in the UK. Programs solved algebra problems, proved geometry theorems and played games. Many researchers believed that general intelligence was a matter of finding the right rules and searching fast enough.

### Search and the General Problem Solver

Newell and Simon followed the Logic Theorist with the **General Problem Solver** (GPS) from 1957. It worked on any problem that could be described as a start state, a goal state and a set of moves. It compared where it was with where it wanted to be and picked a move that reduced the difference, a method called **means-ends analysis**. GPS solved puzzles well but got lost on real problems, because the number of possible move sequences grows explosively. This **combinatorial explosion** became the central problem of symbolic AI.

> **Real-world example:** A ride-hailing app like **Careem** has to find a good route for every trip. Route finding is a search problem: start at the pickup point, reach the drop-off, choose among roads at each junction. The A\* search algorithm (Volume 1, Chapter 7, Algorithms and Complexity) grew directly out of this era of AI research. A ride-hailing app could use A\* or a related method on its road graph, guided by a heuristic such as straight-line distance. The combinatorial explosion is why the heuristic matters: without it, the search would try millions of useless roads. Old symbolic AI still runs inside many modern apps, usually without the label "AI".

### LISP: a language for AI

In 1958 John McCarthy created **LISP** (list processing). Programs and data were both written as lists, so a LISP program could build and run new code. It had automatic memory management (garbage collection) and was the main AI language for thirty years. Ideas from LISP, such as functions as values and the read-eval-print loop (REPL), are in Python and JavaScript today.

### 1958: the perceptron learns

> **The problem it solved:** The McCulloch–Pitts neuron could compute logic, but a person had to set every weight. **Frank Rosenblatt**, a psychologist at the Cornell Aeronautical Laboratory, wanted a machine that would find its own weights from examples. In 1958 he described the **perceptron** in the journal *Psychological Review*, with a simple learning rule: when the output is wrong, nudge each weight in the direction that would have made it right. He also built the **Mark I Perceptron**, a machine with a 20 × 20 grid of light sensors (400 pixels) wired to adjustable weights, which learned to tell simple shapes apart. It was the first machine that learned from data.

Here is Rosenblatt's learning rule in Python. It learns AND and OR, then fails on XOR:

```python
def train_perceptron(data, epochs=20, lr=1.0):
    w = [0.0, 0.0]     # one weight per input
    b = 0.0            # bias, which moves the threshold
    for _ in range(epochs):
        mistakes = 0
        for (x1, x2), target in data:
            out = 1 if w[0] * x1 + w[1] * x2 + b > 0 else 0
            error = target - out          # +1, 0 or -1
            if error != 0:
                mistakes += 1
                # Rosenblatt's rule: move each weight towards the right answer
                w[0] += lr * error * x1
                w[1] += lr * error * x2
                b += lr * error
        if mistakes == 0:
            return w, b, True             # a full pass with no mistakes
    return w, b, False

AND_DATA = [((0, 0), 0), ((0, 1), 0), ((1, 0), 0), ((1, 1), 1)]
OR_DATA = [((0, 0), 0), ((0, 1), 1), ((1, 0), 1), ((1, 1), 1)]
XOR_DATA = [((0, 0), 0), ((0, 1), 1), ((1, 0), 1), ((1, 1), 0)]

for name, data in [("AND", AND_DATA), ("OR", OR_DATA), ("XOR", XOR_DATA)]:
    w, b, ok = train_perceptron(data)
    print(f"{name}: learned={ok}  weights={w}  bias={b}")
```

```text
AND: learned=True  weights=[2.0, 1.0]  bias=-2.0
OR: learned=True  weights=[1.0, 1.0]  bias=0.0
XOR: learned=False  weights=[-1.0, 0.0]  bias=1.0
```

XOR fails because a single perceptron draws one straight line through the input space, and no straight line separates the XOR cases. Draw the four points on paper: (0,1) and (1,0) are "1", (0,0) and (1,1) are "0". They sit on opposite corners. You need two lines, which means a hidden layer.

```text
 x2
  1 |  1 (0,1)        0 (1,1)
    |
    |
  0 |  0 (0,0)        1 (1,0)
    +------------------------- x1
       0              1

 One straight line cannot put both 1s on one side
 and both 0s on the other. A hidden layer can.
```

> **From the past:** In July 1958 the **US Navy**, which funded Rosenblatt's work through its Office of Naval Research, held a press event in Washington to show the perceptron. *The New York Times* reported it under the headline "New Navy Device Learns by Doing". The article said the Navy expected the machine to become the "embryo of an electronic computer" that would be able to walk, talk, see, write, reproduce itself and be conscious of its existence. The real machine had just learned to tell left from right on punched cards. The gap between the headline and the hardware helped create a backlash against neural networks a decade later. The lesson for you: when you describe your own AI feature to users or to the press, describe what it does today, not what it might do one day. Overclaiming damages trust in the whole field.

### Arthur Samuel and the phrase "machine learning"

At IBM, **Arthur Samuel** wrote a checkers (draughts) program that improved by playing thousands of games against itself and adjusting the weights of its scoring function. In 1959 he published "Some Studies in Machine Learning Using the Game of Checkers". The phrase **machine learning** is usually traced to Samuel, who described it as giving computers the ability to learn without being explicitly programmed. Self-play came back sixty years later in AlphaGo Zero (section 12.9).

### 1966: ELIZA and the ELIZA effect

**Joseph Weizenbaum** at MIT wrote **ELIZA** in 1966. Its best-known script, DOCTOR, imitated a therapist by matching patterns in what you typed and turning your words back into a question. It had no understanding at all. Even so, people who knew how it worked told it private things. Weizenbaum was disturbed by this and spent the rest of his career warning about trusting machines too much. The tendency to believe a program understands you because it uses your words is now called the **ELIZA effect**.

This tiny version shows how little machinery is needed to produce that feeling:

```python
import random
import re

# Each rule: a pattern to find, and reply templates that reuse what was matched
RULES = [
    (r"\bi need (.+)", ["Why do you need {0}?", "Would {0} really help you?"]),
    (r"\bi am (.+)", ["How long have you been {0}?", "Why do you say you are {0}?"]),
    (r"\bmy (mother|father|sister|brother)\b", ["Tell me more about your {0}."]),
    (r"\bbecause\b", ["Is that the real reason?"]),
]
FALLBACK = ["Please go on.", "How does that make you feel?", "I see."]
SWAP = {"i": "you", "my": "your", "me": "you", "am": "are", "you": "I", "your": "my"}

def reflect(text: str) -> str:
    # Turn "my exams" into "your exams" so the reply sounds personal
    return " ".join(SWAP.get(word, word) for word in text.split())

def eliza(message: str) -> str:
    text = message.lower().strip(".!? ")
    for pattern, replies in RULES:
        match = re.search(pattern, text)
        if match:
            parts = [reflect(g) for g in match.groups()]
            return random.choice(replies).format(*parts)
    return random.choice(FALLBACK)

random.seed(1)
for line in ["I need a new job", "I am worried about my exams",
             "My mother calls every day", "The weather is nice"]:
    print(f"You:   {line}\nELIZA: {eliza(line)}")
```

```text
You:   I need a new job
ELIZA: Why do you need a new job?
You:   I am worried about my exams
ELIZA: How long have you been worried about your exams?
You:   My mother calls every day
ELIZA: Tell me more about your mother.
You:   The weather is nice
ELIZA: Please go on.
```

> **Real-world example:** A **university LMS** could add a chatbot that answers students at night about deadlines, fees and course rules. Students under stress may treat it like a counsellor, exactly as ELIZA's users did, even when it is only matching patterns or predicting text. A careful design tells students clearly that they are talking to a program, gives the phone number of a real counsellor for anything about health or safety, and never lets the bot make promises about grades. The ELIZA effect is sixty years old, and it is stronger now that the program writes fluent paragraphs.

### SHRDLU and Shakey: understanding and acting in small worlds

Around 1970 **Terry Winograd** at MIT built **SHRDLU**, a program that took typed English commands about a simulated table of coloured blocks: "Find a block which is taller than the one you are holding and put it into the box." It parsed the sentence, planned the moves and answered questions about what it had done. Inside its tiny "blocks world" it looked like real understanding. Outside it, it knew nothing.

From 1966 to 1972 the Stanford Research Institute (SRI) built **Shakey**, the first mobile robot that reasoned about its own actions. It had a camera, a range finder and bump sensors, and it planned routes through a few rooms and pushed boxes around. The planning language built for it, **STRIPS**, and the A\* search algorithm both came from the Shakey project. Agent planning in Chapter 8 still uses the same idea: a goal, a set of actions with preconditions and effects, and a search for a sequence that reaches the goal.

> **Difference:** **A toy world vs the real world.** SHRDLU and Shakey worked in "microworlds": a few blocks, a few rooms, a short list of words. Everything was known and nothing unexpected happened. The real world has endless objects, ambiguous words and surprises. Methods that worked perfectly in the toy world failed when the world got bigger, because the number of possibilities exploded and the hand-written knowledge ran out. When you test an AI feature, the same gap appears between your neat test set and real user messages.

### 1969: the book that cooled neural networks

In 1969 Marvin Minsky and **Seymour Papert** published *Perceptrons*. It proved mathematically what single-layer perceptrons could not do, including XOR and telling whether a shape is connected. Multi-layer networks could, in principle, but nobody knew how to train them. The book was read as a verdict against neural networks in general, funding moved to symbolic AI, and connectionist research almost stopped for over a decade. Rosenblatt died in a boating accident in 1971 and did not see the revival.

> **In one line:** The golden years showed that machines could search, plan and even learn a little, but only inside small, clean worlds.

## 12.5 The first AI winter, 1974 to 1980

> **Difference:** **An AI winter vs a normal slowdown.** Every field has slow years. An **AI winter** is a sharp, long drop in funding, jobs and public interest that follows broken promises. In a winter, researchers avoid the words "artificial intelligence" in grant proposals and call their work "informatics", "pattern recognition" or "knowledge systems". The term "AI winter" itself was coined in 1984 at a meeting of the American Association for Artificial Intelligence, as a warning that the expert-systems boom could end the same way.

### What went wrong

The optimism of the 1960s met three hard walls:

| Wall | What it meant |
|---|---|
| Combinatorial explosion | Search that worked on puzzles became impossibly slow on real problems |
| Not enough compute | Computers had memory measured in kilobytes and were very slow |
| No common sense | Programs lacked the huge background knowledge any child has |

Machine translation was hit first. In 1966 the US **ALPAC** report concluded that machine translation was slower, less accurate and more expensive than human translators, and the US government stopped most of its funding. The 1954 promise of translation "within a few years" had failed.

In 1973 the UK Science Research Council published *Artificial Intelligence: A General Survey* by the Cambridge mathematician **Sir James Lighthill**, now called the **Lighthill report**. He argued that AI had not delivered on its grand goals and singled out the combinatorial explosion as the reason. The UK cut most AI funding, keeping only a few centres. In the United States, DARPA moved from open-ended research grants to projects with clear military goals. A speech understanding programme it had funded in the early 1970s was judged a disappointment.

> **Common mistake:** Thinking an AI winter can no longer happen because AI is now useful. The first winter did not end AI either: useful pieces, such as search algorithms and LISP, survived. What collapsed was money and trust. In 2026 huge sums are being spent on AI data centres, and much of that spending assumes fast growth in what models can do. If results stall or costs do not fall, a funding cooling is possible even while AI keeps working in products. Build features that are worth their cost today, so your work survives a cold season.

> **In one line:** The first winter came when the combinatorial explosion, tiny computers and missing common sense met promises of human-level AI.

## 12.6 The 1980s: expert systems and the return of neural networks

### Knowledge is power

Researchers drew a lesson from the first winter: general problem solving was too hard, but narrow problems might be solved if a program had enough **specific knowledge**. **Edward Feigenbaum** at Stanford summed it up as "knowledge is power". The result was the **expert system**: a program that holds the knowledge of human specialists as hundreds or thousands of `IF ... THEN ...` rules, plus an **inference engine** that applies the rules to the facts of a case.

> **The problem it solved:** Experts are scarce and expensive. A hospital has few specialists in infectious diseases, and a computer company has few engineers who can configure a complex order correctly. In the early 1970s at Stanford, **Edward Shortliffe** built **MYCIN**, which asked a doctor questions about a patient with a blood infection and recommended antibiotics using several hundred rules, each with a "certainty factor". In tests it did about as well as specialists. At Digital Equipment Corporation (DEC), **XCON** (first called R1, built with John McDermott of Carnegie Mellon) checked and completed orders for VAX computers from 1980 and was reported to save the company millions of dollars a year. Businesses rushed to copy the idea.

An expert system has three parts: a **knowledge base** of rules, a **working memory** of facts about the current case, and an **inference engine**. The simplest engine uses **forward chaining**: keep firing any rule whose conditions are all known, until nothing new can be added.

```python
FACTS = {"fever", "stiff_neck", "headache"}

# Each rule: (set of conditions, conclusion)
RULES = [
    ({"fever", "stiff_neck"}, "suspect_meningitis"),
    ({"suspect_meningitis"}, "order_lumbar_puncture"),
    ({"fever", "cough"}, "suspect_flu"),
    ({"order_lumbar_puncture", "headache"}, "alert_senior_doctor"),
]

def forward_chain(facts: set[str], rules) -> list[str]:
    known = set(facts)
    trace = []                       # a record of why each conclusion was made
    changed = True
    while changed:                   # repeat until no rule adds anything new
        changed = False
        for conditions, conclusion in rules:
            if conditions <= known and conclusion not in known:   # all conditions met
                known.add(conclusion)
                trace.append(f"{' + '.join(sorted(conditions))} -> {conclusion}")
                changed = True
    return trace

for step in forward_chain(FACTS, RULES):
    print(step)
```

```text
fever + stiff_neck -> suspect_meningitis
suspect_meningitis -> order_lumbar_puncture
headache + order_lumbar_puncture -> alert_senior_doctor
```

Notice the `trace`. An expert system can always explain itself: it lists the rules it fired. That is still its biggest strength, and the main thing neural networks lack.

> **Real-world example:** A **hospital** system could flag dangerous drug combinations when a doctor writes a prescription. A rule such as "IF the patient takes drug A AND the new drug is B THEN warn about bleeding risk" is short, exact and easy to audit, which is what you want for safety. A learned model could add value by spotting unusual patterns in lab results that nobody wrote a rule for. Many safe medical systems use both: hard rules for known dangers, learned models for suggestions, and a doctor making the final decision. MYCIN itself was never used routinely on patients, partly because of questions about who is responsible when a program is wrong. Those questions are still open for AI in medicine.

### Why expert systems hit the wall

By the mid-1980s many large companies had expert-system groups, and firms such as Symbolics and Lisp Machines Inc. sold special **Lisp machines** to run them. Then the problems showed:

- **The knowledge bottleneck.** Every rule had to be pulled out of an expert's head in long interviews. Experts often could not explain what they did.
- **Brittleness.** A case slightly outside the rules got a confident wrong answer or none at all.
- **Upkeep.** Thousands of rules interacted in ways nobody could predict. Fixing one broke another.
- **Cheaper hardware.** Desktop workstations from Sun and others, and later PCs, became as fast as Lisp machines for far less money. Around 1987 the Lisp machine market collapsed.

Japan's Fifth Generation project (Chapter 2, section 2.2) ended in the same period without reaching its goals.

> **Difference:** **An expert system vs a machine learning model.** In an expert system, a person writes the knowledge as rules, and the program applies them. In a machine learning model, a person supplies labelled examples, and a training algorithm finds the patterns, stored as numbers (weights). The expert system is easy to explain and needs no data, but it costs a lot of human time and breaks on new cases. The ML model needs data and is harder to explain, but it keeps improving as you add examples and copes better with variety. If you are writing your hundredth special case into a prompt or an `if` chain, you are rebuilding an expert system, and it may be time to learn from data instead.

### 1982: Hopfield networks, memory as a valley

> **The problem it solved:** Human memory works by content: a smell or a few notes of a song bring back a whole scene. Computer memory works by address: you need the exact location. In 1982 the physicist **John Hopfield** published a network in which every unit connects to every other unit, and stored patterns become low points ("valleys") in an **energy** function. Give it a damaged or partial pattern, let the units update one at a time, and the network rolls downhill into the nearest valley, which is the complete stored pattern. This **associative memory** brought physicists into neural network research and made the field respectable again.

The weights come from a rule close to Hebb's idea that "cells that fire together wire together": two units that agree in a stored pattern get a positive link. The energy is `E = −½ Σ wᵢⱼ sᵢ sⱼ`, and each update can only keep it the same or lower it.

```python
import numpy as np

def to_vector(rows: list[str]) -> np.ndarray:
    # "#" becomes +1 and "." becomes -1
    return np.array([1 if ch == "#" else -1 for row in rows for ch in row])

def show(v: np.ndarray, width: int = 5) -> None:
    for i in range(0, len(v), width):
        print("".join("#" if x > 0 else "." for x in v[i:i + width]))
    print()

T = to_vector(["#####", "..#..", "..#..", "..#..", "..#.."])
L = to_vector(["#....", "#....", "#....", "#....", "#####"])
patterns = [T, L]

n = T.size
W = np.zeros((n, n))
for p in patterns:
    W += np.outer(p, p)       # Hebb: units that agree get a stronger link
np.fill_diagonal(W, 0)        # no unit connects to itself
W /= n

def energy(s: np.ndarray) -> float:
    return -0.5 * s @ W @ s

def recall(s: np.ndarray, steps: int = 5) -> np.ndarray:
    s = s.copy()
    rng = np.random.default_rng(0)
    for _ in range(steps):
        for i in rng.permutation(n):      # update one unit at a time
            s[i] = 1 if W[i] @ s >= 0 else -1
    return s

broken = T.copy()
broken[[0, 4, 12, 22]] *= -1              # damage 4 of the 25 pixels
print(f"Broken T, energy {energy(broken):.2f}")
show(broken)
fixed = recall(broken)
print(f"Recalled, energy {energy(fixed):.2f}, matches T: {np.array_equal(fixed, T)}")
show(fixed)
```

```text
Broken T, energy -4.96
.###.
..#..
.....
..#..
.....

Recalled, energy -11.68, matches T: True
#####
..#..
..#..
..#..
..#..
```

The broken letter T had higher energy. The network slid downhill and repaired it. In 1985 **David Ackley**, **Geoffrey Hinton** and **Terrence Sejnowski** extended the idea into the **Boltzmann machine**, which added randomness and hidden units and could learn the patterns in data by itself. In October 2024 Hopfield and Hinton received the **Nobel Prize in Physics** for this line of work (section 12.10).

### 1986: backpropagation, found for the third time

The answer to *Perceptrons* was to train networks with hidden layers. The tool needed is a fast way to work out how much each weight, deep inside the network, contributed to the error. That tool is **backpropagation**: the chain rule from calculus (Chapter 2) applied backwards, layer by layer.

It was discovered more than once:

| Year | Who | What |
|---|---|---|
| 1970 | **Seppo Linnainmaa** (Finland) | Master's thesis describing **reverse-mode automatic differentiation**, the general method behind backpropagation |
| 1974 | **Paul Werbos** (USA) | PhD thesis proposing to use it to train neural networks |
| 1986 | **David Rumelhart, Geoffrey Hinton, Ronald Williams** | "Learning representations by back-propagating errors" in *Nature*, which showed clearly that hidden layers learn useful internal features |

The 1986 paper, and the two-volume book *Parallel Distributed Processing* by Rumelhart, James McClelland and their group in the same year, brought neural networks back. Here is backpropagation solving the XOR problem that defeated the single perceptron:

```python
import numpy as np

rng = np.random.default_rng(42)
X = np.array([[0, 0], [0, 1], [1, 0], [1, 1]], dtype=float)
y = np.array([[0], [1], [1], [0]], dtype=float)

def sigmoid(z: np.ndarray) -> np.ndarray:
    return 1 / (1 + np.exp(-z))

W1 = rng.normal(0, 1, (2, 4))   # input -> 4 hidden units
b1 = np.zeros((1, 4))
W2 = rng.normal(0, 1, (4, 1))   # hidden -> 1 output
b2 = np.zeros((1, 1))
lr = 1.0

for epoch in range(5001):
    # forward pass
    h = np.tanh(X @ W1 + b1)
    out = sigmoid(h @ W2 + b2)
    loss = np.mean((out - y) ** 2)

    # backward pass: the chain rule, layer by layer
    d_out = 2 * (out - y) / len(X) * out * (1 - out)
    dW2 = h.T @ d_out
    db2 = d_out.sum(axis=0, keepdims=True)
    d_h = d_out @ W2.T * (1 - h ** 2)     # error sent back to the hidden layer
    dW1 = X.T @ d_h
    db1 = d_h.sum(axis=0, keepdims=True)

    # gradient descent step
    W2 -= lr * dW2
    b2 -= lr * db2
    W1 -= lr * dW1
    b1 -= lr * db1

    if epoch % 1000 == 0:
        print(f"epoch {epoch:4d}  loss {loss:.4f}")

print("predictions:", out.round(2).ravel())
```

```text
epoch    0  loss 0.2874
epoch 1000  loss 0.0010
epoch 2000  loss 0.0004
epoch 3000  loss 0.0002
epoch 4000  loss 0.0002
epoch 5000  loss 0.0001
predictions: [0.01 0.99 0.99 0.01]
```

The predictions are close to 0, 1, 1, 0: XOR is solved. Every network in Chapter 4 trains this way, only with millions or billions of weights and PyTorch doing the derivatives for you.

> **Common mistake:** Saying "Geoffrey Hinton invented backpropagation in 1986." The method of reverse-mode differentiation was published by Linnainmaa in 1970, and Werbos proposed it for neural networks in 1974. The 1986 paper by Rumelhart, Hinton and Williams made it widely known and showed what hidden layers could learn. In an interview, the accurate answer earns more respect than the popular one, and it shows that you know ideas often appear before their time.

### 1989: neural networks read handwriting

At Bell Labs, **Yann LeCun** and colleagues trained a **convolutional neural network** with backpropagation to read handwritten zip codes on US mail, published in 1989. It used small filters that slide over the image and share their weights, an idea inspired by studies of the visual cortex (Chapter 4). A later version, **LeNet-5**, described in 1998, read the amounts on bank cheques. It was one of the first neural networks used at scale in industry.

> **In one line:** The 1980s brought a business boom for hand-written rules and, quietly, the two tools that later beat them: associative networks and backpropagation.

## 12.7 The second winter and the statistical turn, 1987 to 2011

### Winter again

After the Lisp machine collapse, expert systems lost their shine. Many AI companies closed in the late 1980s and early 1990s, and the Fifth Generation project ended. Neural networks, despite backpropagation, also struggled: deeper networks were very hard to train, computers were slow and datasets were small. In the 1990s, saying you worked on "neural networks" could hurt a grant application.

### Statistics takes over, under new names

AI did not stop. It changed its name and its method. Researchers started treating intelligence as **making good guesses from data under uncertainty**, using probability and statistics with strong maths behind them. The word "AI" was often avoided; people said "machine learning", "data mining" or "pattern recognition".

| Year | Method | Why it mattered |
|---|---|---|
| 1988 | Judea Pearl's book on probabilistic reasoning | Bayesian networks made reasoning under uncertainty practical |
| 1992 to 1995 | **Support vector machines** (Boser, Guyon and Vapnik; Cortes and Vapnik 1995) | Strong theory, excellent results on small data |
| 1997 | **LSTM** (Sepp Hochreiter and Jürgen Schmidhuber) | A recurrent network that remembers over long sequences |
| 1997 | Deep Blue beats Kasparov | Search plus hand-tuned scoring, not learning |
| 2001 | **Random forests** (Leo Breiman) | Many decision trees voting, strong and easy to use |
| 2002 | Paul Graham's "A Plan for Spam" | Naive Bayes spam filters spread to email programs |
| 2000s | Statistical machine translation | Translation learned from millions of human-translated sentence pairs |

Chapter 3 teaches most of these methods. They powered spam filters, credit scoring, search ranking, recommendations and fraud detection, the first wave of AI that ordinary people used every day without being told.

> **Real-world example:** A **payments app like JazzCash or Easypaisa** could follow the same path the field did. At first, fraud checks are hand-written rules: block transfers over a limit at 3 a.m. from a new device. Rules are easy to explain to a regulator, but fraudsters learn them quickly. Next, a model such as a random forest or gradient boosting, trained on past transactions labelled as fraud or not, scores each transfer. It catches patterns no person wrote down. Later, an LLM could write a short explanation of each blocked transfer for the support team. Each step adds a newer era's method on top of the older one rather than throwing it away.

> **Difference:** **Deep Blue (1997) vs AlphaGo (2016).** Deep Blue beat Garry Kasparov at chess with special chips that searched around 200 million positions a second, guided by a scoring function that grandmasters helped tune by hand. It was symbolic AI with huge compute. AlphaGo beat Lee Sedol at Go, a game with far too many positions for brute-force search, by combining a smaller search with deep neural networks that learned to judge positions and suggest moves, first from human games and then by playing against itself. Deep Blue shows the power of search, AlphaGo shows the power of learning plus search. Modern reasoning models use a version of the same mix.

> **From the past:** In March 2004 **DARPA** held its first **Grand Challenge**, a race for robot cars with no driver across about 240 km of the Mojave Desert in the United States, with a prize of one million dollars. None of the 15 vehicles finished. The best one, from Carnegie Mellon, managed under 12 km before it got stuck. DARPA doubled the prize and ran the race again in October 2005. This time five vehicles finished. The winner, **Stanley** from Stanford University, led by **Sebastian Thrun**, used machine learning to tell drivable ground from obstacles, trained partly by watching a human driver. In eighteen months the field went from total failure to success. The lesson: a clear public goal, a fixed test and a second try can move a hard problem very fast. When your own AI feature fails its first evaluation, improve and re-run the same test instead of changing the goal.

### 2006 to 2011: deep learning gets ready

Three things came together quietly in these years.

1. **Better training tricks.** In 2006 **Geoffrey Hinton**, **Simon Osindero** and **Yee-Whye Teh** showed how to train **deep belief networks** one layer at a time, and the term "deep learning" spread. **Yoshua Bengio**'s group in Montreal and LeCun's group at New York University worked on the same problem. The three were later called the "godfathers of deep learning" and shared the 2018 Turing Award.
2. **GPUs.** In 2007 NVIDIA released **CUDA**, which let programmers use graphics cards for general maths. Neural network training is mostly matrix multiplication, and GPUs do thousands of those operations at once. Researchers found that training on GPUs could be tens of times faster than on CPUs.
3. **Big labelled data.** **Fei-Fei Li** and colleagues at Princeton and Stanford built **ImageNet**, presented in 2009: millions of images labelled by thousands of online workers into thousands of categories. From 2010 the yearly **ImageNet Large Scale Visual Recognition Challenge** (ILSVRC) gave everyone the same hard test.

In 2011 IBM's Watson won the quiz show *Jeopardy!* with a large pipeline of statistical methods, and Apple launched **Siri** on the iPhone 4S. AI was back in public view, but the big shift was still a year away.

> **In one line:** During the second winter AI survived as statistics under other names, and by 2011 the data, the GPUs and the training tricks for deep learning were all in place.

## 12.8 2012 to 2017: the deep learning revolution

### 2012: AlexNet

> **The problem it solved:** Before 2012, image recognition used features designed by hand: edge detectors, colour histograms and patterns with names like SIFT and HOG. Progress on ImageNet was slow, about one or two percentage points a year. In 2012 **Alex Krizhevsky**, **Ilya Sutskever** and **Geoffrey Hinton** of the University of Toronto entered **AlexNet**, a deep convolutional network with about 60 million parameters, trained on two NVIDIA GTX 580 graphics cards. It used ReLU activations (Chapter 4), dropout and data augmentation. It won with a top-5 error of **15.3%**, against **26.2%** for the second-best entry. A gap of almost 11 points convinced the computer vision community, almost overnight, to switch to deep learning.

"Top-5 error" means the share of images where the correct label was not among the model's five best guesses. Within three years, deep networks were matching people on this test.

```text
ILSVRC top-5 error of the winning entry (lower is better)

2011  hand-made features     ~26%   ##########################
2012  AlexNet (8 layers)     15.3%  ###############
2014  GoogLeNet, VGG          ~7%   #######
2015  ResNet (152 layers)     ~3.6% ####
```

The years after AlexNet moved fast. Large tech companies hired the academic teams: Google brought in Hinton's group, and Facebook set up an AI research lab led by LeCun. DeepMind, a London startup founded in 2010 by **Demis Hassabis**, **Shane Legg** and **Mustafa Suleyman**, was bought by Google in 2014.

### Words become vectors

In 2013 **Tomas Mikolov** and colleagues at Google published **word2vec**. It learned a vector for each word from huge amounts of text, so that words used in similar contexts got similar vectors. The famous example: the vector for "king" minus "man" plus "woman" lands close to "queen". Embeddings are the base of semantic search and RAG (Chapter 7).

### Sequence to sequence, and the first attention

In 2014 **Ilya Sutskever**, **Oriol Vinyals** and **Quoc Le** showed **sequence-to-sequence** learning: one LSTM reads a sentence into a vector, and a second LSTM writes the translation from that vector. Squeezing a whole sentence into one vector lost information on long sentences. The same year, **Dzmitry Bahdanau**, **Kyunghyun Cho** and **Yoshua Bengio** added **attention**: at each output word, the decoder looks back over all the input words and chooses which to focus on. Attention was invented as a patch for translation. Three years later it became the whole architecture.

In September 2016 Google switched Google Translate to a neural system for many language pairs, and quality jumped. The Georgetown promise of 1954 was, for many languages, finally close.

### Generating and going deeper

- **GANs** (2014, **Ian Goodfellow** and colleagues): two networks compete. A generator makes fake images, a discriminator tries to spot them, and both improve. GANs produced the first realistic generated faces.
- **ResNet** (2015, **Kaiming He** and colleagues at Microsoft Research): **residual connections** let a layer add its result to its input instead of replacing it, so signals and gradients pass through very deep networks. ResNet trained 152 layers and won ILSVRC 2015. Every transformer uses residual connections.
- **Frameworks**: Google released **TensorFlow** as open source in November 2015, and Facebook released **PyTorch** soon after. Training a network went from months of custom code to a few hundred lines of Python, which is the reason Chapter 1 teaches Python first.

### 2016: AlphaGo

In March 2016 DeepMind's **AlphaGo** beat **Lee Sedol**, one of the strongest Go players in the world, by four games to one in Seoul. Experts had expected this to take another decade. In 2017 **AlphaGo Zero** learned only by playing against itself, with no human games, and beat the earlier version. **AlphaZero** then used the same method to master chess and shogi too. Self-play reinforcement learning, Arthur Samuel's idea from 1959, now beat the best humans.

> **Real-world example:** A **food delivery app like foodpanda** has to predict how long each order will take to arrive. In a statistical-era design, an engineer would pick features by hand: distance, time of day, restaurant average prep time, and feed them to a gradient boosting model. A deep-learning-era design could also learn from raw signals such as the rider's GPS trace and the restaurant's recent order history, the way AlexNet learned from raw pixels instead of hand-made features. The deep model may be more accurate, but it needs much more data and is harder to debug. Many teams keep the simpler model as a baseline and only switch when the deep one wins on a fair test.

> **Difference:** **Hand-made features vs learned features.** In classic machine learning, a person decides what to measure, such as word counts in an email or edges in an image, and the model learns how to weigh those measurements. In deep learning, the network takes raw input (pixels, characters, audio samples) and learns its own features in its hidden layers. Learned features win when there is a lot of data and compute. Hand-made features still win on small tabular datasets, which is why gradient boosting (Chapter 3) remains a strong first choice for many business problems.

> **In one line:** From 2012 to 2017, deep networks trained on GPUs learned their own features and beat older methods in vision, speech, translation and games, one after another.

## 12.9 2017 to 2022: transformers and foundation models

### 2017: "Attention Is All You Need"

> **The problem it solved:** Recurrent networks such as LSTMs read text one token at a time. Each step had to wait for the step before, so training could not use the full power of GPUs, and information from the start of a long text faded by the end. In June 2017 eight researchers at Google, led by **Ashish Vaswani**, published "Attention Is All You Need". Their **transformer** removed recurrence completely. Every token looks at every other token at once through **self-attention**, so a whole sequence is processed in parallel. It trained faster and translated better than the best recurrent systems. Chapter 5 explains every part of it.

The transformer was designed for translation. Its real impact came from what happened when people made it very large and trained it on a simple task over enormous amounts of text.

### 2018 to 2020: pre-training at scale

| Year | Model | Who | What was new |
|---|---|---|---|
| 2018 | **GPT-1** | OpenAI (Alec Radford and colleagues) | Pre-train a transformer decoder on next-token prediction, then fine-tune it |
| 2018 | **BERT** | Google (Jacob Devlin and colleagues) | Pre-train an encoder by filling in hidden words; better search and classification |
| 2019 | **GPT-2** | OpenAI | 1.5 billion parameters; fluent paragraphs; release held back in stages |
| 2020 | **Scaling laws** | OpenAI (Jared Kaplan and colleagues) | Loss falls smoothly and predictably as model size, data and compute grow |
| 2020 | **GPT-3** | OpenAI (Tom Brown and colleagues) | 175 billion parameters; **in-context learning**: new tasks from a few examples in the prompt |

The scaling-laws paper changed how labs planned. If loss falls predictably with compute, you can decide in advance how large a model to train and expect it to be better. This turned AI progress partly into an engineering and money question: who can buy the most GPUs and data.

> **Difference:** **Pre-training vs instruction tuning.** **Pre-training** teaches a model language and world knowledge by having it predict the next token over trillions of tokens of text. The result, a **base model**, continues text but does not reliably follow instructions; ask it a question and it may write more questions. **Instruction tuning** then trains it on examples of instructions and good answers, and **RLHF** (reinforcement learning from human feedback) trains it further on human preferences between answers. This is what turns a text predictor into an assistant. Chapter 5 and Chapter 9 cover both steps in detail.

### Science, code and pictures

- **AlphaFold 2** (2020): at the CASP14 protein-structure competition in November 2020, DeepMind's AlphaFold 2, led by **John Jumper**, predicted the 3D shapes of proteins with accuracy close to laboratory methods. A 50-year-old problem in biology was largely solved. DeepMind and EMBL's European Bioinformatics Institute later published predicted structures for over 200 million proteins, free for any scientist.
- **CLIP** and **DALL·E** (January 2021, OpenAI): CLIP learned to match images with captions, and DALL·E generated images from text.
- **GitHub Copilot** (technical preview in June 2021): code suggestions in the editor from OpenAI's **Codex**, a GPT model trained further on code. It was the first AI tool that millions of developers used daily.
- **Chinchilla** (2022, DeepMind, Jordan Hoffmann and colleagues): a 70-billion-parameter model trained on far more data beat much larger models. The lesson: many models had been too big for the data they saw, and data matters as much as size.
- **Diffusion models**: networks that learn to remove noise from images step by step, then generate new images by starting from pure noise. **Stable Diffusion** (August 2022, from Stability AI with researchers from LMU Munich and Runway) released its weights, so anyone with a gaming GPU could generate images.

### InstructGPT and ChatGPT

In early 2022 OpenAI published **InstructGPT** (Long Ouyang and colleagues). Human labellers preferred the answers of a 1.3-billion-parameter InstructGPT model to those of the 175-billion-parameter GPT-3 base model. Training on human feedback mattered more than a hundred times more parameters for how helpful the model felt.

On **30 November 2022** OpenAI released **ChatGPT**, built the same way on a GPT-3.5 model, as a free web chat. In February 2023 Reuters reported a UBS study estimating that it had reached about 100 million monthly users in January, which made it the fastest-growing consumer app on record at the time. Every company, school and government suddenly had an AI question to answer.

> **Common mistake:** Believing ChatGPT was the first chatbot or the first large language model. Chatbots go back to ELIZA in 1966, and GPT-3 had been available through an API since 2020. What was new in ChatGPT was the combination: a model tuned with human feedback to follow instructions, a free and simple chat interface, and good enough quality that ordinary people found it useful on the first try. In product work this lesson matters: packaging and ease of use can turn an existing technology into a revolution.

> **In one line:** From 2017 to 2022, one architecture, the transformer, plus scale, plus human feedback, turned next-token prediction into a general-purpose assistant.

## 12.10 2023 to 2026: the generative AI boom

### 2023: the race begins

| When | Event |
|---|---|
| February 2023 | Meta releases **LLaMA** to researchers; the weights soon spread online |
| March 2023 | OpenAI releases **GPT-4**, which accepts images as well as text; Anthropic releases **Claude**; Google opens **Bard** |
| July 2023 | Meta releases **Llama 2** with a licence that allows most commercial use |
| September 2023 | **Mistral 7B** released under the Apache 2.0 licence |
| October 2023 | US President signs an executive order on AI safety |
| November 2023 | UK hosts the **AI Safety Summit** at Bletchley Park; 28 countries and the EU sign the Bletchley Declaration |
| December 2023 | Google announces **Gemini**, built to handle text, images, audio and video |

Developers started building on these models through APIs. Retrieval-augmented generation (Chapter 7), the RAG paper from 2020, became the standard way to connect a model to private documents. Frameworks such as LangChain and LlamaIndex grew very fast.

> **Difference:** **Open weights vs open source.** An **open-weight** model, such as Llama, Mistral, Qwen or DeepSeek, lets you download the trained weights and run the model yourself, under a licence that may limit some uses. **Open source** in the full sense, as defined by the Open Source Initiative, also means the freedom to use, study, change and share it for any purpose, and for AI it includes enough information about the training data and code to rebuild it. Most "open" LLMs are open-weight but not fully open source: you get the result of training, not the recipe. Check the licence before you ship a product on one.

### 2024: multimodal, reasoning and regulation

In 2024 the leading models became **multimodal**: one model that reads text, images and audio, and talks back with a voice in real time. Context windows grew to hundreds of thousands of tokens. Small open models became good enough to run on laptops.

In September 2024 OpenAI released **o1**, the first widely used **reasoning model**. It was trained with reinforcement learning to produce a long chain of thought before answering, and it did much better on maths and coding problems when allowed to "think" longer. This added a new axis of scale: instead of only spending compute on training, you could spend it at answer time.

> **Difference:** **A chat model vs a reasoning model.** A chat model starts writing its answer at once, one token after another. A reasoning model first writes a long internal chain of thought (often hidden from the user), checks and corrects itself, and then answers. Reasoning models are usually more accurate on multi-step problems such as maths, code and planning, but they are slower and cost more per answer, because the thinking tokens are also generated and billed. For a simple lookup or a short reply, a chat model is often the better choice; Chapter 6 shows how to choose per request.

On 1 August 2024 the **EU AI Act** entered into force, the first broad AI law in a major economy. It sorts AI uses by risk: some uses are banned, "high-risk" uses such as hiring, credit scoring and medical devices get strict duties, and providers of general-purpose AI models must publish information about them. Its rules apply in stages: the bans from February 2025, the general-purpose model rules from August 2025, most other rules from August 2026, and some high-risk rules later after a 2026 amendment, with full effect planned by 2028.

> **From the past:** In October 2024 the Nobel Prizes recognised AI twice in two days. On 8 October the **Nobel Prize in Physics** went to **John Hopfield** and **Geoffrey Hinton** "for foundational discoveries and inventions that enable machine learning with artificial neural networks", the Hopfield network and the Boltzmann machine of section 12.6. On 9 October half of the **Nobel Prize in Chemistry** went to **Demis Hassabis** and **John Jumper** of Google DeepMind for AlphaFold's protein structure prediction, and the other half to **David Baker** for computational protein design. Work that was out of fashion in the 1970s and 1990s had become prize-winning science. Hinton used his Nobel interviews to warn about the risks of AI, as he had done since leaving Google in 2023. The lesson: an idea that is unpopular today can still be right, and the people who know a technology best are often the most careful about it.

In November 2024 Anthropic published the **Model Context Protocol** (MCP), an open standard for connecting AI applications to tools and data sources through "servers" (Chapter 8). Within a year most major AI tools supported it.

### 2025: cheaper reasoning, agents and standards

> **From the past:** On 20 January 2025 the Chinese company **DeepSeek** released **DeepSeek-R1**, a reasoning model with open weights under the MIT licence, together with a paper explaining how it had been trained with reinforcement learning. It performed close to the best closed reasoning models on many maths and coding tests, and the company said that training its base model had cost far less than rivals were assumed to spend. Within a week its chat app topped the US App Store. On 27 January investors feared that the huge spending on AI chips might not be needed, and **NVIDIA**'s share price fell about 17% in one day, wiping out close to 600 billion US dollars of market value, the largest one-day loss for any company in US stock-market history at that time. The lesson for an engineer: efficiency gains can change the economics of AI overnight. Design your system so you can swap the model behind it, because the cheapest good model this year may not be the one you started with.

Other events of 2025:

- In March 2025 **Andrew Barto** and **Richard Sutton** received the 2024 **Turing Award** for the foundations of **reinforcement learning**, the method behind AlphaGo, RLHF and reasoning models.
- In August 2025 OpenAI released **gpt-oss**, its first open-weight models since GPT-2, and two days later **GPT-5**, which routes each request between a fast model and a deeper reasoning model.
- Coding agents that read a whole repository, run commands and open pull requests became common tools for software teams.
- In December 2025 Anthropic donated MCP to the new **Agentic AI Foundation** under the Linux Foundation, co-founded with OpenAI and Block. OpenAI contributed **AGENTS.md**, a standard instruction file for coding agents. Agents now had shared, vendor-neutral standards, the way the web has HTTP.

### 2026: where things stand at the time of writing

At the time of writing (December 2026), new frontier models from OpenAI, Anthropic, Google, Meta, xAI, DeepSeek, Alibaba's Qwen team and Mistral appear every few weeks, so this book does not try to list them or rank them. The visible trends are steadier than the model names:

- **Agents** that work for minutes or hours on a task, use tools through standards such as MCP, and hand results back for human review.
- **Reasoning** as a setting you choose per request, trading cost and speed for accuracy.
- **Open-weight models** that trail the best closed models by months, not years.
- **Small models** running on phones and laptops for privacy and low cost.
- **Regulation** moving from principles to enforcement, with most rules of the EU AI Act applying from August 2026.
- **Energy and data centres** becoming a limit: the electricity, chips and cooling for training and serving models are now planned years ahead.

> **Looking ahead:** Expect the price of a given level of model quality to keep falling quickly, as it has every year since 2022, through better training methods, smaller distilled models and cheaper chips. The capability you pay a lot for today will likely be cheap within a year or two. For you this means designing around **evaluation and model swapping**: keep your own test set (Chapter 9), wrap model calls behind one interface, and re-test new models when they appear instead of rewriting your app.

> **Real-world example:** An **online store like Daraz** could show the whole history of AI in one search box. In a symbolic-era design, search matches the exact words typed. In a statistical-era design, a ranking model learns from clicks and purchases which results to show first. In a deep-learning-era design, embeddings (Chapter 7) let "joggers ke liye joote" find "running shoes" even with no shared words. In an LLM-era design, an assistant answers "which phone under 50,000 rupees has the best camera?" by retrieving product data and writing a comparison, with links to the real listings so the shopper can check. A good store keeps all four layers, because the older ones are faster, cheaper and easier to debug.

> **In one line:** Since 2023 AI has become a product race and a policy question at the same time, with multimodal models, reasoning models, open weights, agents and the first serious laws.

## 12.11 The lessons that keep repeating

### The bitter lesson

In March 2019 Richard Sutton published a short essay called **"The Bitter Lesson"**. His argument: over seventy years, AI methods that build in human knowledge give quick early wins, but in the long run they are beaten by general methods, **search and learning**, that make better use of growing computation. Chess (Deep Blue's search), Go (AlphaGo's learning plus search), speech recognition and computer vision all followed this path. The lesson is "bitter" because researchers keep spending years building in clever knowledge that scale later makes unnecessary.

> **Key idea:** When you choose between a hand-crafted solution and a general learning method, the hand-crafted one usually wins on small data and short deadlines, and the general method usually wins as data and compute grow. Pick based on where your project will be in two years, not only today.

### Moravec's paradox

In his 1988 book *Mind Children*, the robotics researcher **Hans Moravec** pointed out something odd: it is comparatively easy to make computers play chess at adult level, and very hard to give them the perception and movement skills of a one-year-old. Skills that evolution polished over millions of years, such as seeing, walking and picking up a cup, feel effortless to us and are hard for machines. Abstract skills we find hard, such as maths and chess, are recent for humans and easier for machines. In 2026 this is still partly true: language models write essays while household robots are still limited.

### The AI effect

A saying often credited to **Larry Tesler** puts it this way: "AI is whatever hasn't been done yet." Once a problem is solved, people stop calling it AI. Route finding, spam filtering, chess, spelling correction and face unlock were all AI research problems. Today they are "just software".

> **Common mistake:** Treating a jump on one benchmark as proof of general intelligence. History is full of systems that reached human level on one test and failed just outside it: SHRDLU in its blocks world, Deep Blue at chess, ImageNet models that broke on slightly different photos. Benchmarks also leak into training data, so a high score can reflect memory instead of skill. When you read "model X beats humans at Y", ask what exactly was tested, whether the test data could have been seen in training, and how the model does on your own examples.

> **Difference:** **Narrow AI vs general AI.** **Narrow AI** does one kind of task well: recognising faces, recommending films, playing Go. **Artificial general intelligence** (AGI) would match people across almost all thinking tasks and learn new ones as flexibly as we do. Every system before 2020 was clearly narrow. Today's large models are much broader, since one model writes, codes, translates and reads images, but they still fail in ways people do not, such as confident mistakes and weak long-term memory. Whether and when AGI will arrive is debated by experts, and there is no agreed test for it. In your work, judge a system by what it does reliably on your tasks, not by a label.

### Symbols and neurons meet again

The old contest from section 12.1 has partly ended in cooperation. A modern AI system often looks like this:

```text
                 +----------------------------+
 user message -->|  LLM (connectionist)       |
                 |  understands, plans, writes|
                 +-------------+--------------+
                               |
             tool call with a strict JSON schema
                               |
                               v
                 +----------------------------+
                 |  Tools (symbolic)          |
                 |  SQL queries, calculators, |
                 |  business rules, search    |
                 +-------------+--------------+
                               |
                      exact results back
                               |
                               v
                 +----------------------------+
                 |  Guardrails (symbolic)     |
                 |  validation, permissions,  |
                 |  "never do X" rules        |
                 +----------------------------+
```

The neural part handles messy language. The symbolic parts handle exact facts, maths and rules. Researchers call deliberate combinations of the two **neuro-symbolic AI**. Part V (Chapters 13 to 17) goes back to where the connectionist school started, the living brain, and shows which of its ideas AI copied and which it still lacks.

> **Looking ahead:** Expect more systems that pair learned models with exact tools: maths solvers that check a model's proof, code that runs a model's plan in a sandbox, and databases that answer the factual parts of a question. The reason is the same one that ended expert systems, seen from the other side: neural networks are flexible but not exact, and many business tasks need exactness. Learn to design clean tool interfaces and validation layers (Chapter 8); that skill will matter whichever model you use.

## 12.12 Using history to judge AI announcements

Every week brings a claim like "this model reasons like a PhD" or "agents will replace developers next year". History gives you a short checklist.

| Question | Why history says to ask it | Example from the past |
|---|---|---|
| Was it tested on inputs the builders did not choose? | Hand-picked demos hide failures | Georgetown-IBM, 1954 |
| Does it work outside a small, clean world? | Toy worlds hide the explosion of real cases | SHRDLU, Shakey |
| Does it improve with more data and compute? | General methods win in the long run | The bitter lesson |
| What does it cost to keep it working? | Upkeep, not the demo, killed expert systems | XCON, Lisp machines |
| Could the test data have been seen in training? | Benchmarks leak and saturate | Many LLM benchmarks |
| Is the headline describing today or a hoped-for future? | Overclaiming caused backlashes | The 1958 perceptron press event |
| Who is accountable if it is wrong? | Responsibility blocked adoption before | MYCIN |

> **Tip:** When someone shows you an AI demo, ask to type three inputs of your own: one normal, one unusual and one deliberately tricky. Five minutes of this tells you more than an hour of slides, and it is exactly the test the Georgetown audience never got to run.

> **Real-world example:** A **hospital** is offered an AI tool that "reads X-rays as well as radiologists". Using the checklist, its IT team would ask: was it tested on X-rays from machines and patients like ours, or only on the vendor's dataset? How does it do on rare conditions? What happens when it is unsure? Who signs the report? Does the hospital's data leave the building? These questions are not anti-AI. They are what separates a tool that helps doctors from another MYCIN that never reaches patients.

> **Looking ahead:** Expect evaluation to become a job of its own. As models change every few weeks and laws such as the EU AI Act require documentation and testing for high-risk uses, companies will need people who can build test sets, measure quality, find failure cases and write clear reports. The engineer who can say "on our 500 real cases, the new model is 4 points better and twice as expensive" will be trusted more than the one who quotes a leaderboard.

## 12.13 Putting it all together: one problem, four eras

To feel the history instead of only reading it, solve one problem the way each era would have: deciding whether an SMS is a scam, as in **ScamShield AI**, a Flutter app with a FastAPI backend that flags scam messages in English, Urdu and Roman Urdu.

```text
scam-history/
├── pyproject.toml     # dependencies: scikit-learn, openai
├── eras.py            # timeline data and a small summary
├── compare.py         # rules (1980s) vs learned model (1990s-2010s)
└── llm_check.py       # an LLM classifier (2020s)
```

Create the project:

```bash
uv init scam-history
cd scam-history
uv add scikit-learn openai
```

### Step 1: the timeline as data

Start by turning this chapter's eras into data, a habit you will use for any analysis. `eras.py` stores each era as a dataclass (Chapter 1, section 1.12) and adds up boom and winter years:

```python
from collections import Counter
from dataclasses import dataclass

@dataclass(frozen=True)
class Era:
    name: str
    start: int
    end: int
    school: str          # "symbolic", "connectionist", "statistical" or "both"
    mood: str            # "boom" or "winter"

ERAS = [
    Era("Birth of the field", 1943, 1956, "both", "boom"),
    Era("Golden years of symbolic AI", 1956, 1974, "symbolic", "boom"),
    Era("First AI winter", 1974, 1980, "symbolic", "winter"),
    Era("Expert systems boom", 1980, 1987, "symbolic", "boom"),
    Era("Second AI winter", 1987, 1993, "symbolic", "winter"),
    Era("Statistical machine learning", 1993, 2012, "statistical", "boom"),
    Era("Deep learning", 2012, 2017, "connectionist", "boom"),
    Era("Transformers and LLMs", 2017, 2026, "connectionist", "boom"),
]

years = Counter()
for era in ERAS:
    years[era.mood] += era.end - era.start
    print(f"{era.start}-{era.end}  {era.end - era.start:2d} yrs  "
          f"{era.mood:6s}  {era.name}")

total = sum(years.values())
print(f"\nBoom years: {years['boom']}, winter years: {years['winter']}, "
      f"winter share: {years['winter'] / total:.0%}")
```

```bash
uv run python eras.py
```

```text
1943-1956  13 yrs  boom    Birth of the field
1956-1974  18 yrs  boom    Golden years of symbolic AI
1974-1980   6 yrs  winter  First AI winter
1980-1987   7 yrs  boom    Expert systems boom
1987-1993   6 yrs  winter  Second AI winter
1993-2012  19 yrs  boom    Statistical machine learning
2012-2017   5 yrs  boom    Deep learning
2017-2026   9 yrs  boom    Transformers and LLMs

Boom years: 71, winter years: 12, winter share: 14%
```

The era boundaries are rough, and historians draw them differently by a few years. The point is the shape: winters were short compared with booms, but each one changed which school of AI was in charge. Try changing the end of the second winter to 1997, the year of Deep Blue, and see how the share moves.

### Step 2: hand-written rules against a learned model

`compare.py` puts a 1980s-style rule system next to a 1990s-to-2010s-style statistical model (TF-IDF features plus logistic regression, Chapter 3) on the same messages:

```python
import re

from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.linear_model import LogisticRegression
from sklearn.pipeline import make_pipeline

TRAIN = [
    ("Congratulations! You won a prize, claim now at bit.ly/xyz", 1),
    ("Your account is blocked. Send your PIN to unlock it", 1),
    ("Mubarak ho! Aap ka inaam nikla hai, link par click karein", 1),
    ("Urgent: verify your CNIC today or your SIM will close", 1),
    ("Free gift card waiting, reply with your bank details", 1),
    ("Ammi, I will be home by 8, keep dinner warm", 0),
    ("Meeting moved to 3 pm, see you in room 4", 0),
    ("Your foodpanda order is on the way", 0),
    ("Kal class nahi hai, sir ne cancel kar di", 0),
    ("Thanks for the notes, they helped a lot", 0),
]
TESTS = [
    "Aap ka inaam nikla hai, abhi claim karein",
    "Send your PIN to verify the account",
    "See you at dinner tonight",
]

# Era 1 (1980s style): rules written by hand
SCAM_RULES = [r"\bprize\b", r"\bwon\b", r"\bpin\b", r"bit\.ly"]

def rule_based(message: str) -> bool:
    return any(re.search(rule, message.lower()) for rule in SCAM_RULES)

# Era 2 (1990s to 2010s style): learn word weights from labelled examples
texts, labels = zip(*TRAIN)
model = make_pipeline(TfidfVectorizer(ngram_range=(1, 2)), LogisticRegression())
model.fit(texts, labels)

for message in TESTS:
    p = model.predict_proba([message])[0][1]     # probability of "scam"
    print(f"rules={rule_based(message)!s:5}  ml={p:.2f}  {message}")
```

```bash
uv run python compare.py
```

```text
rules=False  ml=0.57  Aap ka inaam nikla hai, abhi claim karein
rules=True   ml=0.55  Send your PIN to verify the account
rules=False  ml=0.47  See you at dinner tonight
```

Read the output like a historian. The rules miss the Roman Urdu prize scam, because nobody wrote a rule for "inaam": that is the brittleness that ended expert systems. The learned model gives it a higher scam score than the dinner message, because "inaam" appeared in a scam example during training. With only ten training messages its scores are close to 0.5 and it is not confident; with ten thousand it would be. That is the statistical era's promise and its price: it learns from data, so it needs data.

### Step 3: the LLM era

`llm_check.py` asks a large language model, which was pre-trained on text in many languages and never saw your ten examples:

```python
import json
import os

from openai import OpenAI

client = OpenAI()  # reads OPENAI_API_KEY from the environment
MODEL = os.environ.get("OPENAI_MODEL", "gpt-5-mini")

INSTRUCTIONS = (
    "You check SMS messages from Pakistan for scams. Messages may be in English, "
    "Urdu or Roman Urdu. Reply with JSON only: "
    '{"scam": true or false, "reason": "one short sentence in English"}'
)

def llm_check(message: str) -> dict:
    response = client.responses.create(
        model=MODEL,
        instructions=INSTRUCTIONS,
        input=message,
    )
    return json.loads(response.output_text)

if __name__ == "__main__":
    print(llm_check("Aap ka inaam nikla hai, abhi claim karein"))
```

```bash
export OPENAI_API_KEY="sk-..."     # never put the key in the code (Chapter 1, section 1.18)
uv run python llm_check.py
```

The model will very likely mark the message as a scam and give a reason such as an unexpected prize with a request to act now. The exact wording changes from run to run. For production, use structured outputs with a JSON schema instead of asking for "JSON only" in the prompt (Chapter 6), and test the model on a labelled set before trusting it (Chapter 9).

### What the three eras teach

| | Rules (1980s) | Learned model (1990s to 2010s) | LLM (2020s) |
|---|---|---|---|
| Needs labelled data | No | Yes, a lot | No for a start; yes for testing |
| Handles new wording | No | Partly | Well |
| Explains itself | Fully (rule fired) | Partly (word weights) | Writes a reason, which may not be the true cause |
| Cost per message | Almost zero | Almost zero | An API call |
| Speed | Microseconds | Milliseconds | Hundreds of milliseconds or more |
| Main risk | Misses anything new | Needs retraining as scams change | Cost, latency, prompt injection, confident mistakes |

> **Real-world example:** A production version of **ScamShield AI** could use all three eras in a chain. Cheap rules catch known scam links and phone numbers instantly. A small trained classifier scores the rest in milliseconds on the server. Only uncertain messages, for example scores between 0.3 and 0.7, go to the LLM, which also writes a short explanation in Urdu or English for the user. This keeps costs low and answers fast, and it uses each era's method where it is strongest. It is the history of AI arranged as a pipeline.

> **Looking ahead:** Expect AI agents to take on longer tasks with less supervision, from hours-long coding jobs to booking and paperwork. The history of the field suggests the limits will come from the same places as before: unexpected cases outside the test set, the cost of running at scale, and the question of who is responsible for a mistake. Learn now to design agents with clear permissions, logs and human approval for risky actions (Chapter 8). Those skills will matter more, not less, as agents become more capable.

> **Looking ahead:** Expect the history of this decade to be written partly about energy and hardware. Training and serving large models already need dedicated power plants and long-term chip contracts, and efficiency results like DeepSeek-R1's can shift billions of dollars in a day. Methods that need less compute, such as smaller distilled models, quantisation (Chapter 9) and better retrieval instead of bigger models, are likely to keep gaining value. Learning to measure and reduce the cost of your own AI features is a skill that will outlast any single model.

## AI history cheat sheet

| Year | Event | Why it matters |
|---|---|---|
| 1843 | Ada Lovelace's notes on the Analytical Engine | First program; "the Engine originates nothing" |
| 1854 | Boole, *The Laws of Thought* | Logic as algebra of true and false |
| 1943 | McCulloch and Pitts neuron | First model neuron; networks compute logic |
| 1950 | Turing, "Computing Machinery and Intelligence" | The imitation game; "child machine" idea |
| 1954 | Georgetown-IBM translation demo | Early hype from a hand-picked demo |
| 1956 | Dartmouth workshop; Logic Theorist | The field gets its name and first program |
| 1958 | Rosenblatt's perceptron; McCarthy's LISP | First learning machine; the AI language |
| 1959 | Samuel's checkers program | "Machine learning"; self-play |
| 1966 | ELIZA; ALPAC report | The ELIZA effect; translation funding cut |
| 1966-72 | Shakey at SRI | Planning, STRIPS and A\* |
| 1969 | Minsky and Papert, *Perceptrons* | Limits of single layers; neural nets cool |
| 1970 | Linnainmaa's reverse-mode differentiation | The maths behind backpropagation |
| 1973 | Lighthill report | First AI winter in the UK |
| 1970s-80s | MYCIN, XCON | Expert systems in medicine and business |
| 1982 | Hopfield network | Memory as an energy valley |
| 1986 | Rumelhart, Hinton and Williams | Backpropagation made widely known |
| 1987 | Lisp machine market collapses | Second AI winter begins |
| 1989 | LeCun's convolutional network reads zip codes | CNNs in real use |
| 1997 | Deep Blue beats Kasparov; LSTM | Search at scale; memory in sequences |
| 2005 | Stanley wins the DARPA Grand Challenge | Learning drives a car across the desert |
| 2006 | Deep belief networks | "Deep learning" returns |
| 2009 | ImageNet | Big labelled data for vision |
| 2012 | AlexNet: 15.3% vs 26.2% top-5 error | The deep learning era begins |
| 2013 | word2vec | Words as vectors |
| 2014 | GANs; seq2seq; attention | Generation and the first attention |
| 2015 | ResNet; TensorFlow | Very deep networks; open frameworks |
| 2016 | AlphaGo beats Lee Sedol | Learning plus search wins at Go |
| 2017 | The transformer | The architecture of modern AI |
| 2018 | BERT; GPT-1 | Pre-training on large text |
| 2020 | GPT-3; scaling laws; AlphaFold 2 | Scale gives in-context learning; protein folding |
| 2022 | InstructGPT; Stable Diffusion; ChatGPT | Human feedback; open image models; AI for everyone |
| 2023 | GPT-4, Claude, Llama 2, Gemini; Bletchley | Multimodal frontier models; open weights; safety summits |
| 2024 | o1; EU AI Act; Nobel Prizes; MCP | Reasoning models; first big AI law; agent tools |
| 2025 | DeepSeek-R1; GPT-5; Agentic AI Foundation | Cheap open reasoning; shared agent standards |

## Chapter summary

- AI history repeats a pattern: a method finally works on a real task, a boom and hype follow, a hard limit appears, funding collapses in a winter, and useful parts survive under new names until more data and compute bring the next boom.
- Two schools compete through the whole story: **symbolic AI** (rules and logic written by people) and **connectionist AI** (networks that learn from data). Modern systems combine them.
- The ideas came before computers: Aristotle's syllogisms, Boole's logic, Babbage's engine and Lovelace's notes.
- **1943 to 1956**: the McCulloch–Pitts neuron, Turing's imitation game, the Georgetown-IBM demo, the Logic Theorist and the Dartmouth workshop, which named the field.
- **1956 to 1974**: search, the General Problem Solver, LISP, Rosenblatt's perceptron, Samuel's checkers, ELIZA, SHRDLU and Shakey. *Perceptrons* (1969) showed the limits of single-layer networks.
- **First winter** (about 1974 to 1980): the combinatorial explosion, tiny computers and missing common sense, with the ALPAC and Lighthill reports cutting funding.
- **1980s**: expert systems such as MYCIN and XCON boomed, then failed on the knowledge bottleneck, brittleness and upkeep. Hopfield networks and backpropagation (Linnainmaa 1970, Werbos 1974, Rumelhart, Hinton and Williams 1986) prepared the comeback of neural networks.
- **Second winter and the statistical turn**: SVMs, random forests, LSTMs, Bayesian methods and statistical translation powered everyday products under names other than "AI".
- **2012 to 2017**: GPUs, ImageNet and AlexNet started the deep learning era, followed by word2vec, GANs, attention, ResNet, AlphaGo and the transformer.
- **2018 to 2022**: pre-training, scaling laws, GPT-3, AlphaFold 2, diffusion models, InstructGPT and ChatGPT.
- **2023 to 2026**: frontier and open-weight models, multimodal and reasoning models, agents and MCP, the EU AI Act, and Nobel Prizes for neural network and protein-structure research.
- Repeating lessons: the **bitter lesson** (general methods that scale win), **Moravec's paradox** (perception is harder than chess), the **AI effect**, and the danger of demos and single benchmarks.

## Key terms

| Term | Simple meaning |
|---|---|
| AI winter | A long period of collapsed funding and interest after broken promises |
| Symbolic AI | AI built from rules and symbols written by people; also called GOFAI |
| Connectionist AI | AI built from networks of simple units that learn their connection weights |
| McCulloch–Pitts neuron | The 1943 model neuron: weighted on/off inputs and a threshold |
| Turing test | Turing's imitation game: can a judge tell the machine from a human by text? |
| Dartmouth workshop | The 1956 summer meeting that named and started the field of AI |
| Heuristic | A rule of thumb that guides a search towards promising options |
| Combinatorial explosion | The very fast growth in possibilities as a problem gets larger |
| Perceptron | Rosenblatt's 1958 learning neuron that adjusts its weights from errors |
| XOR problem | A simple pattern a single perceptron cannot learn, needing a hidden layer |
| ELIZA effect | The tendency to believe a program understands you because it reuses your words |
| Microworld | A small, simplified world, such as a table of blocks, used to test AI programs |
| Expert system | A program that applies hand-written expert rules to the facts of a case |
| Forward chaining | Repeatedly firing rules whose conditions are met until nothing new is learned |
| Knowledge bottleneck | The slow, costly work of getting rules out of experts' heads |
| Hopfield network | A network that stores patterns as low-energy states and recalls them from parts |
| Backpropagation | Computing every weight's share of the error with the chain rule, going backwards |
| ImageNet | A dataset of millions of labelled images and the yearly challenge built on it |
| AlexNet | The 2012 deep convolutional network that started the deep learning era |
| Transformer | The 2017 architecture built on self-attention, used by modern LLMs |
| Scaling laws | Regular rules for how model loss falls as size, data and compute grow |
| Foundation model | A large model pre-trained on broad data and adapted to many tasks |
| RLHF | Reinforcement learning from human feedback, used to make models helpful |
| Reasoning model | A model trained to think step by step at length before answering |
| Open-weight model | A model whose trained weights can be downloaded and run |
| The bitter lesson | Sutton's observation that general search and learning beat built-in knowledge over time |
| Moravec's paradox | Perception and movement are harder for machines than abstract reasoning |
| AI effect | The habit of no longer calling a solved problem "AI" |
| Neuro-symbolic AI | Systems that combine neural networks with exact symbolic tools and rules |

## Exercises

1. Draw your own version of the boom-and-winter cycle from section 12.1 and label each stage with one real event from this chapter.
2. Extend the McCulloch–Pitts code to build XOR by combining AND, OR and NOT neurons in two layers. Explain why this works when a single perceptron cannot learn XOR.
3. Run the perceptron code with `epochs=100` on XOR. Print the weights after every epoch and describe what happens.
4. Add five new rules to the mini ELIZA, including one that responds to Roman Urdu words such as "pareshan" (worried). Ask a friend to chat with it for two minutes and write down whether they felt understood.
5. Extend the forward-chaining expert system with ten rules for a simple problem you know, such as diagnosing why a laptop will not start. Then write three cases that your rules handle wrongly. What does this show about expert systems?
6. Change the Hopfield code to store three letters (T, L and X). Damage each one by 4, 6 and 8 pixels and record when recall fails. Explain the result using the idea of energy valleys.
7. In the XOR backpropagation code, change the number of hidden units to 1, 2 and 8, and the learning rate to 0.1 and 5. Record the final loss each time and explain what you see.
8. Read Turing's 1950 paper "Computing Machinery and Intelligence" (it is free online). List three objections he answers, and say whether each is still raised about LLMs today.
9. Pick one "From the past" box from this chapter and write a one-page case study for your team: what was claimed, what happened, and one rule you will follow because of it.
10. Add twenty more labelled messages to `compare.py`, including Urdu and Roman Urdu scams, and measure accuracy on ten new test messages for the rules and the model.
11. Complete `llm_check.py` with structured outputs (Chapter 6) and run it on the same ten test messages. Compare accuracy, speed and cost per message with the other two methods in a table.
12. Build the three-stage pipeline from the last Real-world example: rules first, then the classifier, then the LLM only for uncertain messages. Measure what share of messages reach the LLM.
13. Choose one current AI announcement from the news. Apply the checklist from section 12.12 and write a half-page judgement.
14. Write a ten-minute talk, with slides or notes, called "Seventy years of AI in ten events" for students who have never studied AI, choosing your own ten events and explaining why each one mattered.

## Interview questions

> **Interview:** What is an AI winter, and what caused the two major ones?

An AI winter is a period when funding, jobs and public interest in AI collapse because results fell far short of promises. The first, roughly from the mid-1970s to 1980, followed the optimism of the 1960s: symbolic programs worked in small, clean worlds but hit the combinatorial explosion on real problems, computers were tiny, and programs had no common sense. The ALPAC report of 1966 cut US machine translation funding, and the Lighthill report of 1973 led to cuts in the UK. The second came in the late 1980s, when expert systems proved costly to build and maintain, broke on cases outside their rules, and the market for Lisp machines collapsed as cheaper workstations arrived. In both cases useful parts survived, such as search algorithms and rule engines, but under other names.

> **Interview:** Why could a single perceptron not learn XOR, and how was the problem solved?

A single perceptron computes a weighted sum and a threshold, which draws one straight line (or a flat plane) through the input space. XOR's positive cases, (0,1) and (1,0), sit on opposite corners from its negative cases, so no single straight line can separate them. Minsky and Papert proved limits like this in 1969. The solution is a network with a hidden layer, which can combine two lines into a more complex boundary. Training such a network needs a way to assign credit to hidden weights, which is backpropagation: the chain rule applied from the output back through the layers. Linnainmaa described the method in 1970, Werbos proposed it for neural networks in 1974, and Rumelhart, Hinton and Williams made it widely known in 1986.

> **Interview:** What changed in 2012, and why did deep learning succeed then and not in the 1990s?

In 2012 AlexNet won the ImageNet challenge with a 15.3% top-5 error, against 26.2% for the next entry, using a deep convolutional network trained on two GPUs. The core ideas, convolutional networks and backpropagation, existed in the late 1980s. What had changed were three things that came together: big labelled data in ImageNet, cheap parallel compute in GPUs programmable through CUDA, and training improvements such as ReLU activations and dropout. In the 1990s datasets were small and computers slow, so deep networks could not show their advantage, and simpler methods with better theory, such as SVMs, won instead.

> **Interview:** Explain the difference between symbolic and connectionist AI, and how modern systems use both.

Symbolic AI represents knowledge as symbols and rules written by people, and reasons with logic or search. It is exact and explainable but brittle and costly to build. Connectionist AI uses networks of simple units whose connection weights are learned from data. It handles messy inputs such as language and images and improves with scale, but it is harder to explain and can be confidently wrong. Modern LLM applications combine them: the neural model understands the request and plans, while symbolic components such as SQL queries, calculators, JSON schemas, business rules and permission checks provide exact results and safety limits. This combination is often called neuro-symbolic AI.

> **Interview:** What is the transformer and why did it replace recurrent networks?

The transformer, introduced in "Attention Is All You Need" by Vaswani and colleagues at Google in 2017, is a neural network architecture built on self-attention: every token looks at every other token in the sequence and learns how much weight to give each. Recurrent networks such as LSTMs processed tokens one after another, so training could not be parallelised well on GPUs and information from early tokens faded over long sequences. The transformer processes the whole sequence at once, trains much faster on GPUs and captures long-range relationships better. Those properties made it practical to scale models to billions of parameters, which led to BERT, the GPT series and today's LLMs.

> **Interview:** What is "the bitter lesson", and how would you apply it when designing an AI feature?

The bitter lesson is Richard Sutton's 2019 observation that, over the history of AI, methods that build in human knowledge win early but are eventually beaten by general methods, search and learning, that make better use of growing compute. Chess, Go, speech and vision all followed this path. When designing a feature, I would use it as a warning against piling up hand-written special cases, for example a huge prompt or an `if` chain of exceptions, when a learned approach could improve with more data. I would still use rules where exactness and auditability matter, and I would weigh the time horizon: hand-crafted solutions are often right for a quick launch with little data, while general learning methods pay off as data grows.

> **Interview:** ChatGPT was not the first chatbot or the first LLM. Why was it so important?

Chatbots go back to ELIZA in 1966, and GPT-3 had been available through an API since 2020. ChatGPT, released on 30 November 2022, mattered because it combined three things: a model tuned with human feedback to follow instructions and hold a conversation, a free and simple chat interface that needed no technical knowledge, and quality high enough to be useful on the first try for writing, explaining and coding. It reached an estimated 100 million monthly users within about two months, which forced every company, school and government to respond. For developers, it showed that packaging and ease of use can be as important as the model itself.

> **Interview:** How do you evaluate a claim that a new AI model is a breakthrough?

I start by separating the demo from the evidence. I ask whether it was tested on inputs the builders did not choose, because hand-picked demos have misled people since the Georgetown-IBM translation demo of 1954. I check whether the benchmark could have leaked into training data and whether it measures the skill I care about. I look for results outside a narrow setting, since systems like SHRDLU worked perfectly in a toy world and failed outside it. Then I run the model on my own labelled test set, compare quality, cost and latency with what we use now, and think about upkeep and accountability. If it wins on our real cases at an acceptable cost, it is a breakthrough for us; otherwise it is news.

> **Interview:** What were expert systems, and what lessons from them apply to LLM applications today?

Expert systems, popular in the 1980s, stored specialists' knowledge as hundreds or thousands of hand-written IF-THEN rules and applied them with an inference engine. Examples include MYCIN for blood-infection treatment and XCON for configuring DEC computer orders. They were explainable and worked well in narrow areas, but they suffered from the knowledge bottleneck, brittleness on unexpected cases and rising upkeep as rules interacted. The same risks appear in LLM apps when teams keep adding special cases to a system prompt or a chain of rules: the prompt grows, behaviours conflict and nobody can predict the effect of a change. The lessons are to keep rules for what needs exactness, use learning or retrieval for variety, version and test prompts like code, and measure on a fixed evaluation set after every change.
