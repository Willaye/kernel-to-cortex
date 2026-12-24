# Chapter 15: How the Brain Learns and Remembers

Every AI system in this book learns by changing numbers. A neural network changes its weights with gradient descent (Chapter 2, section 2.13). An LLM keeps a conversation in its context window and forgets it when the request ends (Chapter 5, section 5.13). A RAG system stores facts outside the model and looks them up (Chapter 7). An agent writes notes into a database so that it can find them next week (Chapter 8, section 8.7). Each of these is an engineering answer to the questions your brain answers every day: what to keep, where to keep it, how long to keep it and what to throw away.

The brain's answers are older and, in some ways, still better. You learn a new face after seeing it once. You learn to ride a bicycle and keep the skill for fifty years. You learn new things every day without wiping out old ones, which is exactly what neural networks fail at when you fine-tune them (Chapter 9, section 9.2). The brain does all of this with simple local rules at its connections, plus a chemical "that went better than expected" signal, plus a lot of work during sleep. Knowing these rules helps you see why AI memory is built the way it is, and where it is still weak.

This chapter follows a memory from the moment something reaches your senses to the moment you forget it. Chapter 13 showed you the parts of the brain and Chapter 14 showed you the neuron and the synapse, the junction where one neuron passes a signal to the next. Here you will see how synapses change, write the learning rules as maths and code, and connect each one to the AI idea that grew from it. Chapter 16 then shows how the brain computes with what it has learned.

**What you will learn in this chapter**

- The stages of memory: sensory, short-term and working, and long-term
- The kinds of memory: episodic, semantic and procedural
- Where memories live: the hippocampus as an index, the cortex as the library, other parts for skills
- Hebb's rule, why it makes weights explode, and how Oja's rule keeps them stable
- Long-term potentiation (LTP) and depression (LTD): how a synapse gets stronger or weaker
- The NMDA receptor, a molecular AND gate that decides when a synapse may change
- Spike-timing-dependent plasticity (STDP): why the order of spikes matters
- Dopamine and reward prediction error, with a tiny temporal-difference (TD) learner
- Three-factor learning rules: learning only when the reward arrives
- Sleep, replay and consolidation
- Why the brain forgets on purpose, and why neural networks forget by accident
- How each idea maps to weights, context windows, RAG, reinforcement learning and catastrophic forgetting

> **Analogy:** Picture your memory as a **library with a sorting desk**. New books arrive all day at the sorting desk near the door (the hippocampus). The desk cannot keep them for long, so the clerk writes a quick card for each book saying where its pages belong. At night, when the doors are closed, librarians carry the pages into the big stacks (the cortex) and file them next to related books. The reading table holds only the few pages you are using right now (working memory). Some things are not books at all: the routes the staff walk without thinking are habits (procedural memory). Old books that nobody borrows are moved to the basement or thrown out (forgetting). We will come back to this library in every section.

## 15.1 The stages of memory

A memory is a change in the brain caused by an experience that changes how you think or act later. Psychologists describe memory as a series of stages. Information enters at one end. Most of it is lost at each stage. Only a small part reaches long-term storage.

```text
   the world: light, sound, touch, smell
                    |
                    v
   +-----------------------------------+
   |  Sensory memory                   |   a fraction of a second
   |  a raw, short echo of the input   |   to a few seconds
   +-----------------+-----------------+
                     |  attention picks a little
                     v
   +-----------------------------------+
   |  Short-term / working memory      |   seconds, while you
   |  a few items, held and worked on  |   keep thinking about it
   +-----------------+-----------------+
                     |  repetition, meaning,
                     |  emotion, sleep
                     v
   +-----------------------------------+
   |  Long-term memory                 |   days to a lifetime
   |  stored in changed synapses       |
   +-----------------------------------+
```

| Stage | How long it lasts (approximate) | How much it holds | What it is like |
|---|---|---|---|
| Sensory memory | Under a second for sight, a few seconds for sound | A lot, but raw | The trail a sparkler leaves in the dark |
| Short-term memory | Seconds, unless you keep repeating it | A handful of items | Holding a phone number long enough to dial it |
| Working memory | As long as you keep using it | A handful of items | Doing 17 × 6 in your head |
| Long-term memory | Days to decades | No known practical limit | Your first school, the word "apple", how to swim |

How small is "a handful"? In 1956 the psychologist **George Miller** wrote a famous paper called "The Magical Number Seven, Plus or Minus Two". Later research suggests the true limit is closer to about four meaningful **chunks**, groups that you treat as one unit. "PIA", "BBC" and "USA" are three chunks for most readers, not nine letters. Chunking is why experts seem to have bigger memories: they have learned bigger chunks.

> **Difference:** **Short-term memory vs working memory.** Short-term memory is the passive store: it holds a few items for a few seconds, like a phone number you are about to dial. Working memory is short-term memory plus the work you do on it: comparing, rearranging, calculating. The front part of the brain (the prefrontal cortex, Chapter 13) is heavily involved in working memory. Many textbooks use the two words almost as one, but when you hear "working memory", think "a small whiteboard you are writing on", not "a small box".

Long-term memory is different in kind, not just in length. Short-term memory is mostly **activity**: groups of neurons keep firing, or keep a short-lived chemical change, while you hold the item. Long-term memory is mostly **structure**: synapses have become stronger or weaker, and new ones have grown or old ones have gone. When the activity stops, the structure stays. The rest of this chapter is about how that structure changes.

> **In one line:** Memory is a funnel: a flood of sensory input, a handful of items held in working memory, and a small, lasting residue written into the strength of synapses.

> **Looking ahead:** LLM providers keep stretching context windows and adding "memory" features that save facts about the user between chats. Expect assistants to move towards an explicit three-tier design that looks like the brain's: a short buffer of the current conversation, a summarised "working set" for the current task, and a long-term store searched on demand. Learn the trade-offs of each tier now: cost per token, retrieval quality and privacy rules for what may be stored.

**Brain → AI bridge:** The three stages map closely onto how an LLM application handles information. Sensory memory is like the raw input stream before tokenisation (Chapter 5, section 5.2). Working memory is like the **context window**: limited, expensive and wiped when the request ends (Chapter 5, section 5.13). Long-term memory is like the model's **weights**, learned slowly in training, plus any external store your code searches (Chapter 7). The match is loose in one important way: an LLM's context window holds hundreds of thousands of tokens, far more than four chunks, but the model still pays less attention to details buried in the middle.

## 15.2 The kinds of long-term memory

Long-term memory is not one thing. Remembering your tenth birthday, knowing that Islamabad is the capital of Pakistan and knowing how to type without looking all feel different, and they depend on different brain systems.

```text
                      Long-term memory
                             |
           +-----------------+-----------------+
           |                                   |
   Declarative (explicit)            Non-declarative (implicit)
   "knowing that"                    "knowing how", shown by doing
   you can put it into words         you often cannot explain it
           |                                   |
     +-----+------+              +-------------+-------------+
     |            |              |             |             |
  Episodic    Semantic       Procedural     Priming     Conditioning
  events      facts and      skills and     faster      learned links,
  you lived   meanings       habits         recognition e.g. fear of
                                            of the seen  a dog that bit
```

| Kind | What it stores | Example | Main brain areas involved |
|---|---|---|---|
| Episodic | Personal events with a time and place | Your graduation day | Hippocampus, then cortex |
| Semantic | Facts and meanings, without the "when" | Water boils at 100 °C at sea level | Cortex, especially the temporal lobes |
| Procedural | Skills and habits | Riding a bicycle, typing | Basal ganglia, cerebellum, motor cortex |
| Priming | Faster processing of something seen before | Reading a word faster the second time | Cortex |
| Conditioning | Learned links between a signal and an outcome | Feeling hungry when you hear the food delivery doorbell | Amygdala, cerebellum, basal ganglia |

**Episodic** memories are the stories of your life. They include where you were and what you felt. **Semantic** memories are facts that have lost their story. You know what a "cat" is, but you do not remember the day you learned the word. Over time, many episodic memories turn into semantic ones: you go to many cafés, and the separate visits fade into the general idea of "café". The psychologist **Endel Tulving** proposed the episodic and semantic split in the early 1970s.

> **Difference:** **Episodic vs semantic memory.** Episodic memory is "I remember the day the server went down during the Eid sale, I was in the office, everyone was shouting". Semantic memory is "a database without connection pooling can run out of connections under load". The first is one event with a time, place and feeling. The second is a general fact that may have come from many events. Episodic memories are richer but fade and change faster. Semantic memories are compressed and last longer.

> **Difference:** **Declarative vs procedural memory.** Declarative memory is knowledge you can state: facts and events. Procedural memory is knowledge you show by doing: a skill. You can know every rule of swimming (declarative) and still sink (no procedural memory). You can type fast (procedural) and still not be able to say where the letter "K" is on the keyboard without moving your fingers. The two use different brain systems, which is why damage to one can leave the other working, as the story of patient H.M. in section 15.3 shows.

> **Real-world example:** A **hospital** system could organise its AI assistant's knowledge in the same three ways. Semantic knowledge is the drug formulary and treatment guidelines: general facts, stored as documents and searched with RAG. Episodic knowledge is each patient's history: dated visits, lab results and notes, stored as records with timestamps and strict access control. Procedural knowledge is the workflow itself: how to book a follow-up, which forms to fill and in what order, encoded as code, tools and fixed steps rather than as text. Mixing the three, for example putting patient histories into a shared document index, is both a design error and a privacy breach.

> **In one line:** Long-term memory splits into knowing that (episodic events and semantic facts) and knowing how (skills, habits and learned reactions), and each kind leans on different parts of the brain.

**Brain → AI bridge:** The same split helps you design AI memory. **Semantic memory** is closest to what a model stores in its weights during pre-training and to the documents in a RAG index (Chapter 7, section 7.8). **Episodic memory** is closest to an agent's long-term memory of past conversations and events, stored with timestamps (Chapter 8, section 8.7). **Procedural memory** is closest to skills built into weights by fine-tuning (Chapter 9) or written as tools and workflows. The match is functional, not physical: an LLM has no separate "episode" store unless you build one.

## 15.3 Where memories live

There is no single "memory centre" in the brain, and there is no file called `graduation.jpg` sitting in one place. A memory is spread across many areas. Each area stores the part it handles: sights in the visual areas, sounds in the hearing areas, feelings with help from the amygdala. What ties the pieces together at first is the **hippocampus**, a curved structure deep in each temporal lobe (Chapter 13).

```text
   During the day                        During sleep (over weeks)

   visual  sound  smell  feeling         visual  sound  smell  feeling
   cortex  cortex cortex amygdala        cortex  cortex cortex amygdala
     \       |      |      /               \______|______|______/
      \      |      |     /                 direct links grow
       v     v      v    v                  between the pieces
      +--------------------+
      |    HIPPOCAMPUS     |             +--------------------+
      |  a quick index:    |  replay ->  |    HIPPOCAMPUS     |
      |  "these pieces     |             |  less needed for   |
      |   go together"     |             |  this memory now   |
      +--------------------+             +--------------------+
```

| Brain part | Role in memory | Library analogy |
|---|---|---|
| Hippocampus | Quickly binds the parts of a new episode together; needed to form new declarative memories | The sorting desk and its index cards |
| Neocortex (the outer layer) | Slowly stores long-term facts and the content of memories | The stacks where books live for years |
| Prefrontal cortex | Working memory, choosing what to store and what to recall | The librarian deciding what to fetch |
| Amygdala | Makes emotional events stronger in memory | A red sticker that says "keep this" |
| Basal ganglia | Habits and reward-based learning of actions | The routes staff walk without thinking |
| Cerebellum | Timing and fine-tuning of movements, some conditioning | The muscle memory of the book trolley driver |

> **From the past:** On 1 September 1953 the neurosurgeon **William Scoville** at Hartford Hospital in Connecticut operated on **Henry Molaison**, a 27-year-old man whose epileptic seizures were so severe that he could not work. Scoville removed tissue from the inner part of both temporal lobes, including much of both hippocampi. The operation reduced his seizures, but Molaison could no longer form new long-term memories of facts or events. He could hold a conversation, and then forget it within minutes. In 1957 Scoville and the psychologist **Brenda Milner** described his case, calling him "H.M." to protect his privacy. In the early 1960s Milner asked him to trace a star while looking only at its mirror image. He improved day after day, while saying each time that he had never done the task before. His skills were learning without him knowing it. H.M. was studied until his death in 2008. The lesson: memory is not one system. Facts and events need the hippocampus. Skills do not. The same lesson applies when you design an AI system: storing knowledge and storing behaviour are different jobs and may need different mechanisms.

H.M. also kept most of his memories from years before the surgery. That suggests the hippocampus is needed to **form** and, for a time, **hold** declarative memories, but that older memories had already moved, at least partly, into the cortex. This movement is called **systems consolidation** and is covered in section 15.11.

> **Difference:** **Anterograde vs retrograde amnesia.** Anterograde amnesia is the inability to form new memories after an injury: H.M. could not remember people he met after 1953. Retrograde amnesia is the loss of memories from before the injury. H.M. had some retrograde amnesia too, mostly for the few years just before his surgery, while his childhood memories stayed. The pattern, recent memories lost and old ones kept, is one of the main clues that memories move over time from the hippocampus to the cortex.

Why would the brain use two systems instead of one? **One leading theory**, called **complementary learning systems** and set out by **James McClelland**, **Bruce McNaughton** and **Randall O'Reilly** in 1995, says it is a solution to a hard engineering problem. A system that learns fast tends to overwrite what it knew before. A system that learns slowly and keeps old knowledge cannot capture a new event after one exposure. So the brain uses both. The hippocampus learns fast and keeps episodes separate. The cortex learns slowly and blends many episodes into general knowledge. The hippocampus "teaches" the cortex by replaying memories, mixed with old ones, during rest and sleep. You will build a tiny version of this idea in section 15.13.

> **Common mistake:** Thinking of memories as files saved in one place and opened later. A memory is not stored as one unit and it is not read back like a recording. When you remember, the brain **rebuilds** the event from pieces spread across many areas, filling gaps with what usually happens. That is why memories change each time you recall them, and why honest witnesses can be confidently wrong. If you explain memory to students or users, say "reconstructed", not "replayed from storage". The same is true of LLMs: when a model "remembers" a fact from training, it generates a likely answer, which is why it can be fluent and wrong.

> **In one line:** The hippocampus is a fast index that binds the pieces of a new memory together, and the cortex is a slow library that keeps the content for the long term.

**Brain → AI bridge:** This split is the closest brain parallel to **RAG** (Chapter 7). A vector index is like the hippocampus: you can add a new document in seconds, and it points to content by similarity. The model's weights are like the cortex: they hold general knowledge, change only through slow training, and cannot take in a single new fact quickly. The complementary learning systems theory also inspired the **experience replay** used in deep reinforcement learning, where an agent stores past experiences and trains on random mixes of old and new ones (Chapter 11, section 11.16). The match is partial: a RAG index never "teaches" the model during the night unless you build a fine-tuning pipeline that does so.

## 15.4 Hebb's rule: cells that fire together wire together

If long-term memory lives in synapses, the next question is which synapses change, and when.

> **The problem it solved:** By the 1940s scientists knew that the brain was made of neurons joined by synapses, but nobody had a clear proposal for how experience could change those connections in a way that stored a memory. In 1949 the Canadian psychologist **Donald Hebb** published *The Organization of Behavior*. In it he proposed that when one cell repeatedly helps to fire another, some growth or chemical change makes the first cell better at firing the second. Groups of neurons that are often active together would then become linked into a **cell assembly**, a team that stands for an idea and can be woken up again by part of the original input. It was a guess, made without any way to test it at the time. It became the most influential idea in the study of learning.

The short slogan "cells that fire together wire together" is not Hebb's own wording. It was popularised later, in the early 1990s, by the neuroscientist **Carla Shatz**. Hebb's version is about **cause**: cell A must take part in firing cell B. That detail matters in section 15.8.

### Maths card: Hebb's rule

```text
   Δw = η · x · y
```

| Symbol | Meaning in plain words | Typical value |
|---|---|---|
| Δw | The change in the strength of one synapse | Small, e.g. +0.001 |
| η (eta) | The learning rate: how big each change is | 0.001 to 0.1 in simulations |
| x | Activity of the sending (presynaptic) neuron | 0 to 1, or any real number |
| y | Activity of the receiving (postsynaptic) neuron | 0 to 1, or any real number |

**Worked example.** Let η = 0.1, the sending neuron's activity x = 0.8 and the receiving neuron's activity y = 0.5. Then Δw = 0.1 × 0.8 × 0.5 = 0.04. If the synapse had weight 0.30, it now has 0.34. If either neuron is silent (x = 0 or y = 0), nothing changes. Only joint activity counts.

The rule is **local**: a synapse needs only the activity on its own two sides. Nothing has to send it an error signal from far away. This is very different from backpropagation, where every weight receives a share of the global error (Chapter 4, section 4.6).

There is a problem, and it shows up as soon as you run the rule. If a weight grows, the receiving neuron becomes more active. More activity makes the weight grow more. This is **positive feedback**, and nothing stops it. Here is a neuron with two inputs whose signals tend to rise and fall together:

```python
import numpy as np

rng = np.random.default_rng(0)
# 500 inputs from two correlated "sensors": when one is high, the other usually is too
cov = np.array([[1.0, 0.8],
                [0.8, 1.0]])
X = rng.multivariate_normal(mean=[0, 0], cov=cov, size=500)

eta = 0.01                      # learning rate
w = np.array([0.1, 0.0])        # small starting weights

for step, x in enumerate(X, start=1):
    y = w @ x                   # post-synaptic activity: weighted sum
    w = w + eta * x * y         # Hebb: grow when input and output are active together
    if step in (1, 100, 200, 300, 400, 500):
        print(f"step {step:3d}  w = [{w[0]:8.2f} {w[1]:8.2f}]  |w| = {np.linalg.norm(w):8.2f}")
```

```text
step   1  w = [    0.10     0.00]  |w| =     0.10
step 100  w = [    0.34     0.21]  |w| =     0.40
step 200  w = [    1.63     1.51]  |w| =     2.22
step 300  w = [   10.65    10.64]  |w| =    15.06
step 400  w = [   60.61    63.11]  |w| =    87.50
step 500  w = [  267.95   271.53]  |w| =   381.48
```

The weights grow by a factor of almost 4,000 in 500 steps, and they would keep going. A real synapse cannot grow without limit, and a real neuron cannot fire faster than a few hundred times a second. Plain Hebbian learning is unstable.

> **Difference:** **Hebbian learning vs backpropagation.** Hebbian learning is local and unsupervised: a synapse changes from the activity of its own two neurons, with no target and no error. Backpropagation is global and usually supervised: it compares the network's output with a target, then sends an error signal backwards through every layer using the chain rule. Hebbian rules find patterns of correlation in the input. Backpropagation finds whatever weights reduce a chosen loss. The brain clearly uses local rules. Whether it also does something close to backpropagation is an open research question, covered in Chapter 17.

> **Common mistake:** Saying that neural networks are trained "the Hebbian way, like the brain". Modern deep networks are trained with backpropagation and gradient descent, not with Hebb's rule. Hebb's idea lives on in a few places: the weights of a Hopfield network are set with a Hebbian rule (Chapter 12, section 12.6), some unsupervised and neuromorphic systems use it (Chapter 17), and "neurons that are active together" is a useful way to think about embeddings. But if someone says ChatGPT learned like the brain, the honest answer is that it learned by gradient descent on next-token prediction.

> **In one line:** Hebb's rule strengthens a synapse when the neurons on both sides are active together, and on its own it runs away to infinity.

**Brain → AI bridge:** Hebb's rule is the ancestor of every "learn from co-occurrence" idea in AI. The Hopfield network sets each weight from how often two units agree in the stored patterns (Chapter 12, section 12.6). Word embeddings place words close together when they appear in the same contexts (Chapter 5, section 5.5), a statistical cousin of "fire together, wire together". The explosion you just saw is the same kind of problem as exploding gradients and growing activations in deep networks, which engineers control with normalisation and weight decay (Chapter 4, section 4.9).

## 15.5 Oja's rule: Hebb with a brake

> **The problem it solved:** Hebbian weights explode, and early modellers fixed this by hand: after every update they divided the weights by their total size, which no real synapse could do. In 1982 the Finnish computer scientist **Erkki Oja** published "Simplified neuron model as a principal component analyzer" in the *Journal of Mathematical Biology*. He showed that a small extra term, which each synapse can compute locally, keeps the total weight size near 1. He also proved something surprising: with this rule, a single neuron learns the **first principal component** of its input, the direction in which the data varies most. A one-neuron learning rule turned out to perform PCA.

### Maths card: Oja's rule

```text
   Δw = η · y · (x − y · w)

   which is the same as

   Δw = η · x · y   −   η · y² · w
        (Hebb)          (forgetting, grows with activity)
```

| Symbol | Meaning in plain words | Typical value |
|---|---|---|
| Δw | Change in the weight vector (one number per synapse) | Small |
| η | Learning rate | 0.001 to 0.05 |
| x | The input vector (activity of every sending neuron) | Any real numbers |
| y | The output, y = w · x (weighted sum of inputs) | Any real number |
| y² · w | The brake: each weight shrinks in proportion to its own size and to how active the neuron is | Grows as the weights grow |

**Worked example.** Take one synapse with w = 2.0, input x = 1.0 and η = 0.1. The output is y = 2.0 × 1.0 = 2.0. Hebb alone gives Δw = 0.1 × 1.0 × 2.0 = +0.2, so w would grow to 2.2. Oja's brake subtracts 0.1 × 2.0² × 2.0 = 0.8. The total change is 0.2 − 0.8 = −0.6, so w falls to 1.4. When w is too big, the brake wins. When w is small, for example w = 0.5, y = 0.5: Hebb gives +0.05, the brake takes 0.1 × 0.25 × 0.5 = 0.0125, and w grows to 0.5375. The weight settles where the two terms balance.

The same data as before, with Oja's rule:

```python
import numpy as np

rng = np.random.default_rng(0)
cov = np.array([[1.0, 0.8],
                [0.8, 1.0]])
X = rng.multivariate_normal(mean=[0, 0], cov=cov, size=500)   # the same data as before

eta = 0.01
w = np.array([0.1, 0.0])

for step, x in enumerate(X, start=1):
    y = w @ x
    w = w + eta * y * (x - y * w)   # Oja: Hebb term minus a "forgetting" term y² · w
    if step in (1, 100, 200, 300, 400, 500):
        print(f"step {step:3d}  w = [{w[0]:6.3f} {w[1]:6.3f}]  |w| = {np.linalg.norm(w):5.3f}")

# Compare with the first principal component that PCA finds (Chapter 3, section 3.17)
values, vectors = np.linalg.eigh(np.cov(X.T))
pc1 = vectors[:, np.argmax(values)]
print("first principal component:", np.round(np.abs(pc1), 3))
cos = abs(w @ pc1) / np.linalg.norm(w)
print(f"cosine(w, pc1) = {cos:.4f}")
```

```text
step   1  w = [ 0.100  0.000]  |w| = 0.100
step 100  w = [ 0.322  0.195]  |w| = 0.377
step 200  w = [ 0.675  0.629]  |w| = 0.923
step 300  w = [ 0.706  0.707]  |w| = 0.999
step 400  w = [ 0.691  0.723]  |w| = 1.001
step 500  w = [ 0.703  0.712]  |w| = 1.000
first principal component: [0.709 0.705]
cosine(w, pc1) = 1.0000
```

The weight vector settles at length 1.000 and points along the first principal component found by NumPy's eigenvector routine. The cosine of 1.0000 means the two directions match. A neuron with a local learning rule has discovered the main pattern in its input without being told what to look for.

> **Difference:** **Hebb's rule vs Oja's rule.** Hebb's rule only adds: it strengthens synapses whenever both sides are active, so weights grow without limit. Oja's rule adds a forgetting term that is larger when the neuron is very active and the weight is already big. The result is that the total weight stays near 1 and only the **direction** of the weight vector keeps learning. Use Hebb to understand the idea. Use Oja, or another rule with a limit, whenever you actually simulate learning.

The brain has its own brakes. One is **synaptic scaling**: when a neuron has been too active for hours, it turns down the strength of all its input synapses by the same fraction, and when it has been too quiet it turns them up. This keeps each neuron in a useful range while keeping the relative pattern of its weights. Scientists call such slow stabilising processes **homeostatic plasticity**, from "homeostasis", the body's habit of keeping things such as temperature near a set point.

> **In one line:** Oja's rule is Hebb's rule plus a local forgetting term, which keeps the weights a fixed size and makes a single neuron find the main direction in its data.

**Brain → AI bridge:** Oja's rule connects biology directly to **PCA**, the dimensionality-reduction method in Chapter 3, section 3.17. Its brake is a local version of **weight normalisation** and **weight decay**, the regularisers that stop weights from growing in deep networks (Chapter 3, section 3.13, and Chapter 4, section 4.9). Synaptic scaling plays a role a little like layer normalisation, which keeps the overall level of activity in a layer steady while preserving the pattern (Chapter 4, section 4.9). The match is about purpose, not mechanism: layer norm is exact arithmetic on every step, while synaptic scaling is a slow chemical process over hours.

## 15.6 LTP and LTD: how a synapse gets stronger or weaker

Hebb's idea needed a real mechanism. It was found more than twenty years later, in a rabbit's hippocampus.

> **The problem it solved:** Hebb's rule was a theory with no evidence that synapses in a mammal's brain could stay changed for long. In 1966 **Terje Lømo**, working in **Per Andersen**'s laboratory in Oslo, noticed that a short burst of high-frequency stimulation made later responses at a hippocampal synapse larger, and that the effect lasted. With **Tim Bliss** he studied it carefully, and in 1973 they published their results in the *Journal of Physiology*. They called it long-lasting potentiation. Today it is called **long-term potentiation (LTP)**: a lasting increase in the strength of a synapse after strong, joint activity. It was the first strong evidence that the synapses of the brain's memory system could store information in the way Hebb had guessed.

> **From the past:** In their 1973 paper, **Bliss and Lømo** stimulated the **perforant path**, a bundle of fibres that carries signals into the hippocampus, in anaesthetised rabbits, and recorded the response of the receiving cells in an area called the dentate gyrus. After a few short trains of rapid pulses, the response to a single ordinary pulse became larger. In 15 of their 18 rabbits the increase lasted from 30 minutes to 10 hours, which was as long as they could keep recording. Lømo later wrote that he had first seen the effect by accident, while studying something else. The lesson for engineers: watch your unexpected measurements. A strange result that "should not happen" is sometimes the most important thing in the experiment.

The opposite effect also exists. **Long-term depression (LTD)** is a lasting decrease in the strength of a synapse. It is usually caused by weak or badly timed activity, for example long trains of slow, low-frequency stimulation. A memory system that could only strengthen would fill up and saturate, like Hebb's runaway weights. LTD lets the brain also weaken connections, which keeps the total in range and sharpens the pattern.

| | LTP | LTD |
|---|---|---|
| What changes | The synapse becomes stronger | The synapse becomes weaker |
| Typical trigger in the lab | Short, high-frequency burst, or pre fires just before post | Long, low-frequency stimulation, or post fires just before pre |
| Calcium inside the receiving cell | Large, fast rise | Smaller, slower rise |
| What the cell does | Adds more receptors at the synapse, can grow the spine | Removes receptors, can shrink the spine |
| Rough AI parallel | A positive weight update | A negative weight update |

A synapse that has gone through LTP does not just have a bigger number on it. The receiving side, often a tiny bump on the dendrite called a **dendritic spine**, inserts extra receptor proteins into its surface so that the same release of glutamate (the brain's main "go" neurotransmitter, Chapter 14) produces a larger response. With stronger and longer stimulation the spine itself grows. In LTD, receptors are pulled back into the cell.

### Short-term changes, long-term changes and new proteins

> **From the past:** In the 1960s the Austrian-born American scientist **Eric Kandel** chose an unusual animal to study memory: the sea slug *Aplysia*. It has only about 20,000 neurons, some of them large enough to see, and a simple reflex: when its siphon is touched, it pulls in its gill. Kandel and his colleagues showed that this reflex can learn. Repeated gentle touches make it weaker (habituation), and a shock to the tail makes it stronger for a while (sensitisation). They traced the learning to changes at specific synapses. One training session produced a short-term change lasting minutes, caused by chemical changes to proteins already in the synapse. Repeated sessions produced a long-term change lasting days, which needed the cell to switch on genes, make **new proteins** and grow **new synapses**. In 2000 Kandel shared the Nobel Prize in Physiology or Medicine with **Arvid Carlsson** and **Paul Greengard**. The lesson: short-term and long-term memory are not the same process running for different times. Long-term storage needs a different, slower and more expensive mechanism, just as writing to disk is different from holding a value in a CPU register.

> **Difference:** **Early LTP vs late LTP.** Early LTP lasts from minutes to a few hours and uses proteins that are already at the synapse: they are chemically switched on and more receptors are moved into place. Late LTP lasts for days or longer and needs the neuron to read genes and build new proteins, which can enlarge the synapse or create new ones. Drugs that block protein building in animals stop late LTP and long-term memory but leave early LTP and short-term memory working. In software terms, early LTP is a cache update and late LTP is a schema migration.

> **Common mistake:** Saying "LTP **is** memory". LTP is a lab phenomenon: scientists produce it with electrical stimulation that is much stronger and more regular than normal brain activity. The evidence that natural learning uses the same machinery is strong. For example, learning in animals can cause LTP-like changes, and blocking the receptors needed for LTP can impair some kinds of learning. But "memory is stored by LTP-like changes at synapses" is a well-supported **theory**, not a direct observation of a memory being written. Say "LTP is the best-studied candidate mechanism for memory".

> **In one line:** LTP and LTD are lasting increases and decreases in synaptic strength, and long-term versions need new proteins and even new synapses.

**Brain → AI bridge:** LTP and LTD are the biological versions of **positive and negative weight updates**: the Δw of every learning rule in this book (Chapter 2, section 2.13). The early/late split resembles the difference between information held in a model's activations or **KV cache** during one request (fast, temporary) and information written into the **weights** by training (slow, lasting) (Chapter 5, section 5.13). The Kandel result also matches an engineering lesson from fine-tuning: changing weights is costly, so you only do it for knowledge that must last (Chapter 9, section 9.1).

## 15.7 The NMDA receptor: a molecular AND gate

How does a synapse "know" that both its sending and receiving neurons are active? The answer is a single kind of receptor protein that acts like a logic gate.

Glutamate, released by the sending neuron, binds to two main kinds of receptor on the receiving side:

- **AMPA receptors** open as soon as glutamate binds. Positive sodium ions (Na⁺) flow in and push the receiving cell's voltage up a little. These receptors carry the ordinary, everyday signal.
- **NMDA receptors** also bind glutamate, but at the cell's normal resting voltage their channel is plugged by a **magnesium ion (Mg²⁺)**. Glutamate alone cannot get current through. The plug is pushed out only when the receiving cell is already **depolarised**, which means its inside has become less negative than usual, for example because it has just fired or many other inputs are active.

So an NMDA receptor opens only when **two** things are true at the same time: glutamate is present (the sending neuron fired) **and** the receiving cell is depolarised (the receiving neuron is active). That is Hebb's condition, built into one protein. When it opens, it lets in **calcium ions (Ca²⁺)**, and calcium is the signal that starts LTP or LTD.

```text
   CASE 1: only the sender is active         CASE 2: both are active

   glutamate arrives                         glutamate arrives
        |                                         |
        v                                         v
   +-----------+                             +-----------+
   |   NMDA    |                             |   NMDA    |
   | [ Mg2+ ]  |  plug stays in              |           |  plug pushed out
   |           |  no calcium enters          |  Ca2+ ->  |  calcium flows in
   +-----------+                             +-----------+
   receiving cell at rest (about -70 mV)     receiving cell depolarised
        |                                         |
        v                                         v
   no lasting change                         enzymes switch on:
                                             LTP (big Ca2+ rise) or
                                             LTD (modest Ca2+ rise)
```

| Glutamate present (pre active) | Cell depolarised (post active) | NMDA channel | Calcium in? | Learning |
|---|---|---|---|---|
| No | No | Closed | No | None |
| No | Yes | Closed, nothing bound | No | None |
| Yes | No | Blocked by Mg²⁺ | Almost none | None |
| Yes | Yes | Open | Yes | LTP or LTD |

This is a truth table for AND. Scientists call the NMDA receptor a **coincidence detector**: it detects that two events happened together.

What happens after calcium enters depends on how much enters and how fast. A widely used model, sometimes called the **calcium control hypothesis**, says that a large, fast rise switches on enzymes that add receptors (LTP), while a moderate, longer rise switches on other enzymes that remove them (LTD). Very little calcium does nothing. This model explains many lab results, but the real biochemistry involves dozens of molecules, and the simple threshold picture is a model, not the whole story.

> **Difference:** **AMPA vs NMDA receptors.** Both respond to glutamate. AMPA receptors are the workhorses: they open fast whenever glutamate arrives and carry the signal that makes the receiving cell fire. NMDA receptors are the gatekeepers of learning: they need glutamate **and** a depolarised cell, and their main job is to let in calcium that tells the synapse to change. LTP mostly works by adding more AMPA receptors, so the NMDA receptor decides **whether** to learn and the AMPA receptors carry **what** was learned.

> **Real-world example:** A payments app like **JazzCash** or **Easypaisa** could use the same "AND gate before learning" idea in its fraud model. The model should not learn from every transaction. It should update only when two signals agree: a transaction was flagged by the model **and** the customer or an analyst confirmed it as fraud. Learning from flags alone would teach the model its own mistakes; learning from customer complaints alone would include angry customers who simply forgot a payment. Requiring both conditions before an update, like the NMDA receptor's two keys, makes the training data much cleaner.

> **In one line:** The NMDA receptor opens only when the sending neuron releases glutamate and the receiving neuron is already depolarised, so it turns Hebb's "both active" rule into chemistry.

**Brain → AI bridge:** The NMDA receptor is a biological **gate**. Gates that multiply two signals so that something happens only when both are present appear throughout AI: the input and forget gates of an LSTM (Chapter 4, section 4.17), gated linear units in transformer feed-forward layers, and the attention weights that decide which values are mixed (Chapter 5, section 5.7). The match is in the logic, not the purpose: an LSTM gate controls what is stored in an activation during one sequence, while the NMDA gate controls whether a synapse's long-term weight changes.

## 15.8 STDP: timing decides

Hebb wrote that cell A must **take part in firing** cell B. If A fires just before B, A may have helped cause B. If A fires just after B, it could not have. In the 1990s experiments showed that real synapses care about this order, down to a few milliseconds.

> **The problem it solved:** Rate-based rules like Δw = η · x · y treat "active together" as one blurry window and cannot tell cause from coincidence. In 1997 **Henry Markram**, **Bert Sakmann** and colleagues reported in *Science* that the order of single spikes in a pair of connected cortical neurons decided whether the synapse grew or shrank. In 1998 **Guo-qiang Bi** and **Mu-ming Poo** published a detailed map of the effect in cultured hippocampal neurons in the *Journal of Neuroscience*. When the receiving neuron fired within about 20 milliseconds **after** the sending neuron, the synapse got stronger. When it fired within about 20 milliseconds **before**, the synapse got weaker. This rule is called **spike-timing-dependent plasticity (STDP)**.

```text
   pre spike  |                          pre spike         |
   post spike     |                      post spike   |
              ----+----> time                     ----+----> time
              pre first: Δt > 0                   post first: Δt < 0
              "A may have caused B"               "A came too late"
              -> strengthen (LTP)                 -> weaken (LTD)
```

### Maths card: the STDP window

```text
   Δt = t_post − t_pre

   if Δt > 0:   Δw = +A₊ · e^(−Δt / τ₊)     (pre before post: strengthen)
   if Δt < 0:   Δw = −A₋ · e^( Δt / τ₋)     (post before pre: weaken)
```

| Symbol | Meaning in plain words | Typical value |
|---|---|---|
| t_pre, t_post | The times of the sending and receiving spikes | Milliseconds |
| Δt | How long after the sending spike the receiving spike came | −50 to +50 ms matters most |
| A₊, A₋ | The biggest strengthening and weakening, for spikes very close together | About 0.5% to 1% of the weight per pair in models |
| τ₊, τ₋ | Time constants: how fast the effect fades as the gap grows | About 20 ms |
| e | Euler's number, about 2.718; e^(−Δt/τ) falls smoothly from 1 towards 0 | |

**Worked example.** Let A₊ = 0.010 and τ₊ = 20 ms. If the receiving neuron fires 10 ms after the sending neuron, Δt = +10 and Δw = 0.010 × e^(−10/20) = 0.010 × 0.607 = +0.0061. If the gap is 40 ms, Δw = 0.010 × e^(−2) = 0.010 × 0.135 = +0.0014, a much smaller change. If the order is reversed (Δt = −10) with A₋ = 0.012, Δw = −0.012 × 0.607 = −0.0073. Many models make A₋ a little larger than A₊ so that random, unrelated spikes weaken a synapse on average, which acts as another brake.

The code draws the classic curve and then repeats one pairing 60 times, as the lab experiments did:

```python
import numpy as np

A_plus, A_minus = 0.010, 0.012     # biggest change for a very close pair
tau_plus, tau_minus = 20.0, 20.0   # time constants in milliseconds

def stdp(dt_ms: float) -> float:
    """Weight change for one spike pair. dt = t_post - t_pre."""
    if dt_ms > 0:                  # pre fired first: it may have caused post -> strengthen
        return A_plus * np.exp(-dt_ms / tau_plus)
    if dt_ms < 0:                  # post fired first: pre could not have caused it -> weaken
        return -A_minus * np.exp(dt_ms / tau_minus)
    return 0.0

# Draw the classic curve as text: one row per time difference
print("  dt(ms)   dw        weaken <---|---> strengthen")
for dt in range(-60, 61, 10):
    dw = stdp(dt)
    bar = int(round(abs(dw) / 0.012 * 20))
    left = ("#" * bar).rjust(20) if dw < 0 else " " * 20
    right = "#" * bar if dw > 0 else ""
    print(f"{dt:7d}  {dw:+.4f}  {left}|{right}")

# Sixty pairings at 1 Hz, as in the classic experiments
w = 0.5
for _ in range(60):
    w += stdp(+10)                 # pre 10 ms before post every time
print(f"pre leads by 10 ms, 60 pairs: w 0.500 -> {w:.3f}")
w = 0.5
for _ in range(60):
    w += stdp(-10)                 # post 10 ms before pre every time
print(f"post leads by 10 ms, 60 pairs: w 0.500 -> {w:.3f}")
```

```text
  dt(ms)   dw        weaken <---|---> strengthen
    -60  -0.0006                     #|
    -50  -0.0010                    ##|
    -40  -0.0016                   ###|
    -30  -0.0027                  ####|
    -20  -0.0044               #######|
    -10  -0.0073          ############|
      0  +0.0000                      |
     10  +0.0061                      |##########
     20  +0.0037                      |######
     30  +0.0022                      |####
     40  +0.0014                      |##
     50  +0.0008                      |#
     60  +0.0005                      |#
pre leads by 10 ms, 60 pairs: w 0.500 -> 0.864
post leads by 10 ms, 60 pairs: w 0.500 -> 0.063
```

The picture is the famous STDP window: strengthening on the right, weakening on the left, both fading within a few tens of milliseconds. Sixty pairings with the sending neuron 10 ms early raise the weight from 0.5 to 0.864. The same pairings in the reverse order almost wipe it out. Real synapses also have upper and lower limits and do not change linearly forever, so a full model would clip or scale the changes.

The NMDA receptor explains much of this timing. If the sending neuron fires first, glutamate is already bound when the receiving neuron's spike travels back into its dendrites and pushes out the magnesium plug, so a lot of calcium enters: LTP. If the receiving neuron fires first, the depolarisation has mostly passed by the time glutamate arrives, so less calcium enters, which tends to produce LTD.

> **Difference:** **Rate-based Hebbian learning vs STDP.** A rate-based rule looks at average activity over a period: if both neurons were busy, strengthen. STDP looks at the precise order of individual spikes within tens of milliseconds: sender first strengthens, receiver first weakens. Rate rules capture correlation. STDP captures something closer to cause, because it rewards inputs that **predict** the output. STDP also varies a lot between brain areas and cell types, and some synapses even show the reverse window, so treat the classic curve as a common pattern, not a law.

> **Common mistake:** Reading "fire together, wire together" as "fire at exactly the same time". With the STDP window above, perfectly simultaneous spikes (Δt = 0) cause no change, and a receiving spike that comes a little **before** the input weakens the synapse. The brain rewards inputs that come just before the output, the ones that could have caused it. When you teach Hebbian learning, say "cells that fire just before others, and help them fire, wire to them".

> **In one line:** STDP strengthens a synapse when the sending neuron fires a few milliseconds before the receiving one and weakens it when the order is reversed, so the brain learns what predicts what.

> **Looking ahead:** Neuromorphic chips run spiking neurons and can apply STDP-like rules directly on the chip, so a device can keep learning after it ships (Chapter 17). Expect more research on local, on-chip learning for small sensors and robots where sending data to a cloud GPU is too slow or too costly. To be ready, learn how spiking networks represent time and why their learning rules must be local.

**Brain → AI bridge:** STDP is the main learning rule in **spiking neural networks**, covered with code in Chapter 17. Its idea, "reward what came just before and helped cause the result", is the same idea behind the **causal mask** in GPT-style transformers, where each token may only look at earlier tokens (Chapter 5, section 5.9), and behind **temporal credit assignment** in reinforcement learning, where an action gets credit for rewards that follow it (Chapter 11, section 11.16). The match is conceptual: transformers do not learn with STDP, they learn with backpropagation.

## 15.9 Dopamine and reward prediction error

Hebbian rules and STDP learn which neurons fire together. They do not know whether the result was **good**. A brain that only learned correlations would learn bad habits as readily as good ones. The brain also needs a signal that says "that went better than expected, do more of it". A small group of neurons deep in the midbrain provides it, using the neurotransmitter **dopamine** (Chapter 14). Their long axons spread dopamine over large parts of the brain, especially the basal ganglia and the frontal cortex.

> **From the past:** In the 1980s and 1990s the neuroscientist **Wolfram Schultz** recorded single dopamine neurons in monkeys while they learned that a light or a sound meant that a drop of fruit juice was coming. Before learning, the neurons fired a burst when the juice arrived. After learning, they fired at the cue instead, and hardly reacted to the juice, which was now expected. When the cue appeared but the juice was withheld, the neurons went **quiet**, dropping below their normal firing rate at exactly the moment the juice should have come. Working with the computational neuroscientists **Peter Dayan** and **Read Montague**, Schultz showed that this pattern matched, step by step, the error signal of a reinforcement learning algorithm called **temporal-difference (TD) learning**. Their paper, "A Neural Substrate of Prediction and Reward", appeared in *Science* in 1997. The lesson: an algorithm invented by computer scientists, mainly **Richard Sutton** and **Andrew Barto**, turned out to describe what real neurons do. Ideas flow from AI to neuroscience as well as the other way.

```text
   Before learning              After learning               Juice omitted

   cue    juice                 cue    juice                 cue    (none)
    |       |                    |       |                    |       |
    .  .  . ||| .  .            ||| .  . . .  .              ||| .  .   .  .
            ^                    ^                                    ^
     burst at the reward    burst moves to the cue        dip when the reward
     (a surprise)           reward now expected: quiet    fails to come
```

The pattern says that dopamine neurons do not signal reward. They signal **reward minus what was predicted**: the **reward prediction error (RPE)**.

### Maths card: reward prediction error

```text
   δ = r + γ · V(s′) − V(s)

   then update the old prediction:

   V(s) ← V(s) + α · δ
```

| Symbol | Meaning in plain words | Typical value |
|---|---|---|
| s, s′ | The situation now, and the situation one step later | e.g. "light is on", "two seconds after light" |
| V(s) | The predicted total future reward from situation s | Learned, starts at 0 |
| r | The reward actually received on this step | 0 or 1 in the example |
| γ (gamma) | The discount: how much a reward one step later is worth now | 0.9 to 1.0 |
| δ (delta) | The prediction error: positive if things went better than predicted, negative if worse | About −1 to +1 here |
| α (alpha) | Learning rate: how far each error moves the prediction | 0.05 to 0.3 |

**Worked example.** Suppose V(s) = 0.6: in this situation you expect 0.6 units of reward. You take one step and receive r = 1, and the new situation has V(s′) = 0 because nothing more is coming. With γ = 1, δ = 1 + 1 × 0 − 0.6 = +0.4. Things went 0.4 better than expected, a small dopamine burst. With α = 0.5 the prediction becomes 0.6 + 0.5 × 0.4 = 0.8. If instead the reward had not come, δ = 0 + 0 − 0.6 = −0.6, a dip, and the prediction would fall to 0.3.

The code below rebuilds Schultz's experiment as a tiny TD learner. Each trial has eight time steps. A light comes on at step 2 and juice arrives at step 6. The learner keeps one prediction V for each step after the light. Before the light, it predicts nothing, because the light comes at a random moment. Each number printed is the prediction error δ felt on arriving at that step, which is the model's "dopamine".

```python
import numpy as np

T = 8               # time steps 0..7 in one trial
CUE, REWARD = 2, 6  # a light comes on at step 2, juice arrives at step 6
alpha, gamma = 0.2, 1.0

# V[t] = reward still expected after step t. Before the cue nothing can be predicted,
# because the cue comes at a random moment, so steps before CUE always have V = 0.
V = np.zeros(T)

def value(t):
    return V[t] if CUE <= t < T else 0.0

def run_trial(give_reward=True, learn=True):
    deltas = np.zeros(T)
    for t in range(1, T):                     # the error felt on arriving at step t
        r = 1.0 if (t == REWARD and give_reward) else 0.0
        delta = r + gamma * value(t) - value(t - 1)   # reward prediction error
        deltas[t] = delta
        if learn and t - 1 >= CUE:
            V[t - 1] += alpha * delta         # nudge the old prediction towards the target
    return deltas

def show(label, d):
    print(f"{label:<14}" + " ".join(f"{x:+.2f}" for x in d))

print(" " * 14 + " ".join(f"{'t=' + str(t):>5}" for t in range(T)))
for trial in range(1, 201):
    d = run_trial()
    if trial in (1, 10, 50, 200):
        show(f"trial {trial}", d)
show("juice omitted", run_trial(give_reward=False, learn=False))
```

```text
                t=0   t=1   t=2   t=3   t=4   t=5   t=6   t=7
trial 1       +0.00 +0.00 +0.00 +0.00 +0.00 +0.00 +1.00 +0.00
trial 10      +0.00 +0.00 +0.09 +0.18 +0.30 +0.30 +0.13 +0.00
trial 50      +0.00 +0.00 +0.99 +0.01 +0.00 +0.00 +0.00 +0.00
trial 200     +0.00 +0.00 +1.00 +0.00 +0.00 +0.00 +0.00 +0.00
juice omitted +0.00 +0.00 +1.00 +0.00 +0.00 +0.00 -1.00 +0.00
```

Read the rows from top to bottom. On trial 1 the juice is a complete surprise: δ = +1.00 at step 6. By trial 10 the error has spread backwards through the steps in between, because each step learns to predict the next. By trial 50 the whole burst has moved to step 2, the moment the light appears, and the juice itself causes almost no error. On the final row the light comes but the juice does not. The model shows +1.00 at the cue and −1.00 at step 6: the same burst-then-dip pattern Schultz recorded in real neurons.

> **Difference:** **Reward vs reward prediction error.** A reward is the good thing itself: juice, money, a "thank you". A reward prediction error is the **difference** between the reward you got and the reward you expected. Dopamine neurons mostly signal the second. A salary that arrives on time, exactly as expected, gives almost no dopamine response. An unexpected bonus gives a burst. A cut gives a dip. This is why learning slows down when things are going as planned: there is nothing to correct.

> **Common mistake:** Calling dopamine "the pleasure chemical". Pleasure and dopamine are linked, but dopamine's main role in learning is to signal **surprise about value** and to motivate action, not to produce enjoyment. Animals whose dopamine is depleted still show signs of liking sweet food; they just stop working to get it. Calling every exciting app feature a "dopamine hit" hides the more useful idea: what drives learning and habit is the gap between what was expected and what happened.

> **Difference:** **TD learning vs waiting for the final outcome.** A Monte Carlo method waits until the end of an episode, then updates every prediction using the total reward. TD learning updates each prediction one step later, using the next prediction as a stand-in for the future: it "learns a guess from a guess". TD can learn during a task, works when episodes never end, and usually needs less memory, which is why it fits a brain that must learn while acting. Q-learning in Chapter 11, section 11.16, is a TD method.

> **Real-world example:** A ride-hailing app like **Careem** could estimate the value of each city zone at each hour: how much fare a driver can expect from being there. A TD-style update after every trip compares what the zone was predicted to be worth with the fare actually earned plus the predicted value of where the driver ended up. Positive errors raise a zone's value and negative errors lower it, so the map updates trip by trip without waiting for the end of the day. Driver suggestions based on these values improve continuously. The same warning as in biology applies: if the "reward" counts only fares, the system may learn to send drivers away from short trips that riders need.

> **Looking ahead:** In 2020 researchers from DeepMind and Harvard reported in *Nature* that different dopamine neurons in mice seem to have different levels of optimism, so that together they encode a whole **distribution** of possible future rewards, not just the average. This matched an AI method called distributional reinforcement learning. Expect more two-way traffic: RL ideas tested in the brain, and brain findings suggesting new RL methods, for example for agents that must handle risk. Learn the basics of value functions and TD errors now so you can follow this work.

> **In one line:** Dopamine neurons signal reward prediction error, the gap between the reward received and the reward expected, which is the same δ that drives temporal-difference learning.

**Brain → AI bridge:** The reward prediction error is the core of **reinforcement learning** (Chapter 11, section 11.16). TD learning, Q-learning and the "critic" in actor-critic methods such as PPO all compute a δ like this one. **RLHF** uses the same machinery to tune LLMs: a reward model scores answers, and PPO, which uses a TD-style value estimate, pushes the model towards answers that score better than predicted (Chapter 5, section 5.12). The warning from Chapter 2, section 2.3, about faulty reward functions has a brain parallel too: drugs that trigger dopamine directly create a false "better than expected" signal, and the learning system dutifully learns the wrong habit. This match is among the closest in the whole book: the equation is the same, not just the idea.

## 15.10 Three-factor learning rules

You now have two kinds of signal. Hebbian and STDP rules say **which** synapses were active together. Dopamine says **whether** the outcome was better than expected. The brain combines them. A third factor, often called a **neuromodulator** (a chemical such as dopamine that changes how other synapses behave rather than carrying the main signal), decides whether a Hebbian change actually happens.

There is a timing problem. Spikes happen within milliseconds. Rewards often come seconds later: you press a button, and the food arrives after a delay. By the time dopamine arrives, the pre and post spikes are long gone. The proposed solution is an **eligibility trace**: when pre and post are active together, the synapse is "tagged" as eligible for change. The tag fades over seconds. If dopamine arrives while the tag is still there, the synapse changes. If no dopamine comes, the tag fades and nothing happens. Experiments in the 2010s found evidence for such tags in several brain areas, with time windows of about a second or more, although the details differ between areas and are still being studied.

```text
   time --->

   pre & post fire     tag (eligibility trace) fades      dopamine arrives
   together                                                 |
        |                                                   v
        v
   e:  ████████▇▇▇▇▆▆▆▆▅▅▅▅▄▄▄▃▃▃▂▂▂▂▁▁▁                    M > 0
                                       ^
                         change = η · e · M  (only if e is still > 0)
```

### Maths card: a three-factor rule

```text
   e(t) = e(t − 1) · e^(−1/τ_e) + f(pre, post)    (tag fades, then refreshes)

   Δw   = η · e(t) · M(t)                          (change only when M arrives)
```

| Symbol | Meaning in plain words | Typical value |
|---|---|---|
| f(pre, post) | The Hebbian part: how strongly pre and post were active together | x · y, or an STDP value |
| e(t) | The eligibility trace: a fading memory that "this synapse was involved" | Starts at 0 |
| τ_e | How long the tag lasts | About 1 second in biology; 10 steps in the code |
| M(t) | The third factor, the neuromodulator signal, such as a dopamine RPE | Usually 0; positive or negative when an outcome arrives |
| η | Learning rate | 0.01 to 0.5 |
| Δw | The weight change | Zero whenever M = 0 |

**Worked example.** Let τ_e = 10 steps, and pre and post fire together once, so e = 1. Five steps later, e = e^(−5/10) = 0.607. Then a reward arrives that was better than expected, M = +0.8. With η = 0.5, Δw = 0.5 × 0.607 × 0.8 = +0.24. If the reward had come after 30 steps, e = e^(−3) = 0.05 and Δw = 0.02: the synapse barely changes, because the link between action and outcome was too far apart in time. If the outcome was worse than expected, M is negative and the synapse weakens.

The code compares plain Hebb with a three-factor rule. Four input neurons can make one output neuron fire. Only "input 0 makes the output fire" leads to a reward, and the reward always arrives five steps later:

```python
import numpy as np

rng = np.random.default_rng(1)
N_IN, eta = 4, 0.5                  # four inputs; only input 0 leads to a reward
tau_e, delay = 10.0, 5              # trace fades over ~10 steps; reward comes 5 steps late

def train(rule, trials=400):
    w = np.full(N_IN, 0.5)          # synapse strengths = chance that input i makes y fire
    r_avg = 0.0                     # running average of reward (what the brain expects)
    for _ in range(trials):
        e = np.zeros(N_IN)          # eligibility traces, reset between trials
        i = rng.integers(N_IN)      # one input neuron fires
        x = np.eye(N_IN)[i]
        y = float(rng.random() < w[i])          # the output neuron fires, or not
        r = 1.0 if (i == 0 and y) else 0.0      # the world rewards only "input 0 -> fire"
        for step in range(delay + 1):
            e = e * np.exp(-1 / tau_e)          # the tag fades every step
            if step == 0:
                e += x * y                      # factors 1 and 2: pre and post together
            if step == delay:                   # the reward signal arrives late
                M = r - r_avg                   # factor 3: dopamine-like surprise
                if rule == "hebb":
                    w += eta * 0.2 * x * y      # ignores the outcome
                else:
                    w += eta * e * M            # learns only from surprise
        r_avg += 0.05 * (r - r_avg)
        w = np.clip(w, 0.05, 1.0)
    return w

print("plain Hebb   :", np.round(train("hebb"), 2))
print("three-factor :", np.round(train("three"), 2))
```

```text
plain Hebb   : [1. 1. 1. 1.]
three-factor : [1.   0.05 0.05 0.05]
```

Plain Hebb strengthens all four synapses to the maximum, because all four inputs sometimes made the output fire. It cannot tell useful activity from useless activity. The three-factor rule pushes the useful synapse to the maximum and the three useless ones to the minimum. Because M is a prediction error (reward minus the running average), the useless synapses are actively weakened: they were active, and what followed was worse than average.

> **Difference:** **Two-factor vs three-factor rules.** A two-factor rule (Hebb, Oja, STDP) uses only the activity of the two neurons at the synapse, so it learns whatever correlations are present in the input, useful or not. A three-factor rule multiplies that local activity by a global signal about the outcome, so the same correlation is learned when it led to something good and unlearned when it did not. Two-factor rules find structure. Three-factor rules find structure that **pays**.

> **Real-world example:** An online store like **Daraz** could treat its recommendation system the same way. When a user sees a product suggestion and clicks it, that pairing is "eligible", but a click is not the real goal. The real outcome, a purchase that is not returned, arrives hours or days later. A three-factor-style design keeps a fading record of which recommendations each user interacted with, then strengthens the ones followed by a kept purchase and weakens the ones followed by a return. Learning from clicks alone (two factors) would reward clickbait. Waiting for the third factor rewards suggestions that actually help.

> **Looking ahead:** Some neuromorphic research chips, such as Intel's Loihi family, let researchers program local learning rules that include a third, reward-like factor, so that a spiking network can learn on the chip from delayed feedback (Chapter 17). Expect three-factor rules to be tested in robots and edge devices that must adapt in the field. Learn how eligibility traces work in standard RL algorithms such as TD(λ), because the same idea appears in both places.

> **In one line:** A three-factor rule tags synapses whose neurons were active together and changes them only if a reward signal such as dopamine arrives while the tag is still fresh.

**Brain → AI bridge:** Three-factor rules are the brain's version of **policy-gradient reinforcement learning** (Chapter 11, section 11.16). In the REINFORCE algorithm, the change to each weight is the product of "how much this weight made the chosen action more likely" (the eligibility) and "how much better than expected the return was" (the third factor). Eligibility traces also appear by name in TD(λ). The match is close in structure. The big difference is credit assignment: in a deep network, backpropagation computes each weight's eligibility exactly, while in the brain each synapse must work it out from local activity alone, which is far noisier.

## 15.11 Sleep and consolidation

Section 15.3 showed that new memories depend on the hippocampus and old ones less so. The process that moves and strengthens memories over time is called **consolidation**. Much of it seems to happen while you sleep.

Sleep is not one state. Through the night you cycle, roughly every 90 minutes, through stages that look very different on an EEG, the recording of the brain's electrical waves through the scalp (Chapter 13):

| Stage | What the EEG shows | What seems to happen to memory |
|---|---|---|
| Light non-REM sleep | Slower waves and short bursts called sleep spindles | Spindles are linked with learning facts and skills |
| Slow-wave sleep (deep non-REM) | Large, slow waves, about one per second | Hippocampal replay; many studies link it to consolidating facts and events |
| REM sleep (rapid eye movement) | Fast, wake-like activity; most vivid dreams; muscles relaxed | Linked with emotional memory and some skills; its exact role is debated |

> **The problem it solved:** If consolidation happened, something had to carry each memory from the hippocampus to the cortex. In 1994 **Matthew Wilson** and **Bruce McNaughton** recorded from many **place cells** at once in rats. Place cells are hippocampal neurons that fire when the animal is at a particular spot. Cells that had fired together while a rat explored a track tended to fire together again during the slow-wave sleep that followed, more than in the sleep before. Later studies found that some of this **replay** happens in the same order as the original path, often many times faster. Replay gave the consolidation theory a physical process to point to.

During slow-wave sleep, short, fast bursts in the hippocampus called **sharp-wave ripples** often coincide with sleep spindles in the cortex and with the large slow waves. **One leading theory** says this timing lets the hippocampus "play back" the day's episodes to the cortex while the cortex is ready to learn, so that the cortex slowly builds its own links between the pieces. In the library analogy, the night shift carries pages from the sorting desk to the stacks, and repeats the trip many nights in a row until the stacks can stand on their own.

**Theory, not fact:** A second idea, the **synaptic homeostasis hypothesis** proposed by **Giulio Tononi** and **Chiara Cirelli**, says that waking learning keeps strengthening synapses overall, and that a main job of sleep is to **weaken** synapses across the board, keeping the strongest and pruning the weak. That would save energy, make room for new learning and improve the signal-to-noise ratio of what remains. There is evidence for it, and there is debate about how it fits with replay, which strengthens specific memories. Both processes may happen.

> **Real-world example:** A **school or university LMS** could use the science of sleep and consolidation in its study planner. Instead of letting a student watch five lecture videos in one night before an exam, the planner can spread a topic over several days with short quizzes the next morning, after a night's sleep, and again a few days later. It can warn against all-night study sessions before exams, since losing sleep after learning tends to harm retention. The planner is not magic: it simply arranges study so that the brain's own consolidation can work, and section 15.12 shows the numbers.

> **Difference:** **Synaptic consolidation vs systems consolidation.** Synaptic consolidation happens at a single synapse over minutes to hours: early LTP becomes late LTP as the cell builds new proteins (section 15.6). Systems consolidation happens across brain regions over days to years: a memory that first depended on the hippocampus becomes stored in the cortex and less dependent on the hippocampus. The first is like committing a database transaction. The second is like slowly migrating data from a fast staging database into the main data warehouse.

> **Looking ahead:** Research on "sleep-like" phases for AI systems is active: networks that alternate learning with offline periods of replaying or generating past examples, and agents that summarise and reorganise their stored memories between sessions instead of only appending to them. Expect agent frameworks to add scheduled consolidation jobs that merge, compress and prune long-term memory. Learn how your agent's memory store grows, and design a clean-up job early.

> **In one line:** During sleep the hippocampus replays recent experiences while the cortex is ready to learn, which is the leading explanation of how memories are consolidated from a fast store into a slow one.

**Brain → AI bridge:** Replay inspired **experience replay** in deep reinforcement learning: DeepMind's DQN, which learned many Atari games and was published in *Nature* in 2015, stored past experiences in a buffer and trained on random mixes of them (Chapter 11, section 11.16). Replay also inspired **rehearsal** methods for continual learning, which mix old data into new training to avoid catastrophic forgetting (section 15.13 and Chapter 9, section 9.2). The synaptic homeostasis idea resembles **pruning** and weight decay. The match is loose in timing: AI replay is a design choice made by an engineer, while brain replay emerges on its own, and its exact rules are still being worked out.

## 15.12 Forgetting: a feature, not only a bug

Most of what you experience today, you will forget. That sounds like a failure. In fact, forgetting is one of the brain's most important tools.

> **From the past:** In 1885 the German psychologist **Hermann Ebbinghaus** published *Über das Gedächtnis* (*On Memory*), the first careful experimental study of memory. He used himself as the only subject. To avoid the effect of meaning, he invented **nonsense syllables** such as "WID" and "ZOF" and learned lists of them, usually 13 per row, until he could recite them perfectly. Then, after a delay, he relearned the same list and measured how much time he saved compared with the first time, his **savings** score. After about 20 minutes he had already lost a large part: relearning saved only about 58% of the original time. After a day the saving was about a third, and after a month about a fifth. Forgetting was fastest at the start and then slowed down. This shape is the **forgetting curve**. In 2015 **Jaap Murre** and **Joeri Dros** of the University of Amsterdam repeated the experiment and found a very similar curve. The lesson: forgetting follows a regular pattern you can measure and plan for, and the first hours after learning are when most is lost.

Here are Ebbinghaus's own savings scores, and a simple model that compares cramming with spaced review:

```python
import math

# Ebbinghaus's own savings scores (1885), from Murre and Dros (2015), Table 3
ebbinghaus = {"20 min": 58.2, "1 hour": 44.2, "9 hours": 35.8, "6 days": 25.4, "31 days": 21.1}
for label, s in ebbinghaus.items():
    print(f"{label:>8}  {s:5.1f}%  " + "#" * round(s / 2))

def retention_at(day, reviews, S0=1.0, k=3.0):
    """A simple teaching model: R = e^(-t/S). Each review resets R to 1 and makes
    the memory more stable; the gain is bigger when more had been forgotten."""
    S, last = S0, reviews[0]
    for r in reviews[1:]:
        R = math.exp(-(r - last) / S)    # how much was left just before this review
        S *= 1 + k * (1 - R)             # forgetting a little before review = big gain
        last = r
    return math.exp(-(day - last) / S)

cram = [0, 0.02, 0.04, 0.06]             # four reviews within about an hour on day 0
spaced = [0, 1, 3, 7]                    # four reviews on days 0, 1, 3 and 7
for name, plan in (("cramming", cram), ("spaced", spaced)):
    days = (8, 14, 30)          # all after the last review
    print(f"{name:>9}: " + "  ".join(f"day {d}: {retention_at(d, plan):5.1%}" for d in days))
```

```text
  20 min   58.2%  #############################
  1 hour   44.2%  ######################
 9 hours   35.8%  ##################
  6 days   25.4%  #############
 31 days   21.1%  ###########
 cramming: day 8:  0.1%  day 14:  0.0%  day 30:  0.0%
   spaced: day 8: 94.1%  day 14: 65.3%  day 30: 24.7%
```

The model is a teaching simplification, not Ebbinghaus's own formula. It assumes memory fades as e^(−t/S), where S is the memory's **stability**, and that each review makes the memory more stable, more so when some forgetting had happened since the last review. Under these assumptions, four reviews squeezed into one hour leave almost nothing a week later, while the same four reviews spread over a week still leave about a quarter of the memory after a month. Real studies of the **spacing effect** agree with the direction of this result: the same total study time gives better long-term memory when it is spread out.

### Why the brain forgets

| Cause | What happens | Library analogy |
|---|---|---|
| Decay | Unused synaptic changes fade over time | Ink fading on cards nobody reads |
| Interference | New learning overlaps and disturbs old memories, or old ones block new ones | Two books filed on the same shelf, pages mixed |
| Retrieval failure | The memory is there, but the cue to find it is missing | The book is in the stacks, but the index card is lost |
| Active forgetting | The brain uses dedicated processes to remove or weaken memories | Librarians clearing shelves on purpose |

There is growing evidence that forgetting is partly **active**. Animal studies have found molecular processes, some involving dopamine, that work to erase recent memories, and the brain keeps making new neurons in part of the hippocampus in some species, which may disturb older connections. Why would the brain throw away information it paid to store?

- **To generalise.** If you remembered every detail of every café, you would struggle to form the general idea "café". Forgetting details keeps the pattern. This is the same reason a model that memorises its training data overfits (Chapter 3, section 3.13).
- **To stay up to date.** Last year's parking spot, an old phone number and an outdated password are worse than useless. Forgetting makes room for the current version.
- **To keep retrieval fast.** Fewer competing memories means less interference when you search.

> **Difference:** **Brain forgetting vs catastrophic forgetting.** The brain forgets gradually and selectively: details fade first, rarely used memories fade faster, and important or often-used memories stay. A neural network trained on a new task can suffer **catastrophic forgetting**: its performance on the old task collapses quickly, because the same weights that stored the old task are overwritten by gradient descent for the new one. The brain's forgetting is mostly a feature. Catastrophic forgetting is a bug of how artificial networks share their weights, and section 15.13 shows it in code.

> **Common mistake:** Assuming that a bigger context window or a bigger vector store means an AI system no longer needs to forget. Keeping everything has the same costs for an AI as for a brain: old, wrong facts come back, retrieval gets slower and noisier, and private data stays longer than it should. Design deletion: time-to-live rules for cached answers, expiry dates on stored user facts, and clean-up jobs for stale documents in a RAG index (Chapter 7, section 7.17). In many countries data protection law also requires it.

> **Real-world example:** A food delivery app like **foodpanda** could use "forgetting curves" for its personalisation. A user's interest in a restaurant can be stored with a strength that decays over time, as in the model above, and is reset upwards every time they order again. A restaurant ordered from once, six months ago, fades from the "your favourites" list. One ordered every week stays at the top. Without decay, the app would keep pushing the biryani place a user tried once during a visit to another city.

> **In one line:** Forgetting follows a measurable curve, spaced review slows it, and the brain forgets on purpose to generalise, stay current and keep retrieval fast.

**Brain → AI bridge:** Forgetting has several AI counterparts. **Context truncation** drops old messages from an LLM's window (Chapter 8, section 8.7). **Weight decay** and **dropout** stop a network from memorising details, which helps it generalise (Chapter 4, section 4.9). **Time-to-live** settings on caches and expiry rules on memory stores are designed forgetting. **Catastrophic forgetting** during fine-tuning is the unwanted kind, and Chapter 9, section 9.3, explains how LoRA reduces it by leaving the original weights frozen. The match with biology is strongest for weight decay, which, like synaptic homeostasis, gently shrinks everything that is not actively supported.

## 15.13 Putting it all together: forgetting, replay and a memory design

This section joins three ideas from the chapter: fast and slow learning systems (section 15.3), replay during sleep (section 15.11) and forgetting (section 15.12). First you will cause catastrophic forgetting in a small neural network. Then you will fix it with a tiny "hippocampus" that replays a few old examples. Finally you will use the same ideas to design the memory of a real AI assistant.

### Catastrophic forgetting in 40 lines

The network is a two-layer MLP of the kind you built in Chapter 4, written in plain NumPy so that every step is visible. Task A has points on the left of the plane, labelled by whether they are above the middle line. Task B has points on the right, with the **opposite** rule. One network can learn both, because the two tasks live in different regions. The question is what happens if it learns them one after the other.

```python
import numpy as np

rng = np.random.default_rng(0)

def make_task(n, side):
    """Task A lives on the left (x0 < 0), task B on the right (x0 > 0).
    A: label 1 when x1 > 0.  B: label 1 when x1 < 0 (the opposite rule)."""
    x0 = rng.uniform(1, 3, n) * (-1 if side == "A" else 1)
    x1 = rng.uniform(-2, 2, n)
    y = (x1 > 0) if side == "A" else (x1 < 0)
    return np.column_stack([x0, x1]), y.astype(float)

class TinyNet:                                   # 2 -> 16 -> 1, tanh then sigmoid
    def __init__(self):
        self.W1 = rng.normal(0, 0.5, (2, 16)); self.b1 = np.zeros(16)
        self.W2 = rng.normal(0, 0.5, 16);      self.b2 = 0.0
    def forward(self, X):
        self.h = np.tanh(X @ self.W1 + self.b1)
        return 1 / (1 + np.exp(-(self.h @ self.W2 + self.b2)))
    def train(self, X, y, epochs=300, lr=0.5):
        for _ in range(epochs):                  # plain gradient descent (Chapter 4)
            p = self.forward(X)
            g = (p - y) / len(y)                 # gradient of cross-entropy loss
            gh = np.outer(g, self.W2) * (1 - self.h ** 2)
            self.W2 -= lr * self.h.T @ g;  self.b2 -= lr * g.sum()
            self.W1 -= lr * X.T @ gh;      self.b1 -= lr * gh.sum(0)
    def accuracy(self, X, y):
        return ((self.forward(X) > 0.5) == y).mean()

XA, yA = make_task(400, "A"); XB, yB = make_task(400, "B")
tA, tyA = make_task(400, "A"); tB, tyB = make_task(400, "B")   # test sets

for mode in ("sequential", "with replay"):
    rng = np.random.default_rng(1)
    net = TinyNet()
    net.train(XA, yA)
    before = net.accuracy(tA, tyA)
    if mode == "sequential":
        net.train(XB, yB)                        # learn B, never see A again
    else:
        keep = rng.choice(len(yA), 40, replace=False)  # a tiny "hippocampus" of A
        net.train(np.vstack([XB, XA[keep]]), np.concatenate([yB, yA[keep]]))
    print(f"{mode:<12} A before B: {before:.0%}   A after B: {net.accuracy(tA, tyA):.0%}"
          f"   B: {net.accuracy(tB, tyB):.0%}")
```

```text
sequential   A before B: 100%   A after B: 0%   B: 100%
with replay  A before B: 100%   A after B: 87%   B: 99%
```

Trained on A, the network is perfect on A. Trained on B alone afterwards, it becomes perfect on B and **0%** on A: it has not just forgotten A, it has learned the opposite answer for it, because B's rule spread over the whole plane. Nothing in gradient descent protects the weights that A needed. This is catastrophic forgetting, first described for neural networks by **Michael McCloskey** and **Neal Cohen** in 1989.

The second run adds a small replay buffer: 40 stored examples from A, one tenth of the original data, mixed into B's training. Accuracy on A stays at 87% while B is still learned to 99%. That is the complementary learning systems idea in miniature. A small, fast store keeps a few old experiences, and replaying them while the slow learner trains on new data stops the new data from overwriting the old knowledge.

> **Real-world example:** **ScamShield AI**, a Flutter app with a FastAPI backend that flags scam messages, retrains its classifier when new scam styles appear. Suppose a wave of fake parcel-delivery SMS messages arrives, and the team fine-tunes only on those. The model learns the new pattern and quietly gets worse at the old prize-draw and fake bank-call scams. The fix is the one in the code above: keep a fixed, balanced "replay set" of older labelled scams and normal messages, mix it into every retraining run, and test on the old evaluation set before every release (Chapter 9, section 9.10). A replay set of a few hundred well-chosen examples is cheap insurance.

Other fixes for catastrophic forgetting also borrow from the brain. **Elastic weight consolidation (EWC)**, published by **James Kirkpatrick** and colleagues at DeepMind in *PNAS* in 2017, estimates how important each weight was for the old task and makes those weights harder to change, an idea the authors linked to synaptic consolidation. **LoRA** and other parameter-efficient methods freeze the original weights and learn small add-on matrices, so the old knowledge stays untouched (Chapter 9, section 9.3).

| Method | Brain idea it resembles | How it works | Cost |
|---|---|---|---|
| Replay / rehearsal | Hippocampal replay during sleep | Mix stored old examples into new training | Storage for old data |
| Generative replay | Dreaming, reconstructing the past | A model generates fake old examples to replay | A second model |
| EWC | Synaptic consolidation, stable synapses | Penalise changes to weights important for old tasks | Extra compute per step |
| Frozen base plus adapters (LoRA) | Separate systems for separate skills | Keep old weights fixed, learn small new ones | Very small |
| RAG instead of training | Hippocampus as an external index | Put new facts in a searchable store, not in weights | A vector database |

> **Looking ahead:** **Continual learning**, letting a deployed model keep learning without forgetting, is one of the main open problems for LLMs. Today most teams freeze the model and add knowledge through RAG and memory stores, then retrain periodically. Expect more methods that update models in small, safe steps after deployment, often combining adapters, replay sets and careful evaluation. Learn to build a regression evaluation set now, because any form of continual learning is only safe if you can detect forgetting.

### Designing an assistant's memory like a brain

Now apply the chapter to a design. Imagine a tutoring assistant for a **school or university LMS**. It answers students' questions about course material, remembers each student's progress and helps them revise. Every part of its memory has a brain counterpart.

```text
   student message
          |
          v
   +--------------------------+
   | Working memory           |  context window: this conversation,
   | (prefrontal cortex)      |  trimmed by turns (Chapter 8, 8.7)
   +------------+-------------+
                | retrieve by meaning
                v
   +--------------------------+      +--------------------------+
   | Episodic store           |      | Semantic store           |
   | (hippocampus)            |      | (cortex)                 |
   | per-student events with  |      | course notes and past    |
   | dates: quiz scores,      |      | papers in a RAG index    |
   | topics asked about       |      | (Chapter 7)              |
   +------------+-------------+      +--------------------------+
                |
                | nightly job ("sleep")
                v
   +--------------------------+
   | Consolidation            |  summarise each student's week into
   | and forgetting           |  a short profile, update review dates
   |                          |  from forgetting curves, delete raw
   |                          |  chat logs after the retention period
   +--------------------------+
```

| Brain idea | Design decision in the LMS assistant |
|---|---|
| Working memory is small | Send only the recent turns plus a short student profile, not the whole history |
| Hippocampus indexes episodes | Store each quiz result and question as a dated event, searchable by topic |
| Cortex holds general knowledge | Keep course material in a RAG index shared by all students |
| Consolidation during sleep | A nightly job turns a week of events into a short profile: strong topics, weak topics |
| Reward prediction error | Schedule extra practice where the student did worse than predicted, less where they did better |
| Spacing and the forgetting curve | Set the next review date for each topic from the student's past scores |
| Forgetting on purpose | Expire raw chat logs after a fixed period; keep only the consolidated profile |
| Procedural memory | Workflows such as "book office hours" are tools in code, not text in the prompt |

This design is not copied from biology. It solves the same problems the brain solves: a small, expensive working space, a flood of new events, the need for general knowledge, and the need to drop what no longer matters. Recognising the pattern helps you make each decision deliberately.

**Brain → AI bridge:** This section is the whole chapter in one system. Replay, consolidation and a fast index protect against **catastrophic forgetting** (Chapter 9, sections 9.2 and 9.3). The working, episodic and semantic stores map onto the **context window**, agent memory and **RAG** (Chapters 5, 7 and 8). The review schedule uses prediction errors in the spirit of **reinforcement learning** (Chapter 11, section 11.16). The match is a design analogy: no part of this assistant learns the way synapses do.

## 15.14 Brain → AI bridge

| Brain idea | AI counterpart | How close the match really is | Chapter |
|---|---|---|---|
| Sensory, working and long-term memory | Raw input, context window, weights plus external stores | Good as a design pattern; sizes and mechanisms differ hugely | 5, 7, 8 |
| Episodic vs semantic memory | Agent event logs vs pre-trained knowledge and RAG documents | Useful functional split; LLMs have no built-in episode store | 7, 8 |
| Hippocampus (fast index) and cortex (slow store) | Vector index (RAG) and model weights | Close in role; RAG never "teaches" the weights unless you build that | 7 |
| Hebb's rule | Hopfield weights, co-occurrence statistics behind embeddings | Direct for Hopfield networks; loose for embeddings | 5, 12 |
| Oja's rule | PCA, weight normalisation and decay | Exact mathematically: Oja's neuron finds the first principal component | 3, 4 |
| LTP and LTD | Positive and negative weight updates | Same role; the brain's updates are local and chemical | 2, 4 |
| Early vs late LTP | Activations and KV cache vs trained weights | Loose analogy for "temporary vs lasting" | 5 |
| NMDA receptor as coincidence detector | Multiplicative gates (LSTM, GLU, attention weights) | Same logic, different purpose | 4, 5 |
| STDP | Learning rule in spiking networks; causal masking and temporal credit | Direct for SNNs; conceptual for transformers | 5, 11, 17 |
| Dopamine reward prediction error | TD error, Q-learning, critics in PPO, RLHF | Very close: the same equation fits recordings | 5, 11 |
| Three-factor rules with eligibility traces | Policy gradients, REINFORCE, TD(λ) | Close in structure; credit assignment differs | 11, 17 |
| Sleep replay and consolidation | Experience replay, rehearsal, generative replay | Directly inspired; details of brain replay still debated | 9, 11 |
| Synaptic homeostasis and scaling | Weight decay, normalisation, pruning | Same purpose; one is chemistry over hours, the other arithmetic | 4 |
| Active forgetting | Context truncation, TTL caches, data retention rules | Same purpose; AI forgetting must be designed | 7, 8 |
| Gradual forgetting vs overwriting | Catastrophic forgetting in neural networks | A difference: the brain mostly avoids what networks suffer | 9 |

## Learning and memory cheat sheet

| Rule or idea | Formula | One-line meaning |
|---|---|---|
| Hebb | Δw = η · x · y | Strengthen when both sides are active; explodes alone |
| Oja | Δw = η · y · (x − y · w) | Hebb plus a brake; weights stay size 1 and find the first principal component |
| STDP | Δw = +A₊ e^(−Δt/τ₊) if Δt > 0, −A₋ e^(Δt/τ₋) if Δt < 0 | Sender first strengthens, receiver first weakens |
| Reward prediction error | δ = r + γ · V(s′) − V(s) | Dopamine-like surprise: better or worse than expected |
| TD update | V(s) ← V(s) + α · δ | Move each prediction towards one step of reality |
| Eligibility trace | e(t) = e(t − 1) · e^(−1/τ_e) + f(pre, post) | A fading tag saying "this synapse was involved" |
| Three-factor rule | Δw = η · e · M | Change a tagged synapse only when the reward signal arrives |
| Forgetting model | R = e^(−t/S) | Memory fades fast, then slowly; reviews raise stability S |

## Chapter summary

- Memory moves through stages: **sensory memory** (under a second to a few seconds), **short-term and working memory** (a handful of chunks, held by activity) and **long-term memory** (stored in changed synapses).
- Long-term memory divides into **declarative** memory, made of **episodic** events and **semantic** facts, and **non-declarative** memory such as **procedural** skills, priming and conditioning.
- The **hippocampus** quickly binds the pieces of a new episode; the **cortex** slowly stores long-term knowledge. Patient **H.M.** showed that facts and events need the hippocampus while skills do not.
- **Hebb's rule** (1949) strengthens a synapse when both sides are active, but on its own the weights explode. **Oja's rule** (1982) adds a local brake, keeps the weights stable and makes one neuron compute the first principal component.
- **LTP** and **LTD**, discovered by **Bliss and Lømo** (1973) and studied in many systems since, are lasting increases and decreases in synaptic strength. **Kandel**'s work on *Aplysia* showed that long-term memory needs new proteins and new synapses.
- The **NMDA receptor** opens only when glutamate is present **and** the receiving cell is depolarised, letting in calcium that triggers LTP or LTD: a molecular AND gate.
- **STDP** strengthens a synapse when the sender fires a few milliseconds before the receiver and weakens it when the order is reversed, so the brain learns what predicts what.
- **Dopamine** neurons signal **reward prediction error**, as **Schultz, Dayan and Montague** showed in 1997; this is the δ of **temporal-difference learning** and the core of RL and RLHF.
- **Three-factor rules** combine a Hebbian tag (an **eligibility trace**) with a neuromodulator signal, so synapses change only when a delayed outcome confirms them.
- During **sleep**, the hippocampus **replays** recent experiences, which the leading theory says helps **consolidate** them into the cortex; the synaptic homeostasis hypothesis says sleep also weakens synapses overall.
- **Forgetting** follows the **Ebbinghaus forgetting curve**; **spaced review** slows it. The brain forgets on purpose to generalise and stay current, while neural networks suffer **catastrophic forgetting**, which **replay**, **EWC**, **LoRA** and **RAG** help prevent.

## Key terms

| Term | Simple meaning |
|---|---|
| Sensory memory | A very short, raw echo of what the senses just received |
| Working memory | The small mental space where you hold and work on a few items right now |
| Chunk | A group of items that memory treats as one unit, such as "BBC" |
| Long-term memory | Lasting memory stored in the strength and structure of synapses |
| Episodic memory | Memory of personal events with a time and place |
| Semantic memory | Memory of facts and meanings, without the event where you learned them |
| Procedural memory | Memory of skills and habits, shown by doing rather than saying |
| Hippocampus | A deep brain structure that quickly binds the parts of new memories together |
| Consolidation | The process that makes a new memory stable, at synapses and across brain areas |
| Complementary learning systems | The theory that the brain pairs a fast learner (hippocampus) with a slow one (cortex) |
| Hebb's rule | Strengthen a synapse when the neurons on both sides are active together |
| Cell assembly | A group of neurons that became linked by learning and fire together as a team |
| Oja's rule | Hebb's rule plus a local forgetting term that keeps the weights stable |
| Synaptic scaling | A slow process that turns all of a neuron's synapses up or down to keep its activity in range |
| LTP | Long-term potentiation: a lasting increase in synaptic strength |
| LTD | Long-term depression: a lasting decrease in synaptic strength |
| Dendritic spine | A tiny bump on a dendrite where many synapses sit; it grows or shrinks with learning |
| AMPA receptor | A glutamate receptor that carries the fast, everyday signal at a synapse |
| NMDA receptor | A glutamate receptor that opens only if the cell is also depolarised; a coincidence detector |
| Coincidence detector | Something that responds only when two events happen together |
| STDP | Spike-timing-dependent plasticity: the order of spikes decides strengthen or weaken |
| Dopamine | A neurotransmitter whose bursts and dips signal reward prediction errors |
| Reward prediction error | The reward received minus the reward expected |
| Temporal-difference learning | Updating a prediction from the next prediction plus any reward, one step at a time |
| Neuromodulator | A chemical, such as dopamine, that changes how other synapses behave or learn |
| Eligibility trace | A fading tag on a synapse that marks it as ready to change if a reward signal arrives |
| Three-factor rule | A learning rule that needs pre activity, post activity and a third signal such as dopamine |
| Replay | The reactivation of recent activity patterns, especially during sleep |
| Slow-wave sleep | Deep sleep with large, slow brain waves, linked with consolidating memories |
| Forgetting curve | The pattern of fast early forgetting that then slows, first measured by Ebbinghaus |
| Spacing effect | The finding that study spread over time is remembered better than study crammed together |
| Catastrophic forgetting | A neural network's sudden loss of an old skill after training on a new one |
| Elastic weight consolidation | A method that makes weights important for old tasks harder to change |

## Exercises

1. Draw the memory funnel from section 15.1 for one real event from your day, for example reading a message from a friend. Label what reached sensory memory, what you held in working memory and what you think will reach long-term memory.
2. Classify ten of your own memories as episodic, semantic, procedural, priming or conditioning. For each, say which brain areas from the table in section 15.2 are most involved.
3. Run the Hebb code with a learning rate of 0.001 and then 0.05. Record the weight size after 500 steps each time. Explain why a smaller learning rate delays the explosion but does not prevent it.
4. In the Oja code, change the covariance to `[[1.0, -0.8], [-0.8, 1.0]]`. Predict the direction the weight vector will settle on before you run it, then check against the first principal component.
5. Modify the STDP code so that A₋ equals A₊. Then pair spikes at random time differences between −50 and +50 ms for 1,000 pairs and plot the weight over time with text bars. Repeat with A₋ = 1.2 × A₊. Explain what the slightly larger A₋ does to random activity.
6. Using the NMDA truth table in section 15.7, write a Python function `nmda_open(glutamate: bool, depolarised: bool) -> bool` and a function that returns "LTP", "LTD" or "none" from a calcium level using two thresholds. Test it with five calcium values.
7. In the TD learner, move the reward from step 6 to step 7 and change γ to 0.9. Run it and explain why the burst at the cue is now smaller than 1.
8. Add a "half reward" trial to the TD learner after training (r = 0.5 instead of 1). Predict the sign and size of δ at the reward step, then run it and compare.
9. In the three-factor code, change the reward delay from 5 steps to 30 steps with τ_e = 10. Run it and explain the result using the eligibility trace formula. Then find the smallest τ_e that makes learning work again.
10. Extend the forgetting model to compare three study plans for the same four reviews: all on day 0, on days 0, 1, 2, 3, and on days 0, 2, 6, 14. Print retention on day 30 for each and write two sentences of study advice for a student.
11. In the replay code, vary the replay buffer size: 0, 10, 40, 100 and 400 examples. Plot accuracy on task A against buffer size with text bars. What is the smallest buffer that keeps task A above 80%?
12. Design the memory system for an assistant in a **hospital** appointment app, using the table in section 15.13 as a template. For each memory type say what is stored, where, for how long, and who may read it.
13. Write a one-page explanation, for a friend with no science background, of why "dopamine is the pleasure chemical" is misleading. Use the Schultz experiment and the TD code output.
14. Prepare a ten-minute talk called "What AI can learn from how we forget", using at least three ideas from this chapter and one live code demo.

## Interview questions

> **Interview:** What is Hebbian learning, and why is plain Hebb's rule unstable?

Hebbian learning is the idea, proposed by Donald Hebb in 1949, that a synapse strengthens when the sending neuron repeatedly takes part in firing the receiving neuron. In its simplest form, Δw = η · x · y, the weight change is the product of the activities on both sides. It is local and unsupervised: each synapse needs only its own two signals. It is unstable because it is positive feedback. A stronger weight makes the receiving neuron more active, and more activity makes the weight grow more, so with correlated inputs the weights grow without limit. In practice you add a brake: Oja's rule subtracts a term proportional to y² · w, which keeps the weight vector's length near 1, or you use weight bounds, normalisation or homeostatic scaling.

> **Interview:** How does Oja's rule relate to PCA?

Oja's rule, Δw = η · y · (x − y · w), is Hebb's rule plus a local decay term. Erkki Oja showed in 1982 that for a linear neuron receiving zero-mean inputs, the weight vector converges to unit length and points along the eigenvector of the input covariance matrix with the largest eigenvalue, which is the first principal component. So a single neuron with a local learning rule performs one-component PCA online, one sample at a time, without storing the dataset. Extensions such as Sanger's rule let a layer of neurons find several components. This is a neat example of a biologically plausible rule computing a standard statistical method.

> **Interview:** Explain spike-timing-dependent plasticity and why timing matters.

STDP is a form of synaptic plasticity in which the order and gap between the sending and receiving spikes decide the change. If the presynaptic spike comes a few milliseconds before the postsynaptic spike, the synapse is strengthened; if it comes after, the synapse is weakened. The effect fades as the gap grows, with a time constant of roughly 20 milliseconds in classic experiments by Markram and colleagues and by Bi and Poo in the late 1990s. Timing matters because it lets the synapse distinguish inputs that could have caused the output from inputs that came too late to matter. STDP is therefore closer to learning cause than plain correlation, and it is the standard learning rule in spiking neural networks.

> **Interview:** What is a reward prediction error, and how does it connect dopamine to reinforcement learning?

A reward prediction error is the difference between the reward you received, plus the value of where you ended up, and the value you predicted: δ = r + γ · V(s′) − V(s). Wolfram Schultz found that midbrain dopamine neurons in monkeys fire for unexpected rewards, shift their firing to cues that predict reward, and dip below baseline when a predicted reward is omitted. In 1997 Schultz, Dayan and Montague showed that this matches the error signal of temporal-difference learning. In AI, the same δ drives TD learning, Q-learning and the critic in actor-critic methods such as PPO, which is also used in RLHF for LLMs. It is one of the clearest cases where an AI algorithm explains what real neurons do.

> **Interview:** What is a three-factor learning rule, and what problem does an eligibility trace solve?

A three-factor rule changes a synapse only when three things combine: presynaptic activity, postsynaptic activity and a third, global signal such as dopamine that reports the outcome, Δw = η · e · M. The problem is timing: spikes happen in milliseconds, but rewards often arrive seconds later. An eligibility trace solves it by tagging the synapse when pre and post were active together, and letting the tag fade over time. If the reward signal arrives while the tag is still there, the synapse changes; otherwise nothing happens. In AI, the same structure appears in policy-gradient methods such as REINFORCE and in TD(λ), where eligibility traces spread credit back to earlier actions.

> **Interview:** What is catastrophic forgetting, and how would you prevent it when updating a production model?

Catastrophic forgetting is the sharp loss of performance on an old task after a neural network is trained on a new one, because gradient descent overwrites weights that the old task depended on. McCloskey and Cohen described it in 1989. To prevent it, I would first ask whether the new knowledge belongs in weights at all: facts that change often are better placed in a RAG index. If training is needed, I would mix a replay set of old examples into the new training data, use a parameter-efficient method such as LoRA that freezes the base weights, or apply a regulariser such as elastic weight consolidation. Most importantly, I would keep a fixed evaluation set for old behaviour and run it before every release, so any forgetting is caught before users see it.

> **Interview:** How does the brain's memory system compare with an LLM's context window and RAG?

The brain has a small, active working memory, a fast hippocampal system that binds new episodes and a slow cortical system that stores general knowledge, with consolidation moving memories from fast to slow during sleep. An LLM application has a context window that works like working memory, but is much larger, costs money per token and is wiped after each request. RAG works like the hippocampus as an external, fast-to-update index. The weights work like the cortex: general knowledge learned slowly. The main gap is consolidation: the brain continuously moves important memories into its long-term store, while an LLM's weights only change when you deliberately retrain, so engineers must design summarisation, storage, expiry and retraining themselves.

> **Interview:** Why does the brain forget, and what does that teach you about designing AI memory?

Forgetting follows a curve that Ebbinghaus measured in 1885: fast loss in the first hours, then a slower decline. Some of it comes from decay and interference, but part is active: the brain uses processes that weaken unused memories. Forgetting helps the brain generalise instead of memorising details, stay up to date and keep retrieval fast with fewer competing memories. For AI memory this means designing deletion as carefully as storage: expiry dates on stored user facts, time-to-live on caches, clean-up of stale documents in a RAG index, summarisation instead of keeping raw logs, and retention limits required by privacy law. A memory that never forgets becomes slow, noisy and a privacy risk.
