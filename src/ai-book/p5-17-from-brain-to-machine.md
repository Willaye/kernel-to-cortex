# Chapter 17: From Brain to Machine

Chapters 13 to 16 took you through the living brain: its parts, the neuron and its electrical spike, the way synapses change when you learn, and the tricks the cortex uses to compute on about 20 watts. This chapter crosses the bridge. It asks a practical question: which of those biological ideas have engineers turned into working machines, which ones are still in the lab, and which ones nobody knows how to copy yet?

The answer matters in real work. Every few months a company announces a "brain-like" chip, a "neuron-inspired" learning rule or a brain implant that "reads thoughts". Some of these are real progress. Some are old ideas with new marketing. As an AI engineer you will be asked whether your team should care. If you know how a Boltzmann machine learns, why spiking networks are hard to train, what a neuromorphic chip is good at and what a brain–computer interface can really decode today, you can give a calm, specific answer instead of repeating a headline.

This is also the last chapter of Part V. It ends by connecting everything you learned about the brain to the AI chapters of this volume (Chapters 2 to 9), so you can see which biological idea sits behind which piece of the AI stack you use every day.

**What you will learn in this chapter**

- Why engineers copy principles from the brain and not its exact parts
- A short recap of the McCulloch–Pitts neuron, the perceptron and the Hopfield network, with pointers to Chapter 12
- How Boltzmann machines and restricted Boltzmann machines learn by comparing "wake" and "dream" statistics
- How spiking neural networks work, why spikes block normal gradients, and how surrogate gradients fix that, in NumPy and in snnTorch
- What neuromorphic chips are (TrueNorth, SpiNNaker, Loihi, Hala Point, BrainScaleS, NorthPole) and when they help
- Learning without backpropagation: feedback alignment, the Forward-Forward algorithm, equilibrium propagation and active inference
- What brain–computer interfaces can really do today, with a working velocity decoder in NumPy
- An honest list of where the brain and AI differ: energy, data, continual learning, reliability and consciousness
- A small project: a spiking "leaky counter" that guards a payments app against PIN-guessing attacks
- How Part V connects to the AI chapters 2 to 9

> **Analogy:** Think of the **bird and the aeroplane**. People watched birds for thousands of years and tried to fly by copying them: feathers, flapping wings, even bird costumes. All of it failed. The Wright brothers succeeded in 1903 when they copied the *principle* of the bird (a curved wing makes lift, and the flyer must control roll), not its *parts*. Modern aeroplanes do not flap. They are better than birds at carrying 300 people across an ocean, and much worse at landing on a branch. AI and the brain are in the same relationship. Throughout this chapter we will ask of each idea: is this copying the **lift** (a deep principle) or the **feathers** (a surface detail)? And where is the AI "plane" still worse than the "bird"?

## 17.1 Copying the brain: principles, not parts

There are many levels at which you can copy the brain. At the bottom you copy chemistry and the shape of each cell. At the top you copy only a vague idea, such as "many simple units that learn". The lower you go, the more realistic the model, and the more computing power it costs.

```text
 Level of copying                         Example                    Cost
 ----------------------------------------------------------------------
 Molecules and ion channels               Hodgkin-Huxley model        very high
        |                                  (Chapter 14)
        v
 Spikes and membrane voltage              Leaky integrate-and-fire,   high
        |                                  spiking networks (17.4)
        v
 Rates of firing, signed weights          Artificial neurons,         low
        |                                  deep learning (Chapter 4)
        v
 Big principles only                      "Learn from data",          lowest
                                           "attention", "memory"
```

Most of modern AI lives on the third and fourth levels. A neuron in PyTorch is a weighted sum followed by a function such as ReLU. It has no voltage, no timing and no chemistry. That was a deliberate choice: it made networks easy to train with gradient descent on GPUs. The price is that some useful brain tricks, such as sparse spikes and learning from very few examples, were left behind.

There are two different goals when you take ideas from biology, and it helps to keep them apart.

> **Difference:** **Bio-inspired vs biologically plausible.** A **bio-inspired** method borrows an idea from the brain and then does whatever works best on a computer. Convolutional networks (Chapter 4, section 4.16) are bio-inspired: they borrowed local receptive fields from the visual cortex, then trained them with backpropagation, which the brain probably cannot do. A **biologically plausible** method tries to use only operations that real neurons could perform: local signals, spikes, no perfect copy of weights sent backwards. Engineers mostly want bio-inspired methods that work. Neuroscientists mostly want plausible methods that explain the brain. A paper can be excellent at one goal and poor at the other, so always ask which goal it is aiming for.

> **Key idea:** Every successful brain-to-machine transfer so far copied a principle (learning by changing connection strengths, local feature detectors, memory as a stable state) and then re-engineered it for silicon. Copying the biology in detail has mostly helped science, not products.

**Brain → AI bridge:** The idea of "many simple units with adjustable connections" from Chapters 14 and 15 became the artificial neuron and the weight matrix of Chapter 4, sections 4.2 to 4.4. The rest of this chapter looks at the ideas that went further down the ladder: stochastic units, spikes, local learning and direct links to living neurons.

> **In one line:** AI copies the brain's principles at a high level and replaces its parts with whatever trains well on a computer.

## 17.2 Three classic models in brief

Chapter 12 tells the full story of the first three brain-inspired models, with runnable code. Here is a short recap of each, so you can see where the newer ideas in this chapter come from.

### The McCulloch–Pitts neuron (1943)

In 1943 Warren McCulloch and Walter Pitts described a model neuron that adds up on/off inputs and fires if the total reaches a threshold. With the right weights it acts as an AND, OR or NOT gate, so networks of such units can compute any logic expression. It cannot learn: a person sets every weight by hand. It copies one real feature of the neuron from Chapter 14, the all-or-nothing threshold, and ignores everything else. Full detail and code: Chapter 12, section 12.3.

### Rosenblatt's perceptron (1958)

Frank Rosenblatt added learning. When the output is wrong, each weight moves a little in the direction that would have made it right: `w ← w + η · (target − output) · x`. This is close to the error-driven learning you met in Chapter 15. A single perceptron can only draw one straight line through its inputs, so it cannot learn XOR. The fix was hidden layers trained by backpropagation. Full detail and code: Chapter 12, section 12.4, and Chapter 4, section 4.2.

### The Hopfield network (1982)

John Hopfield showed that a network in which every unit connects to every other unit can store patterns as low points of an **energy** function, a single number that measures how much the units "disagree" with their connections. Start the network from a damaged pattern, update one unit at a time, and the energy can only stay the same or fall, so the network slides into the nearest stored pattern. The weights come from a Hebbian rule (Chapter 15): units that are on together in a stored pattern get a positive connection. Full detail and the image-repair demo: Chapter 12, section 12.6. Hopfield shared the 2024 Nobel Prize in Physics with Geoffrey Hinton for this line of work (Chapter 12, section 12.10).

Because the Boltzmann machine in the next section builds directly on the Hopfield energy, here is its maths card.

**Maths card: Hopfield energy**

```text
E = −½ · Σᵢ Σⱼ wᵢⱼ · sᵢ · sⱼ
```

| Symbol | Meaning in plain words | Typical value |
|---|---|---|
| E | Energy: low means the state fits the stored memories well | Negative for stored patterns |
| sᵢ, sⱼ | State of unit i and unit j: on (+1) or off (−1) | +1 or −1 |
| wᵢⱼ | Strength of the connection between units i and j | Small numbers, wᵢᵢ = 0 |
| Σᵢ Σⱼ | Add up over every pair of units | |
| ½ | Each pair is counted twice (i,j and j,i), so halve it | |

Worked example. Store one pattern p = (+1, −1, +1) in three units with the Hebbian rule wᵢⱼ = pᵢ · pⱼ. Then w₁₂ = −1, w₁₃ = +1, w₂₃ = −1. For the stored state s = (+1, −1, +1), every pair agrees with its weight: w₁₂·s₁·s₂ = (−1)(+1)(−1) = +1, w₁₃·s₁·s₃ = +1, w₂₃·s₂·s₃ = +1. The sum over unique pairs is 3, so E = −3 (the ½ cancels the double counting). For s = (+1, +1, +1), two pairs disagree: the sum is −1 + 1 − 1 = −1, so E = +1. The stored pattern sits in a valley.

```python
import numpy as np

# Three units, one stored pattern p = (+1, -1, +1)
p = np.array([1, -1, 1])
W = np.outer(p, p).astype(float)   # Hebb: w_ij = p_i * p_j
np.fill_diagonal(W, 0)             # no self-connections

def energy(s: np.ndarray) -> float:
    return -0.5 * s @ W @ s

for s in ([1, -1, 1], [1, 1, 1], [-1, 1, -1], [1, 1, -1]):
    print(s, "energy =", energy(np.array(s)))
```

```text
[1, -1, 1] energy = -3.0
[1, 1, 1] energy = 1.0
[-1, 1, -1] energy = -3.0
[1, 1, -1] energy = 1.0
```

Notice the third line. The mirror image of the stored pattern, (−1, +1, −1), has the same low energy. A Hopfield network always stores the "negative" of each memory too. With many stored patterns it also creates **spurious states**, extra valleys that mix several memories. These flaws were one reason researchers looked for a better energy-based learner.

| Model | Year | What it copied from the brain | What it added to AI | Chapter 12 section |
|---|---|---|---|---|
| McCulloch–Pitts | 1943 | Threshold, all-or-nothing firing | Neurons as logic gates | 12.3 |
| Perceptron | 1958 | Synapses that change with experience | Learning weights from errors | 12.4 |
| Hopfield network | 1982 | Hebbian learning, memory recalled from a cue | Energy functions, associative memory | 12.6 |

> **Common mistake:** Thinking that the Hopfield network is only of historical interest. The energy view returned in modern AI. "Modern Hopfield networks" with a much larger storage capacity have been shown to be closely related to the attention operation in transformers (Chapter 5, section 5.7), and energy-based thinking also shapes generative models. When you learn an old model well, you often understand a new one faster.

**Brain → AI bridge:** These three models turned the neuron of Chapter 14 and Hebb's rule of Chapter 15 into the artificial neuron, the learning rule and the idea of a memory stored in weights. Their modern descendants are the multilayer networks of Chapter 4 and the attention layers of Chapter 5.

> **In one line:** McCulloch and Pitts gave AI the threshold neuron, Rosenblatt made it learn, and Hopfield turned memory into a valley of an energy function.

## 17.3 Boltzmann machines: networks that dream

> **The problem it solved:** A Hopfield network stores patterns you give it, but it cannot discover hidden structure on its own, and it gets stuck in false valleys. In 1985 **David Ackley**, **Geoffrey Hinton** and **Terrence Sejnowski** published "A Learning Algorithm for Boltzmann Machines" in the journal *Cognitive Science*. They made two changes. First, units switch on and off **at random**, with a probability that depends on their input, so the network can jump out of shallow valleys. Second, they added **hidden units** that are never shown data and are free to learn features. The result was one of the first networks that could learn a probability model of its data, a **generative model** in today's language.

### Units that flip a coin

In a Boltzmann machine each unit is 1 (on) or 0 (off). A unit looks at its total input, which measures how much the energy would fall if it switched on, and then turns on with a probability given by the sigmoid function from Chapter 2, section 2.16. A **temperature** T controls how random this is.

**Maths card: the stochastic unit**

```text
Δᵢ = Σⱼ wᵢⱼ · sⱼ + bᵢ
p(sᵢ = 1) = 1 / (1 + e^(−Δᵢ / T))
```

| Symbol | Meaning in plain words | Typical value |
|---|---|---|
| Δᵢ | Energy gap: how much better the network fits if unit i is on | −5 to +5 |
| wᵢⱼ | Connection weight between unit i and unit j | Small numbers |
| sⱼ | State of unit j | 0 or 1 |
| bᵢ | Bias: how much unit i likes to be on by itself | Small number |
| T | Temperature: high means random, low means almost fixed | 1 during learning |
| p(sᵢ = 1) | Probability that unit i switches on | 0 to 1 |

Worked example. Suppose Δ = 2. At T = 1 the unit is on with probability 1 / (1 + e^(−2)) = 1 / (1 + 0.135) = 0.881. At T = 10 the probability is 1 / (1 + e^(−0.2)) = 0.550, almost a fair coin. At T = 0.1 it is 1.000, which is a Hopfield unit. Lowering T slowly, called **simulated annealing**, lets the network explore first and settle later.

```python
import math

def p_on(delta: float, T: float) -> float:
    # Probability that a Boltzmann unit switches on
    return 1 / (1 + math.exp(-delta / T))

for T in (0.1, 0.5, 1.0, 2.0, 10.0):
    print(f"T = {T:4.1f}   delta = +2 -> p(on) = {p_on(2, T):.3f}   "
          f"delta = -2 -> p(on) = {p_on(-2, T):.3f}")
```

```text
T =  0.1   delta = +2 -> p(on) = 1.000   delta = -2 -> p(on) = 0.000
T =  0.5   delta = +2 -> p(on) = 0.982   delta = -2 -> p(on) = 0.018
T =  1.0   delta = +2 -> p(on) = 0.881   delta = -2 -> p(on) = 0.119
T =  2.0   delta = +2 -> p(on) = 0.731   delta = -2 -> p(on) = 0.269
T = 10.0   delta = +2 -> p(on) = 0.550   delta = -2 -> p(on) = 0.450
```

If you let such a network run for a long time, it visits every possible state, but it spends more time in low-energy states. The chance of being in a state s follows the **Boltzmann distribution** from physics, which gave the machine its name: P(s) is proportional to e^(−E(s)/T). Low energy means high probability. So learning means shaping the energy so that states which look like the training data get low energy.

### Learning by comparing wake and dream

The learning rule is short and has a striking interpretation.

**Maths card: the Boltzmann learning rule**

```text
Δwᵢⱼ = η · ( ⟨sᵢ sⱼ⟩data − ⟨sᵢ sⱼ⟩model )
```

| Symbol | Meaning in plain words | Typical value |
|---|---|---|
| Δwᵢⱼ | Change to the weight between units i and j | Small |
| η | Learning rate | 0.01 to 0.1 |
| ⟨sᵢ sⱼ⟩data | How often i and j are on together while the network is shown real data | 0 to 1 |
| ⟨sᵢ sⱼ⟩model | How often they are on together when the network runs freely, with no data | 0 to 1 |

Worked example. Two pixels are on together in 60% of training images, so ⟨sᵢ sⱼ⟩data = 0.6. When the network runs on its own, it turns them on together only 20% of the time, so ⟨sᵢ sⱼ⟩model = 0.2. With η = 0.1, Δw = 0.1 × (0.6 − 0.2) = +0.04. The connection gets a bit stronger, so the network will produce that pair more often. When the two numbers are equal, learning stops: the network's "dreams" match reality.

The first term is Hebb's rule from Chapter 15: strengthen connections between units that are active together during real experience. The second term is **anti-Hebbian**: weaken connections for patterns the network produces on its own. This second phase is often described as the network dreaming. The link to real sleep has a history: in 1983 Francis Crick and Graeme Mitchison proposed in *Nature* that dream (REM) sleep might weaken unwanted connections in the cortex by "reverse learning", and in the same issue Hopfield and colleagues showed that a little "unlearning" removes spurious states from a Hopfield network. **Theory, not fact:** the idea that sleep unlearns the brain's own fantasies is a hypothesis, and Chapter 15 describes what is better established about sleep and memory replay.

### Restricted Boltzmann machines and contrastive divergence

The full Boltzmann machine was beautiful and very slow. Measuring ⟨sᵢ sⱼ⟩model needs the network to run until it settles into its long-run behaviour, for every weight update. Two changes made it practical.

1. **Restrict the wiring.** A **restricted Boltzmann machine** (RBM) has one layer of visible units and one layer of hidden units, with no connections inside a layer. Paul Smolensky described this structure in 1986 under the name "harmonium". Now all hidden units can be sampled at once given the visible ones, and the other way round.
2. **Do not wait for the dream to settle.** In 2002 Hinton published **contrastive divergence** (in *Neural Computation*): start the dream from a real data example and run just one step back and forth. The estimate is biased but works well in practice.

```text
   visible (pixels)        hidden (features)
   v1 v2 v3 v4 v5 v6        h1  h2
    \  |  \ /  |  /         ^    ^
     every visible unit connects to every hidden unit,
     but no visible-visible or hidden-hidden links

   CD-1 learning, one example:
   real v0 --> sample h0 --> rebuild v1 --> h probabilities again
   (wake)                    (one-step dream)
   ΔW = η · ( v0·h0  −  v1·h1 )
```

Here is a complete RBM in NumPy. It learns two six-pixel shapes, "left half on" and "right half on", from noisy examples. Then it repairs broken inputs and dreams up new samples.

```python
import numpy as np

rng = np.random.default_rng(1)

def sigmoid(z):
    return 1 / (1 + np.exp(-z))

# Training data: 6 pixels. Two "shapes": left half on, or right half on.
shapes = np.array([[1, 1, 1, 0, 0, 0],
                   [0, 0, 0, 1, 1, 1]], dtype=float)
data = shapes[rng.integers(0, 2, size=500)]
flip = rng.random(data.shape) < 0.05          # 5% pixel noise
data = np.abs(data - flip)

n_vis, n_hid, lr = 6, 2, 0.1
W = rng.normal(0, 0.1, (n_vis, n_hid))
b_vis = np.zeros(n_vis)                       # visible biases
b_hid = np.zeros(n_hid)                       # hidden biases

for epoch in range(200):
    for v0 in data:
        # Positive phase ("wake"): hidden units look at real data
        ph0 = sigmoid(v0 @ W + b_hid)
        h0 = (rng.random(n_hid) < ph0).astype(float)
        # Negative phase ("dream"): one step of the model's own fantasy
        pv1 = sigmoid(h0 @ W.T + b_vis)
        v1 = (rng.random(n_vis) < pv1).astype(float)
        ph1 = sigmoid(v1 @ W + b_hid)
        # CD-1 rule: <v h>_data minus <v h>_model
        W += lr * (np.outer(v0, ph0) - np.outer(v1, ph1))
        b_vis += lr * (v0 - v1)
        b_hid += lr * (ph0 - ph1)

def reconstruct(v):
    h = sigmoid(v @ W + b_hid)
    return sigmoid(h @ W.T + b_vis)

for broken in ([1, 1, 0, 0, 0, 0], [0, 0, 0, 0, 1, 1], [1, 0, 1, 0, 0, 0]):
    out = reconstruct(np.array(broken, dtype=float))
    print(broken, "->", out.round(2), "->", (out > 0.5).astype(int))

# Let the trained machine "dream": run Gibbs sampling from random noise
counts = {}
v = (rng.random(n_vis) < 0.5).astype(float)
for step in range(2000):
    h = (rng.random(n_hid) < sigmoid(v @ W + b_hid)).astype(float)
    v = (rng.random(n_vis) < sigmoid(h @ W.T + b_vis)).astype(float)
    key = "".join(str(int(x)) for x in v)
    counts[key] = counts.get(key, 0) + 1
top = sorted(counts.items(), key=lambda kv: -kv[1])[:4]
for pattern, n in top:
    print(f"dream {pattern} seen {n} times")
```

```text
[1, 1, 0, 0, 0, 0] -> [0.96 0.92 0.97 0.06 0.05 0.06] -> [1 1 1 0 0 0]
[0, 0, 0, 0, 1, 1] -> [0.03 0.05 0.07 0.95 0.97 0.93] -> [0 0 0 1 1 1]
[1, 0, 1, 0, 0, 0] -> [0.96 0.92 0.97 0.06 0.06 0.06] -> [1 1 1 0 0 0]
dream 000111 seen 1000 times
dream 111000 seen 502 times
dream 001111 seen 59 times
dream 000110 seen 58 times
```

The RBM filled in the missing pixels, like the Hopfield network, but it learned the shapes itself from noisy data. Its dreams are mostly the two real shapes, with a few near misses. Notice that it dreamed "right half" twice as often as "left half", although the data had them about equally. The sampler tends to stay in one valley for a while before crossing to the other. This **slow mixing** is a real weakness of energy-based models and one reason the field moved on.

> **Difference:** **Hopfield network vs Boltzmann machine.** A Hopfield network has fixed (deterministic) units, no hidden units, and weights set in one shot by a Hebbian rule. It stores the exact patterns you give it and recalls them. A Boltzmann machine has random units, hidden units, and weights learned slowly by comparing data statistics with the model's own samples. It learns a probability distribution, so it can generate new examples and discover features nobody labelled. Use the Hopfield picture to explain memory; use the Boltzmann picture to explain generative learning.

> **Difference:** **Boltzmann machine vs restricted Boltzmann machine.** A general Boltzmann machine allows any unit to connect to any other, which makes sampling very slow. An RBM only connects visible units to hidden units, in two layers. That restriction lets you sample a whole layer at once and train with contrastive divergence. Almost every practical use of Boltzmann machines used RBMs.

### Why RBMs mattered, and why they faded

In 2006 Hinton, Simon Osindero and Yee-Whye Teh showed that you could stack RBMs into a **deep belief network**, training one layer at a time, and then fine-tune the whole stack. This was one of the results that restarted "deep learning" (Chapter 12, section 12.7). A few years later, better activation functions (ReLU), better initialisation and GPUs made it possible to train deep networks directly with backpropagation, and RBM pre-training was mostly dropped. The deeper idea survived: learn a model of the data by giving real data low energy and the model's own fantasies high energy. You will see that idea again in the Forward-Forward algorithm (section 17.6) and in modern generative models.

> **Real-world example:** An online store like **Daraz** has millions of shoppers and products, and each shopper has rated or bought only a few items. RBMs were among the methods researchers used for this kind of recommendation problem in the late 2000s: visible units are the products a shopper has rated, hidden units learn "taste" features, and reconstruction predicts how the shopper might rate products they have not seen. A store like this would today more likely use embeddings and a two-tower model (Chapter 7) for speed and scale. Still, the idea of filling in missing values from learned structure is the same one the RBM above used to repair broken pixels.

> **Common mistake:** Calling any network with an "energy" a brain model. Energy here is a mathematical score, not the electrical or metabolic energy of Chapter 16. A Boltzmann machine's energy has nothing to do with watts. Keep the two meanings apart, especially when you explain energy-efficient hardware in section 17.5.

> **Looking ahead:** Energy-based models are likely to keep returning in new forms. Diffusion models, which generate most AI images today, can be described as learning the slope of an energy-like surface over images, and several research groups are building "probabilistic" or "thermodynamic" hardware whose physical noise does the random sampling that a Boltzmann machine needs. Expect more of this work in research news over the next few years. To be ready, make sure you understand sampling, temperature and the softmax (Chapter 2, section 2.16, and Chapter 5, section 5.13), because the same ideas control how an LLM picks its next token.

**Brain → AI bridge:** The wake-and-dream rule combines Hebbian learning (Chapter 15) with the idea of comparing reality against the network's own predictions, which is also the core of predictive coding (Chapter 16), a leading theory that is not yet settled. In AI it led to deep belief networks and the 2006 return of deep learning (Chapter 12), to the temperature setting you use when calling an LLM (Chapter 6), and to the family of generative models discussed in Chapter 5.

> **In one line:** A Boltzmann machine learns by making real data more likely and its own dreams less likely, until the two look the same.

## 17.4 Spiking neural networks

An artificial neuron in Chapter 4 sends a real number, such as 0.73, at every step. A real neuron (Chapter 14) sends nothing most of the time, and now and then a brief, all-or-nothing **spike**. Information is carried by *when* and *how often* spikes happen. A **spiking neural network** (SNN) is a network built from neurons that work like that. It is the closest thing to the real brain that engineers can train today.

> **The problem it solved:** Ordinary deep networks compute every neuron at every step, even when nothing interesting is happening. That wastes energy, which matters for a phone, a hearing aid or a sensor that runs on a small battery for months. Spiking networks only do work when a spike arrives, so a quiet input costs almost nothing. They also handle time naturally, because the membrane voltage keeps a short memory of recent inputs. Researchers have studied SNNs since the 1990s, but they were hard to train until the late 2010s, when the **surrogate gradient** method (section below) let them use the same gradient descent as normal networks.

### The leaky integrate-and-fire neuron, in steps

Chapter 14 introduced the **leaky integrate-and-fire** (LIF) neuron as a circuit: the membrane voltage charges up from input current, leaks back towards rest, and fires a spike when it crosses a threshold. For computing, we write it in discrete time steps.

**Maths card: the discrete LIF neuron**

```text
U[t] = β · U[t−1] + I[t] − S[t−1] · θ
S[t] = 1 if U[t] ≥ θ, otherwise 0
```

| Symbol | Meaning in plain words | Typical value |
|---|---|---|
| U[t] | Membrane potential at step t (the "charge" in the neuron) | 0 to about θ |
| β | Decay factor: how much charge is kept from one step to the next | 0.8 to 0.99 |
| I[t] | Input current at step t, usually a weighted sum of input spikes | Varies |
| S[t] | Output spike at step t: 1 means "fired" | 0 or 1 |
| θ | Threshold for firing | 1.0 |
| − S[t−1] · θ | Reset: after a spike, subtract the threshold | |

Worked example. Let β = 0.9, θ = 1.0 and a constant input I = 0.3. Step 1: U = 0.9 × 0 + 0.3 = 0.300. Step 2: U = 0.9 × 0.3 + 0.3 = 0.570. Step 3: U = 0.9 × 0.57 + 0.3 = 0.813. Step 4: U = 0.9 × 0.813 + 0.3 = 1.032, which crosses 1.0, so the neuron spikes and 1.0 is subtracted. The neuron fires once every 4 steps. A stronger input would make it fire more often. That is **rate coding**: the strength of a signal becomes the rate of spikes.

```python
beta, threshold, current = 0.9, 1.0, 0.3
u = 0.0
for t in range(1, 9):
    u = beta * u + current          # leak a little, then add the input
    spike = u >= threshold
    print(f"t={t}  U={u:.3f}  spike={int(spike)}")
    if spike:
        u -= threshold              # reset by subtraction
```

```text
t=1  U=0.300  spike=0
t=2  U=0.570  spike=0
t=3  U=0.813  spike=0
t=4  U=1.032  spike=1
t=5  U=0.329  spike=0
t=6  U=0.596  spike=0
t=7  U=0.836  spike=0
t=8  U=1.052  spike=1
```

### A small spiking network in NumPy

Now connect 20 input neurons to 5 output LIF neurons. The first ten inputs fire often and the last ten rarely. Output 0 is wired mostly to the busy inputs and output 4 to the quiet ones. The other three have weak random weights.

```python
import numpy as np

rng = np.random.default_rng(7)
n_in, n_out, steps = 20, 5, 50
beta, threshold = 0.9, 1.0

# Input: 20 neurons that fire at random. The first 10 fire often (40% of
# steps), the last 10 rarely (5%). This is "rate coding": strength = rate.
rates = np.array([0.4] * 10 + [0.05] * 10)
x = (rng.random((steps, n_in)) < rates).astype(float)

W = rng.normal(0.0, 0.1, (n_in, n_out))
W[:10, 0] += 0.15                   # output 0 listens to the busy inputs
W[10:, 4] += 0.6                    # output 4 listens to the quiet inputs

u = np.zeros(n_out)
spikes = np.zeros((steps, n_out))
for t in range(steps):
    u = beta * u + x[t] @ W         # leak, then add weighted input spikes
    s = (u >= threshold).astype(float)
    u -= s * threshold              # reset the neurons that fired
    spikes[t] = s

for j in range(n_out):
    row = "".join("|" if v else "." for v in spikes[:, j])
    print(f"out {j}: {row}  ({int(spikes[:, j].sum())} spikes)")
print(f"input spikes: {int(x.sum())} of {x.size} possible "
      f"({x.mean():.0%} of the time a line is active)")
```

```text
out 0: .|.|.||..||.|||.||.|.|.|.|.||.||||.|||.|.||||||.||  (33 spikes)
out 1: ..................................................  (0 spikes)
out 2: ..................................................  (0 spikes)
out 3: ..................................................  (0 spikes)
out 4: .|..||.....|.....|.....|....|.|........|...|.||...  (12 spikes)
input spikes: 230 of 1000 possible (23% of the time a line is active)
```

This picture of rows of dots and bars is called a **spike raster**, and neuroscientists draw the same kind of chart from real recordings. Three of the five outputs never fired. In a dense network every one of them would still cost a multiplication at every step. On hardware that only works when a spike arrives, silent neurons are free. Keep this in mind for section 17.5.

> **Difference:** **Rate coding vs temporal coding.** In **rate coding**, information is in how many spikes a neuron fires in a time window: more spikes means a stronger signal. It is easy to understand and easy to decode, but it needs many spikes and some time. In **temporal coding**, information is in the exact timing, such as which neuron fires first or the delay between two spikes. It can be much faster and use far fewer spikes, but it is harder to train and to read. The brain seems to use both, depending on the area. Most engineering SNNs today use rate coding or simple timing codes.

### Why spikes break backpropagation

To train any network with gradient descent (Chapter 2, section 2.13), you need the slope of the output with respect to each weight. The spike is a step function: 0 below the threshold, 1 above it. Its slope is 0 everywhere except exactly at the threshold, where it is infinite. Backpropagation multiplies slopes along the chain rule (Chapter 2, section 2.12), so a slope of 0 kills every gradient and the network never learns. This is called the **dead gradient problem** of spiking networks.

The fix is the **surrogate gradient**. In the forward pass the neuron still fires real 0/1 spikes. In the backward pass, you pretend that the step was a smooth curve, such as a "fast sigmoid", and use that curve's slope instead. The slope is largest when the voltage is near the threshold and small far from it. In plain words: "if the voltage was close to firing, nudging the weight would probably have changed the spike, so give it credit". Emre Neftci, Hesham Mostafa and Friedemann Zenke explained the method in a widely used 2019 tutorial in *IEEE Signal Processing Magazine*.

**Maths card: the fast-sigmoid surrogate**

```text
forward:   S = 1 if U ≥ θ, else 0            (true spike)
backward:  ∂S/∂U ≈ 1 / (1 + k · |U − θ|)²    (pretend slope)
```

| Symbol | Meaning in plain words | Typical value |
|---|---|---|
| S | The spike, 0 or 1 | |
| U | Membrane potential | Around θ |
| θ | Threshold | 1.0 |
| k | Sharpness of the pretend curve: large k means narrow | 2 to 25 |
| ∂S/∂U | The slope used during backpropagation | 0 to 1 |

Worked example with k = 5 and θ = 1. At U = 1.0 the surrogate slope is 1 / (1 + 0)² = 1. At U = 0.9 it is 1 / (1 + 5 × 0.1)² = 1 / 2.25 = 0.444. At U = 0 it is 1 / (1 + 5)² = 1/36 = 0.028. The true slope is 0 in all three cases.

```python
import numpy as np

def heaviside(u, threshold=1.0):
    return (u >= threshold).astype(float)          # the real spike: 0 or 1

def fast_sigmoid_grad(u, threshold=1.0, slope=5.0):
    # A smooth "pretend" slope, highest at the threshold
    return 1.0 / (1.0 + slope * np.abs(u - threshold)) ** 2

for u in (0.0, 0.5, 0.9, 1.0, 1.1, 1.5, 2.0):
    a = np.array([u])
    print(f"U={u:3.1f}  spike={heaviside(a)[0]:.0f}  true slope=0  "
          f"surrogate slope={fast_sigmoid_grad(a)[0]:.3f}")
```

```text
U=0.0  spike=0  true slope=0  surrogate slope=0.028
U=0.5  spike=0  true slope=0  surrogate slope=0.082
U=0.9  spike=0  true slope=0  surrogate slope=0.444
U=1.0  spike=1  true slope=0  surrogate slope=1.000
U=1.1  spike=1  true slope=0  surrogate slope=0.444
U=1.5  spike=1  true slope=0  surrogate slope=0.082
U=2.0  spike=1  true slope=0  surrogate slope=0.028
```

### Training a spiking layer with a surrogate gradient, in NumPy

Here is a full training loop with no deep learning library. Two output neurons must learn to tell apart two input patterns: for class 0 the first ten inputs are busy, for class 1 the last ten. The goal is for the correct output to fire 10 times in 40 steps and the wrong one not at all.

The gradient has one extra idea. Because U leaks, a weight affects the voltage not only now but at every later step, fading by β each time. So we keep an **eligibility trace** for each weight: a running record of how much that weight has pushed the voltage recently. It is updated with the same leak as U. The weight's gradient is then the error, times the surrogate slope, times the trace. Chapter 15 described a similar idea in the brain: a synapse keeps a short-lived "tag" of recent activity, and a later signal such as dopamine decides whether to turn the tag into a lasting change.

```python
import numpy as np

rng = np.random.default_rng(3)
n_in, n_out, steps = 20, 2, 40
beta, threshold, lr = 0.9, 1.0, 0.00002

def make_input(cls):
    # Class 0: inputs 0-9 are busy. Class 1: inputs 10-19 are busy.
    rates = np.full(n_in, 0.05)
    rates[cls * 10:(cls + 1) * 10] = 0.4
    return (rng.random((steps, n_in)) < rates).astype(float)

def surrogate(u):
    # Smooth stand-in for dS/dU (the true value is 0 almost everywhere)
    return 1.0 / (1.0 + 2.0 * np.abs(u - threshold)) ** 2

def run(x, W):
    u = np.zeros(n_out)
    trace = np.zeros((n_in, n_out))   # eligibility trace: dU/dW so far
    dcount_dw = np.zeros((n_in, n_out))
    count = np.zeros(n_out)
    for t in range(steps):
        u = beta * u + x[t] @ W
        trace = beta * trace + x[t][:, None]   # leaks exactly like U does
        s = (u >= threshold).astype(float)
        dcount_dw += surrogate(u) * trace      # chain rule, surrogate slope
        count += s
        u -= s * threshold                     # reset (treated as constant)
    return count, dcount_dw

# Goal: the correct output fires 10 times in 40 steps, the other one never.
W = rng.normal(0.1, 0.01, (n_in, n_out))      # both outputs start alike
for epoch in range(201):
    grad = np.zeros_like(W)
    loss, correct = 0.0, 0
    for _ in range(20):                        # a mini-batch of 20 examples
        cls = rng.integers(0, 2)
        count, dcount_dw = run(make_input(cls), W)
        target = np.where(np.arange(n_out) == cls, 10.0, 0.0)
        err = count - target
        loss += float((err ** 2).sum()) / 20
        correct += int(count[cls] > count[1 - cls])
        grad += 2 * err * dcount_dw
    W -= lr * grad / 20
    if epoch % 40 == 0:
        print(f"epoch {epoch:3d}  loss {loss:6.1f}  accuracy {correct / 20:.0%}")

for cls in (0, 1):
    count, _ = run(make_input(cls), W)
    print(f"class {cls} input -> spike counts of the outputs: {count.astype(int)}")
```

```text
epoch   0  loss  275.1  accuracy 50%
epoch  40  loss    1.4  accuracy 100%
epoch  80  loss    0.8  accuracy 100%
epoch 120  loss    0.6  accuracy 100%
epoch 160  loss    0.7  accuracy 100%
epoch 200  loss    0.3  accuracy 100%
class 0 input -> spike counts of the outputs: [10  0]
class 1 input -> spike counts of the outputs: [ 0 10]
```

At the start both outputs behave the same, so accuracy is a coin toss. After training, each output fires exactly 10 times for its own class and stays silent for the other. The spikes themselves never stopped being 0 or 1. Only the backward pass used the smooth pretend slope.

> **Common mistake:** Using a learning rate that is too large when training spiking networks. If one update pushes the voltage far below threshold, the neuron stops firing, the surrogate slope far from the threshold is tiny, and the neuron may never recover. This is the spiking version of the "dead ReLU" problem from Chapter 4. If you run the example above with a learning rate 25 times larger (0.0005), the loss first falls, then climbs, and from about epoch 120 it is stuck at exactly 100, which means the correct output neuron has stopped firing for good. Start with a small learning rate, watch the spike counts as well as the loss, and use a wider surrogate (smaller k) if neurons go quiet.

### The same idea in snnTorch

**snnTorch**, created by Jason Eshraghian, is a Python library that adds spiking neurons to PyTorch (Chapter 4, sections 4.10 to 4.14). Its `snn.Leaky` neuron is the LIF neuron above, and `surrogate.fast_sigmoid` is the surrogate slope. The code below follows the official documentation. It needs PyTorch and snnTorch, so it does not run in the NumPy-only environment used elsewhere in this part. The output below comes from a separate virtual environment with PyTorch 2.16 (CPU build) and snnTorch 1.0.0, the versions available at the time of writing (December 2026).

```bash
python -m venv .venv-snn
source .venv-snn/bin/activate
pip install torch --index-url https://download.pytorch.org/whl/cpu
pip install snntorch numpy
```

```python
import torch
import torch.nn as nn
import snntorch as snn
from snntorch import surrogate

torch.manual_seed(0)
steps, n_in, n_hidden, n_out = 25, 20, 16, 2

class SpikingNet(nn.Module):
    def __init__(self):
        super().__init__()
        grad = surrogate.fast_sigmoid(slope=25)        # the surrogate slope
        self.fc1 = nn.Linear(n_in, n_hidden)
        self.lif1 = snn.Leaky(beta=0.9, spike_grad=grad)
        self.fc2 = nn.Linear(n_hidden, n_out)
        self.lif2 = snn.Leaky(beta=0.9, spike_grad=grad)

    def forward(self, x):                              # x: (steps, batch, n_in)
        mem1 = self.lif1.reset_mem()
        mem2 = self.lif2.reset_mem()
        out_spikes = []
        for t in range(x.shape[0]):
            spk1, mem1 = self.lif1(self.fc1(x[t]), mem1)
            spk2, mem2 = self.lif2(self.fc2(spk1), mem2)
            out_spikes.append(spk2)
        return torch.stack(out_spikes)                 # (steps, batch, n_out)

net = SpikingNet()
y = torch.randint(0, 2, (64,))                         # 64 examples, 2 classes
rates = torch.full((64, n_in), 0.05)
rates[y == 0, :10] = 0.4                               # class 0: first half busy
rates[y == 1, 10:] = 0.4                               # class 1: second half busy
x = (torch.rand(steps, 64, n_in) < rates).float()      # input spikes
optimiser = torch.optim.Adam(net.parameters(), lr=1e-2)

for epoch in range(31):
    counts = net(x).sum(dim=0)                         # spike count per output
    loss = nn.functional.cross_entropy(counts, y)
    optimiser.zero_grad()
    loss.backward()                                    # works thanks to surrogate
    optimiser.step()
    if epoch % 10 == 0:
        acc = (counts.argmax(dim=1) == y).float().mean().item()
        print(f"epoch {epoch:2d}  loss {loss.item():.3f}  accuracy {acc:.0%}")
```

```text
epoch  0  loss 0.713  accuracy 39%
epoch 10  loss 0.439  accuracy 42%
epoch 20  loss 0.000  accuracy 100%
epoch 30  loss 0.000  accuracy 100%
```

PyTorch's autograd does the chain rule through time for you (this is **backpropagation through time**, the same method used for the recurrent networks of Chapter 4, section 4.17). The spike counts become the logits of a normal cross-entropy loss (Chapter 2, section 2.16). This tiny example trains on one fixed batch, so a loss of 0 here only means it memorised that batch. On a real task you would use a separate test set as in Chapter 3.

> **Difference:** **Artificial neural network (ANN) vs spiking neural network (SNN).** An ANN neuron outputs a real number at every forward pass and has no memory of time unless you add one (a recurrent layer). An SNN neuron has a membrane voltage that carries over between time steps and outputs only 0/1 spikes. ANNs are easier to train, more accurate on most benchmarks and run very well on GPUs. SNNs can be far cheaper on event-driven hardware when inputs are sparse and arrive over time, such as audio, motion sensors or event cameras. Use an ANN by default; consider an SNN when power is the main limit and the data is naturally a stream of events.

> **Real-world example:** A ride-hailing app like **Careem** could detect a possible crash or a sudden hard brake from a driver's phone accelerometer, even when the app is in the background. Running a normal neural network on every sensor reading, many times a second, drains the battery. A small spiking network could stay almost silent while the car drives normally and only do work when the acceleration pattern changes sharply. On today's phones there is no spiking chip, so the gain would come from event-driven code (only process readings that change by more than a threshold) rather than from special hardware. That event-driven habit is the useful lesson even without a neuromorphic chip.

> **Looking ahead:** Expect spiking networks to appear first in small, always-on devices: wake-word detectors, hearing aids, gesture sensors and event cameras that report only the pixels that change. Research on training larger spiking language models exists but is still early, and accuracy usually trails normal transformers. If this area interests you, learn PyTorch well (Chapter 4) and then try snnTorch's tutorials; the training ideas are the same, with time added as an extra dimension.

**Brain → AI bridge:** The LIF neuron of Chapter 14 and the eligibility "tags" of Chapter 15 become the spiking layer and its trace above. The surrogate gradient is an engineering trick that makes spikes fit into the backpropagation of Chapter 4, section 4.6, which the brain itself probably does not use (section 17.6).

> **In one line:** A spiking network sends 0/1 events over time, and surrogate gradients let it learn with backpropagation by pretending each spike was a smooth curve.

## 17.5 Neuromorphic chips

A normal computer keeps memory and processing in separate places. Every time a GPU multiplies a weight, that weight usually travels from memory to the processor. Moving data often costs much more energy than the arithmetic itself. This is called the **von Neumann bottleneck**, after the computer design described by John von Neumann in 1945 (Volume 1, Chapter 1, How a Computer Works). The brain has no such split: each synapse stores its weight right where the computation happens, and it only works when a spike arrives. Chapter 16 showed how much energy this saves.

A **neuromorphic chip** is a processor designed around those two brain principles: **memory next to compute**, and **event-driven** work, where circuits stay idle until a spike arrives.

> **From the past:** In the late 1980s **Carver Mead**, a professor at Caltech who had already helped invent the methods used to design modern chips, started building circuits that copied the physics of neurons rather than running neuron programs. He noticed that a transistor run at very low voltage passes a current that grows exponentially with voltage, much like ion channels in a nerve cell membrane. With his student **Misha Mahowald** he built a "silicon retina", a chip whose light sensors and resistor network processed an image the way the first layers of the eye do; they described it in *Scientific American* in 1991. Mead called this field **neuromorphic** engineering and set out its argument in a 1990 paper, "Neuromorphic Electronic Systems", in the *Proceedings of the IEEE*: for some problems, brain-like analog circuits could be far more efficient than digital ones. The lesson is the bird-and-plane lesson: Mead copied a physical principle (let the device's own physics do the computation), not the shape of a neuron.

### The main chips

| Chip or system | Built by | Year | Type | Notable facts |
|---|---|---|---|---|
| TrueNorth | IBM | 2014 | Digital, spiking | 4,096 cores, 1 million neurons, 256 million synapses, about 70 mW |
| SpiNNaker | University of Manchester | 2018 (million-core machine) | Many small ARM processors simulating spikes | Over 1 million cores; a SpiNNaker2 follow-up exists |
| Loihi | Intel | 2017 | Digital, spiking, on-chip learning | 128 neuron cores |
| Loihi 2 | Intel | 2021 | Digital, spiking | Up to about 1 million neurons per chip |
| Hala Point | Intel, at Sandia National Laboratories | 2024 | 1,152 Loihi 2 chips | 1.15 billion neurons, 128 billion synapses, up to 2,600 W |
| BrainScaleS-2 | Heidelberg University | late 2010s | Analog, spiking | Runs about 1,000 times faster than biological real time |
| NorthPole | IBM | 2023 | Digital, not spiking | 22 billion transistors, 256 cores, memory inside every core |

> **From the past:** In August 2014 a team at **IBM** led by **Dharmendra Modha**, with Paul Merolla as first author, published "A million spiking-neuron integrated circuit with a scalable communication network and interface" in *Science*. The chip, **TrueNorth**, was funded in part by the US research agency DARPA through its SyNAPSE program. It had 5.4 billion transistors arranged as 4,096 small "neurosynaptic" cores, together holding 1 million programmable spiking neurons and 256 million synapses, and it drew about 70 milliwatts while running at biological speed. It was a hardware triumph. In practice it was hard to use: most AI models of the time were not spiking, and converting them cost accuracy and needed special tools. IBM's later chip, NorthPole (2023), kept the idea of putting memory inside each core but dropped spikes, so it could run ordinary neural networks. The lesson: a radically efficient chip is only useful if the models and software people already use can run on it.

> **Difference:** **Neuromorphic chip vs GPU.** A **GPU** (Chapter 4, section 4.20) is built for dense arithmetic: it multiplies huge blocks of numbers in lock-step, at every step, whether they are zero or not, and it moves weights in from separate high-bandwidth memory. It is the best tool for training and serving today's transformers. A **neuromorphic chip** keeps weights inside many small cores and only computes when a spike arrives, so it can use far less energy on sparse, event-based inputs. But it handles dense workloads poorly, has small memory per core and has a much smaller software ecosystem. Choose a GPU for LLMs; consider neuromorphic hardware for always-on sensing on a tight power budget.

> **Difference:** **TrueNorth vs NorthPole.** Both come from the same IBM group and both put memory next to compute. **TrueNorth** (2014) is a spiking chip: neurons send 0/1 events and you must use spiking models. **NorthPole** (2023) is not spiking: it runs normal low-precision neural networks, such as image classifiers and, in later IBM tests, language models, with weights stored on the chip. NorthPole shows that the "memory next to compute" principle can be separated from the "spikes" principle, and that the first may matter more for current AI.

### Why event-driven computing saves work

The saving from spikes depends entirely on how sparse the activity is. The Maths card below counts operations for one layer.

**Maths card: dense vs event-driven work**

```text
dense operations  = N_in × N_out × T
event operations  = (N_in × T × r) × N_out
saving            = dense / event = 1 / r
```

| Symbol | Meaning in plain words | Typical value |
|---|---|---|
| N_in, N_out | Number of input and output neurons | 1,000 |
| T | Number of time steps | 100 |
| r | Spike rate: fraction of inputs that fire at a step | 0.01 to 0.5 |
| dense | Multiply-adds a GPU-style layer performs | |
| event | Additions an event-driven chip performs (one per spike per target) | |

Worked example. With 1,000 inputs, 1,000 outputs and 100 steps, the dense layer does 1,000 × 1,000 × 100 = 100 million multiply-adds. If only 2% of inputs fire at each step, there are 1,000 × 100 × 0.02 = 2,000 spikes, each touching 1,000 targets: 2 million additions. The saving is 1 / 0.02 = 50 times. If half the inputs fire, the saving shrinks to 2 times, and the extra cost of handling spikes can wipe it out.

```python
n_in, n_out, steps = 1000, 1000, 100

print("spike rate | dense multiply-adds | event-driven adds | saving")
for rate in (0.50, 0.10, 0.02):
    dense = n_in * n_out * steps       # GPU style: every weight, every step
    spikes = n_in * steps * rate       # how many input spikes really happen
    events = spikes * n_out            # each spike touches its targets once
    print(f"{rate:10.0%} | {dense:19,.0f} | {events:17,.0f} | {dense / events:4.0f}x")
```

```text
spike rate | dense multiply-adds | event-driven adds | saving
       50% |         100,000,000 |        50,000,000 |    2x
       10% |         100,000,000 |        10,000,000 |   10x
        2% |         100,000,000 |         2,000,000 |   50x
```

An addition is also cheaper than a multiplication, because a spike is just "1 times the weight". Real energy savings depend on the chip, the memory and the model, so treat these operation counts as an upper bound on the benefit, not a measured energy figure.

> **Common mistake:** Believing that a spiking network is automatically energy-efficient. On a GPU, a spiking network is usually *slower and more costly* than an equivalent normal network, because the GPU still processes every time step densely and the network needs many time steps. The saving only appears on event-driven hardware *and* when activity is sparse. Before you claim an SNN saves energy, ask: on what chip, at what spike rate, measured how?

> **Real-world example:** A **hospital** could give patients after heart surgery a small wearable monitor that watches their heartbeat around the clock for weeks. Sending the raw signal to a server all the time drains the battery and needs a constant connection. A tiny spiking network on a neuromorphic chip inside the monitor could stay mostly idle while the rhythm is normal, wake up when a beat arrives at an odd time, and send an alert to the ward's nursing dashboard only for suspicious patterns. The hospital would still need doctors to confirm every alert, a clinical evaluation of the false-alarm rate, and strict privacy for the heart data. This is the kind of always-on, low-power, sparse-event task where neuromorphic chips fit best.

> **Looking ahead:** Large neuromorphic research systems such as Hala Point are mainly used by research labs today. Expect the first wide commercial uses to be small: sensor chips that pre-process audio or vision at the edge, and chips that, like NorthPole, borrow "memory next to compute" without spikes. The second trend, often called **in-memory computing**, is likely to reach AI accelerators sooner than spiking chips do. To prepare, learn how quantisation and model size affect memory traffic (Chapter 5, section 5.17, and Chapter 9), because moving weights is the cost that all these chips are trying to cut.

**Brain → AI bridge:** The energy tricks of Chapter 16 (sparse spikes, memory inside each synapse, work only on events) are exactly what neuromorphic chips copy. In everyday AI work, the same pressure shows up as quantisation, sparse mixture-of-experts models and on-device inference (Chapter 5, section 5.17, and Chapter 9, section 9.13).

> **In one line:** Neuromorphic chips copy two brain principles, memory next to compute and work only when a spike arrives, and they win only when activity is sparse.

## 17.6 Learning without backpropagation

Backpropagation (Chapter 4, section 4.6) trains every network in this book. It works extremely well on computers. But most neuroscientists doubt that the brain uses it in its textbook form, for four reasons.

1. **Weight transport.** To send the error backwards, each layer must use the exact same weights as the forward pass, transposed (W2.T in the code below). A real synapse carries signals in one direction only. Nobody has found a way for a backward pathway to keep an exact copy of every forward weight.
2. **Two separate phases.** Backprop runs a forward pass, freezes everything, and then runs a different kind of computation backwards. Brains do not seem to stop and switch modes like this many times a second.
3. **Waiting for the whole network.** A layer cannot update until the error from every layer above it has arrived. This is called **update locking**.
4. **A precise global error.** Backprop needs a signed, exact error value for every neuron. Chapter 15 showed that the brain's broadcast teaching signals, such as dopamine, are slower and much less specific.

**Theory, not fact:** some researchers argue that the brain approximates backpropagation in a different form, for example with dendrites that keep separate "error" and "signal" compartments (Chapter 16). Others think it uses quite different local rules. This is an open question. Several algorithms try to learn well without the parts of backprop that look impossible for biology. They are interesting to engineers too, because local rules are easier to put on neuromorphic chips and can train layers in parallel.

### Feedback alignment (2016)

> **The problem it solved:** The weight transport problem made backprop look biologically impossible. In 2016 **Timothy Lillicrap** and colleagues published "Random synaptic feedback weights support error backpropagation for deep learning" in *Nature Communications*. They replaced the transposed forward weights in the backward pass with a **fixed random matrix** B that never changes. Surprisingly, the network still learned. During training the forward weights slowly "align" with the random feedback, so the random signal becomes useful. The method is called **feedback alignment**.

The code below compares three ways of training the same small network on the same task: backprop, feedback alignment, and a baseline where the hidden layer never learns at all.

```python
import numpy as np

rng = np.random.default_rng(0)
X = rng.normal(size=(200, 10))
teacher = rng.normal(size=(10, 3))
Y = np.tanh(X @ teacher)                          # the function to learn

def train(mode, epochs=2001, lr=0.1):
    r = np.random.default_rng(1)
    W1 = r.normal(0, 0.3, (10, 8))
    W2 = r.normal(0, 0.3, (8, 3))
    B = r.normal(0, 0.3, (3, 8))                 # fixed random feedback weights
    for epoch in range(epochs):
        h = np.tanh(X @ W1)
        out = h @ W2
        e = out - Y                               # output error
        if mode == "backprop":
            back = e @ W2.T                       # needs the exact forward weights
        else:
            back = e @ B                          # feedback alignment: random B
        d_h = back * (1 - h ** 2)
        W2 -= lr * h.T @ e / len(X)
        if mode != "frozen hidden":               # baseline: hidden layer never learns
            W1 -= lr * X.T @ d_h / len(X)
        if epoch % 500 == 0:
            print(f"{mode:18s} epoch {epoch:4d}  loss {np.mean(e ** 2):.4f}")
    # How well do W2 and B "agree"? Cosine of the angle between them.
    cos = np.sum(W2.T * B) / (np.linalg.norm(W2) * np.linalg.norm(B))
    return cos

train("frozen hidden")
train("backprop")
cos = train("feedback alignment")
print(f"alignment between W2 and the random B: cosine = {cos:.2f}")
```

```text
frozen hidden      epoch    0  loss 1.1312
frozen hidden      epoch  500  loss 0.2729
frozen hidden      epoch 1000  loss 0.2727
frozen hidden      epoch 1500  loss 0.2727
frozen hidden      epoch 2000  loss 0.2727
backprop           epoch    0  loss 1.1312
backprop           epoch  500  loss 0.0208
backprop           epoch 1000  loss 0.0065
backprop           epoch 1500  loss 0.0029
backprop           epoch 2000  loss 0.0017
feedback alignment epoch    0  loss 1.1312
feedback alignment epoch  500  loss 0.0408
feedback alignment epoch 1000  loss 0.0140
feedback alignment epoch 1500  loss 0.0081
feedback alignment epoch 2000  loss 0.0058
alignment between W2 and the random B: cosine = 0.62
```

Feedback alignment learned almost as well as backprop and far better than the frozen baseline, so the random feedback really did teach the hidden layer. The cosine started near 0 (two random matrices) and rose to 0.62: the forward weights moved to agree with the feedback. On large image tasks, plain feedback alignment falls clearly behind backprop, especially in convolutional networks, so it is a proof of principle rather than a replacement.

> **Difference:** **Backpropagation vs feedback alignment.** Both send the output error backwards to the hidden layers. **Backpropagation** sends it through the transposed forward weights, which gives the exact gradient and the best results, but needs a perfect mirror of every weight. **Feedback alignment** sends it through fixed random weights, which gives only an approximate direction, learns more slowly and scales less well, but removes the weight transport problem. Use backprop for engineering; study feedback alignment to understand how a brain might learn without a mirror.

### The Forward-Forward algorithm (2022)

> **The problem it solved:** Even with random feedback, a network still needs a separate backward pass. In December 2022 **Geoffrey Hinton** proposed the **Forward-Forward** algorithm, in a paper titled "The Forward-Forward Algorithm: Some Preliminary Investigations". It removes the backward pass completely. The network does two forward passes: one on **positive data** (real examples) and one on **negative data** (fake or wrong examples). Each layer has its own local goal: high "goodness" for positive data and low goodness for negative data. No error signal ever travels between layers.

The goodness of a layer is simply the sum of the squares of its activities. A layer learns to be very active for real data and quiet for fake data. To classify, Hinton's trick is to put the label inside the input. A positive example is an image with its correct label attached; a negative example is the same image with a wrong label. At test time you try every label and pick the one that makes the network most "excited".

**Maths card: Forward-Forward goodness**

```text
g = Σⱼ hⱼ²
p(positive) = σ(g − θ) = 1 / (1 + e^(−(g − θ)))
loss = −log σ(g_pos − θ) − log σ(θ − g_neg)
```

| Symbol | Meaning in plain words | Typical value |
|---|---|---|
| hⱼ | Activity of neuron j in this layer (after ReLU) | 0 or more |
| g | Goodness: total squared activity of the layer | 0 to 10 |
| θ | Threshold that separates "real" from "fake" | about 2 |
| σ | Sigmoid function | 0 to 1 |
| g_pos, g_neg | Goodness for a positive and a negative example | |

Worked example. With θ = 2, a positive example that gives g = 5 has p = σ(3) = 0.95: the layer is confident it is real, and the loss for it is small (−log 0.95 = 0.05). A negative example that gives g = 4 has σ(θ − g) = σ(−2) = 0.12, so its loss is −log 0.12 = 2.1, large: the layer is told to become quieter for that input.

```python
import numpy as np

rng = np.random.default_rng(0)
n_classes, n_pix = 3, 12
protos = rng.random((n_classes, n_pix)) > 0.5          # one "shape" per class

def sample(n):
    y = rng.integers(0, n_classes, n)
    x = protos[y].astype(float)
    flip = rng.random(x.shape) < 0.1                   # 10% noisy pixels
    return np.abs(x - flip), y

def with_label(x, y):
    # Forward-Forward puts the label inside the input: first 3 values = one-hot
    onehot = np.eye(n_classes)[y]
    return np.hstack([onehot, x])

def normalise(h):
    # Pass only the direction of the activity to the next layer, not its size
    return h / (np.linalg.norm(h, axis=1, keepdims=True) + 1e-8)

class FFLayer:
    def __init__(self, n_in, n_out, theta=2.0, lr=0.03):
        self.W = rng.normal(0, 0.3, (n_in, n_out))
        self.theta, self.lr = theta, lr

    def forward(self, x):
        return np.maximum(0, x @ self.W)               # ReLU

    def train_step(self, x_pos, x_neg):
        for x, sign in ((x_pos, 1.0), (x_neg, -1.0)):
            h = self.forward(x)
            g = (h ** 2).sum(axis=1)                   # goodness = sum of squares
            # sign=+1: push goodness above theta. sign=-1: push it below.
            p = 1 / (1 + np.exp(-sign * (g - self.theta)))
            dg = -sign * (1 - p)                       # d(loss)/d(goodness)
            dW = x.T @ (dg[:, None] * 2 * h) / len(x)  # local rule, no backprop
            self.W -= self.lr * dW

layers = [FFLayer(n_classes + n_pix, 20), FFLayer(20, 20)]

def predict(x):
    scores = np.zeros((len(x), n_classes))
    for label in range(n_classes):                     # try every label
        h = with_label(x, np.full(len(x), label))
        for layer in layers:
            h = layer.forward(h)
            scores[:, label] += (h ** 2).sum(axis=1)   # add up goodness
            h = normalise(h)
    return scores.argmax(axis=1)

x_test, y_test = sample(300)
for epoch in range(301):
    x, y = sample(64)
    wrong = (y + rng.integers(1, n_classes, len(y))) % n_classes
    h_pos, h_neg = with_label(x, y), with_label(x, wrong)
    for layer in layers:                               # each layer learns alone
        layer.train_step(h_pos, h_neg)
        h_pos = normalise(layer.forward(h_pos))
        h_neg = normalise(layer.forward(h_neg))
    if epoch % 100 == 0:
        acc = (predict(x_test) == y_test).mean()
        print(f"epoch {epoch:3d}  test accuracy {acc:.0%}")
```

```text
epoch   0  test accuracy 38%
epoch 100  test accuracy 94%
epoch 200  test accuracy 96%
epoch 300  test accuracy 96%
```

Each layer computed its own small gradient from its own activity and nothing else. The `normalise` step matters: it removes the size of the activity before passing it on, so the next layer cannot "cheat" by reading the previous layer's goodness and must find new features. In Hinton's paper the method reached about 1.4% test error on the MNIST handwritten digits, close to backprop on that small task. On harder tasks it still trails backprop, and choosing good negative data is a research problem of its own.

> **Difference:** **Forward-Forward vs backpropagation.** **Backpropagation** runs one forward pass and one backward pass and gives each weight its exact share of a single global error. **Forward-Forward** runs two forward passes, one on real and one on fake data, and gives each layer its own local objective, with no backward pass at all. Backprop is more accurate and well understood. Forward-Forward can, in principle, run on hardware whose internals you cannot differentiate (such as analog chips) and lets layers learn without waiting for each other. The positive and negative phases echo the wake and dream phases of the Boltzmann machine in section 17.3, and Hinton made that link himself.

### Equilibrium propagation (2017)

**Equilibrium propagation**, published by **Benjamin Scellier** and **Yoshua Bengio** in *Frontiers in Computational Neuroscience* in 2017, works on networks that settle into a stable state, like the Hopfield network. It has two phases that use the same kind of computation:

1. **Free phase.** Show the input and let the network settle. Record how strongly each pair of connected neurons is active together.
2. **Nudged phase.** Gently pull the output towards the correct answer, with a small strength β, and let the network settle again. Record the same pairs.

The weight change is proportional to the difference: Δwᵢⱼ ∝ (1/β) · (sᵢ sⱼ when nudged − sᵢ sⱼ when free). It is a local, Hebbian-looking rule, and the authors proved that for small β it follows the true gradient of the loss. It looks very like the Boltzmann rule of section 17.3, with "nudged" in place of "data" and "free" in place of "dream". It is attractive for analog hardware, where letting a physical circuit settle is cheap, and several groups have studied it as a way to train such circuits.

### Active inference

**Theory, not fact:** **active inference** is a broad theory, linked to the neuroscientist **Karl Friston** and his "free-energy principle", which he reviewed in *Nature Reviews Neuroscience* in 2010. One leading way to state it is this: the brain carries a model of the world and constantly predicts its senses, and it reduces the gap between prediction and reality in two ways. It can update its beliefs (perception and learning), or it can act to make the world match its predictions (action). This extends the predictive coding idea of Chapter 16 to movement and decision making. The theory is influential and has inspired AI agents that choose actions to reduce uncertainty, but it is debated. Critics say it is so general that it is hard to test, and it has not produced AI systems that beat standard reinforcement learning on common benchmarks. Treat it as a useful way of thinking, not as an established fact about brains.

| Method | Year | What travels between layers | Biologically plausible? | Accuracy today vs backprop |
|---|---|---|---|---|
| Backpropagation | 1970 to 1986 | Exact error through transposed weights | Doubtful | The reference |
| Feedback alignment | 2016 | Error through fixed random weights | More plausible | Close on small tasks, behind on large ones |
| Forward-Forward | 2022 | Nothing: each layer is local | More plausible | Close on MNIST, behind on harder tasks |
| Equilibrium propagation | 2017 | Activity changes after a small nudge | More plausible | Good on small tasks, slow to simulate |
| Active inference | 2000s onward | Prediction errors (a whole theory, not one rule) | Proposed as how brains work | Not a drop-in training method |

> **Common mistake:** Saying "the brain does backpropagation" or "the brain cannot do backpropagation" as if either were settled. Both claims go beyond the evidence. The honest statement is: the brain probably does not run textbook backprop, there are several plausible ways it could approximate gradient-like learning, and experiments have not yet decided between them.

> **Real-world example:** A **school or university LMS** could, one day, run a small model on each student's laptop to adapt practice questions to how the student answers, without sending answers to a server. Training with backprop on a weak laptop chip works but is costly in memory, because every layer's activity must be stored for the backward pass. A local rule such as Forward-Forward needs to keep only one layer at a time, which could make on-device learning lighter. Today the LMS team would still choose a small model trained centrally with backprop, plus privacy controls, because local rules are less accurate and less tested. The local-learning option is worth watching for privacy-first features.

> **Looking ahead:** Research on learning without backprop is likely to grow because of hardware, not only biology. Analog and optical chips can run a forward pass very cheaply but cannot easily compute a backward pass, so methods like Forward-Forward and equilibrium propagation fit them well. Expect papers that combine local rules with a small amount of backprop, and benchmarks that compare them on energy as well as accuracy. Understanding the chain rule deeply (Chapter 2, section 2.12) is still the best preparation, because every alternative is judged by how close it gets to the true gradient.

**Brain → AI bridge:** Hebbian learning, eligibility traces and dopamine-style teaching signals (Chapter 15) and predictive coding (Chapter 16) are the biological ideas these algorithms try to capture. Their AI counterpart, and the yardstick for all of them, is backpropagation with gradient descent (Chapter 2, section 2.13, and Chapter 4, section 4.6).

> **In one line:** Feedback alignment, Forward-Forward and equilibrium propagation all try to learn with local signals that a brain could plausibly compute, and all still trail backprop on hard tasks.

## 17.7 Brain–computer interfaces: what is real today

A **brain–computer interface** (BCI) is a system that records brain activity, decodes it with software, and turns it into a command for a computer, a robotic arm or a speech synthesiser. Some BCIs also send signals into the nervous system. A cochlear implant, which stimulates the hearing nerve so that some deaf people can hear, is the most widely used device of this kind. This section focuses on devices that read from the brain.

> **The problem it solved:** People with paralysis caused by spinal cord injury, stroke or **ALS** (amyotrophic lateral sclerosis, a disease that slowly destroys the nerve cells that control muscles) can be fully aware but unable to move or speak. Their motor cortex (Chapter 13) often still produces the activity for an intended movement; the signal simply cannot reach the muscles. A BCI routes around the damage: it picks up the intention in the cortex and sends it straight to a device.

### Ways to listen to the brain

```text
 Outside the skull (non-invasive)
   EEG: electrodes on the scalp       safe, cheap, very blurry signal
        |
        v
 On the brain surface or in a vessel
   ECoG grid under the skull          sharper, needs surgery
   Stentrode in a vein                no open brain surgery
        |
        v
 Inside the cortex (invasive)
   Utah array, Neuralink threads      single neurons, best signal,
                                      highest surgical risk
```

> **Difference:** **Invasive vs non-invasive BCIs.** A **non-invasive** BCI, such as an EEG headset, records through the skull and scalp. It is safe and cheap, but the skull blurs the signal, so it can detect broad states (relaxed, attending, a few imagined movements) much better than precise commands. An **invasive** BCI places electrodes in or on the brain and can record individual neurons, which allows smooth cursor control and even speech decoding. The cost is brain surgery, infection risk, and electrodes whose signal can fade as tissue reacts to them. Today, every result in the "what is real" table below that involves fast typing or speech came from an invasive device.

### Decoding is machine learning

The core of a BCI is a **decoder**, a model that maps firing rates to an intended action. Researchers in the 1980s found that many motor cortex neurons are **tuned** to a direction: each fires most for movement in its own preferred direction and less for others. With enough neurons, even a simple linear regression (Chapter 3, section 3.8) can recover the intended velocity. The simulation below records 96 neurons, as on the Utah array used in the BrainGate trials, and fits a linear decoder by least squares. Then it removes electrodes to see what happens when some stop working.

```python
import numpy as np

rng = np.random.default_rng(42)
n_neurons, n_train, n_test = 96, 2000, 500           # 96, like a Utah array

# Each neuron has a preferred direction: it fires most for that movement.
pref = rng.uniform(0, 2 * np.pi, n_neurons)
base, gain = 10.0, 8.0                               # spikes per second

def record(n):
    angle = rng.uniform(0, 2 * np.pi, n)             # intended movement
    vel = np.column_stack([np.cos(angle), np.sin(angle)])
    rate = base + gain * np.cos(angle[:, None] - pref[None, :])
    counts = rng.poisson(rate * 0.1)                 # spikes in a 100 ms bin
    return counts.astype(float), vel

def fit_decoder(counts, vel):
    X = np.hstack([counts, np.ones((len(counts), 1))])   # add a bias column
    W, *_ = np.linalg.lstsq(X, vel, rcond=None)          # least squares
    return W

def score(W, counts, vel):
    X = np.hstack([counts, np.ones((len(counts), 1))])
    pred = X @ W
    return np.mean([np.corrcoef(pred[:, i], vel[:, i])[0, 1] for i in range(2)])

c_train, v_train = record(n_train)
c_test, v_test = record(n_test)
for keep in (96, 48, 24, 12, 6):                     # electrodes that still work
    W = fit_decoder(c_train[:, :keep], v_train)
    r = score(W, c_test[:, :keep], v_test)
    print(f"{keep:3d} neurons -> correlation between intended and decoded "
          f"velocity r = {r:.2f}")
```

```text
 96 neurons -> correlation between intended and decoded velocity r = 0.97
 48 neurons -> correlation between intended and decoded velocity r = 0.94
 24 neurons -> correlation between intended and decoded velocity r = 0.90
 12 neurons -> correlation between intended and decoded velocity r = 0.82
  6 neurons -> correlation between intended and decoded velocity r = 0.71
```

Each neuron alone is noisy, because spike counts in 100 ms are small random numbers. Many noisy neurons together give a clean signal. Losing electrodes makes control worse gradually, not suddenly. Real decoders are more advanced, for example Kalman filters that also use the previous velocity, or recurrent networks and language models for speech, and they must be recalibrated as signals drift from day to day. The basic idea is this regression.

> **From the past:** In July 2006 **Leigh Hochberg**, **John Donoghue** and colleagues published "Neuronal ensemble control of prosthetic devices by a human with tetraplegia" in *Nature*. The participant was **Matthew Nagle**, a young man from Massachusetts who had been paralysed from the neck down after a stabbing in 2001. In 2004, as the first participant in the BrainGate trial, he received a 96-electrode array in his motor cortex. Three years after his injury, his neurons still changed their firing when he imagined moving his hand. Using a decoder, he moved a cursor to open simulated e-mail and to operate a television, even while talking, and he opened and closed a prosthetic hand. Nagle died in 2007. The study showed that the motor cortex keeps its "intention" signals long after paralysis, and it set the pattern that later BCI trials followed: a small number of volunteers, careful medical supervision and published, peer-reviewed results.

> **From the past:** In January 2024 **Neuralink**, the company co-founded by Elon Musk, implanted its first human volunteer, **Noland Arbaugh**, who is paralysed from the shoulders down, at the Barrow Neurological Institute in Phoenix as part of its PRIME study. The implant has 64 flexible threads carrying 1,024 electrodes, inserted by a surgical robot, and sends data wirelessly. Arbaugh used it to control a computer cursor and play chess and video games from his bed. In May 2024 Neuralink reported that a number of the threads had pulled back out of the brain, which reduced the useful signal; the company adjusted its software and decoding to recover performance. A second participant was implanted in July 2024 without the same thread problem, according to the company. The lesson: wireless, high-channel implants are real progress, but the hard problems are biological and long-term. Electrodes move, tissue reacts and decoders drift. Judge a BCI by peer-reviewed, multi-year results, not by a launch event.

### What is real today, and what is not

| Claim | Status at the time of writing (December 2026) | Example |
|---|---|---|
| Move a computer cursor by intention | Real, in clinical trials with implanted electrodes | BrainGate (2006 onward), Neuralink (2024) |
| Control a robotic arm | Real in trials, slower and less precise than a natural arm | BrainGate studies |
| Decode attempted speech into text | Real in a few trial participants | 62 words per minute (Willett and colleagues, Stanford, *Nature*, 2023); 78 words per minute with a talking avatar (Metzger and colleagues, UCSF, *Nature*, 2023) |
| Accurate speech for daily use | Real for at least one participant with ALS | 97.5% word accuracy over months (Card and colleagues, UC Davis, *New England Journal of Medicine*, 2024) |
| An implant without open brain surgery | Real in trials | Synchron's Stentrode, placed through a blood vessel; first US implant in July 2022 |
| Control simple apps with consumer EEG | Real but limited | Headsets for focus or meditation feedback |
| Read private thoughts or memories | **Not real** | No device can decode arbitrary thoughts |
| Upload or download knowledge | **Not real** | Science fiction |
| Merge human minds with AI | **Not real** | Marketing and speculation |

> **Difference:** **Decoding an intended movement vs reading a thought.** A movement BCI decodes activity from motor or speech areas while a trained, willing user *tries* to move or speak. The decoder is trained on that one person, in that one task, and still makes mistakes. "Reading thoughts" would mean decoding any idea from anyone without their effort. Those are very different problems, and only the first one is solved, partly, today. When a headline says a device "reads minds", check which one it really did.

> **Real-world example:** A **hospital** neurology ward that joins a BCI trial would handle a new kind of patient record: hours of neural recordings per day, decoder versions and calibration sessions, next to normal medical notes. The software team would need strict consent tracking, encryption at rest, audit logs of who viewed which session, and a way for the patient to withdraw and have data deleted. This is the same privacy engineering as for any medical record system, with a higher risk, because neural data could one day reveal more about a person than they agreed to share.

> **Warning:** Neural data is among the most sensitive personal data there is. Some jurisdictions have started to write laws that treat it as a special category. If you ever build software that touches EEG or implant data, even from a consumer headset, treat it like medical data: collect the minimum, get clear consent, encrypt it and never use it for advertising.

> **Looking ahead:** Expect speech BCIs to be the first to move from research trials towards approved medical devices, because the benefit for people who cannot speak is so large. Expect more devices that avoid open brain surgery, and decoders that use language models (Chapter 5) to turn noisy neural guesses into fluent sentences, the same way your phone keyboard corrects typos. To work in this field, combine signal processing, the ML of Chapter 3 and the sequence models of Chapters 4 and 5 with a serious understanding of medical ethics and privacy.

**Brain → AI bridge:** The motor and speech areas of Chapter 13 and the spikes of Chapter 14 are the raw signal. The AI counterparts are regression and classification (Chapter 3), sequence models (Chapter 4, section 4.17) and language models that clean up decoded text (Chapter 5).

> **In one line:** Today's BCIs decode intended movement and attempted speech from implanted electrodes in a few trial volunteers; they do not read thoughts.

## 17.8 Brain vs AI: the honest list

People often compare brains and AI with a single number, such as "the brain has 100 trillion synapses and GPT has a trillion parameters, so we are 1% of the way there". Such comparisons hide more than they show. A synapse is not a parameter, and a spike is not a floating-point operation. The table below compares them on the dimensions that matter for engineering, and says how confident science is about each.

| Dimension | Human brain | Today's AI (LLMs on GPUs) | How solid is the comparison? |
|---|---|---|---|
| Power | About 20 W for the whole brain (Chapter 16) | A single data-centre GPU can draw up to about 700 W; training a frontier model uses many thousands of them | Solid for power; "operations per joule" is hard to compare fairly |
| Data to learn language | Children learn from fewer than about 100 million words by their early teens (the budget used by the BabyLM research challenge) | Large models train on trillions of tokens, thousands of times more | Solid in order of magnitude |
| Learning from one example | Often enough for a new face, word or rule | Needs many examples in training; in-context learning (Chapter 6) helps at use time | Solid |
| Continual learning | Learns all life without wiping old skills | New training can overwrite old skills: **catastrophic forgetting** | Solid |
| Speed of parts | Neurons fire at most a few hundred times a second, usually far less | Transistors switch billions of times a second | Solid, but the brain wins by being massively parallel |
| Memory and compute | Stored together in synapses | Separate; moving weights costs most of the energy | Solid |
| Reliability | Copes with noise, damage and new situations; makes systematic errors too (illusions, biases) | Can fail on small changes to the input (adversarial examples), and can state false things fluently | Partly solid; both fail, in different ways |
| Body and world | Learns by acting in a physical world, with senses and goals | Mostly learns from text and images collected by others | Solid; how much it matters is debated |
| Consciousness | Humans report experience | Unknown whether AI has or could have any | **Not settled** |

**Theory, not fact:** there is no agreed scientific theory of consciousness. Leading candidates, such as global workspace theory and integrated information theory, disagree about what it is and how to measure it, and they give different answers about whether an AI system could be conscious. When someone claims an LLM is or is not conscious, the honest reply is that science cannot yet test the claim.

### Catastrophic forgetting in 40 lines

Catastrophic forgetting was described for neural networks by Michael McCloskey and Neal Cohen in 1989. The demo below trains one small network on task A, then on task B. Task A lives at the top of the input space and task B at the bottom, so one network *could* learn both. Then it shows a fix inspired by the brain's replay of memories during sleep (Chapter 15): mix a few old examples into the new training.

```python
import numpy as np

rng = np.random.default_rng(0)

def task(n, top):
    # Task A lives at the top (y about +2): label 1 if x > 0.
    # Task B lives at the bottom (y about -2): label 1 if x < 0.
    x = rng.uniform(-3, 3, n)
    y = rng.normal(2 if top else -2, 0.5, n)
    label = (x > 0) if top else (x < 0)
    return np.column_stack([x, y]), label.astype(float)

def init():
    r = np.random.default_rng(1)
    return [r.normal(0, 0.5, (2, 16)), np.zeros(16), r.normal(0, 0.5, 16), 0.0]

def forward(p, X):
    h = np.tanh(X @ p[0] + p[1])
    return h, 1 / (1 + np.exp(-(h @ p[2] + p[3])))

def train(p, X, Y, epochs=300, lr=0.5):
    for _ in range(epochs):
        h, out = forward(p, X)
        d = (out - Y) / len(X)                     # cross-entropy gradient
        dh = np.outer(d, p[2]) * (1 - h ** 2)
        p[2] -= lr * h.T @ d
        p[3] -= lr * d.sum()
        p[0] -= lr * X.T @ dh
        p[1] -= lr * dh.sum(axis=0)

def acc(p, X, Y):
    return ((forward(p, X)[1] > 0.5) == Y).mean()

XA, YA = task(400, top=True)
XB, YB = task(400, top=False)

p = init()
train(p, XA, YA)
print(f"after task A:             A {acc(p, XA, YA):.0%}   B {acc(p, XB, YB):.0%}")
train(p, XB, YB)
print(f"after task B (no replay): A {acc(p, XA, YA):.0%}   B {acc(p, XB, YB):.0%}")

p = init()
train(p, XA, YA)
keep = rng.choice(len(XA), 40, replace=False)      # replay 10% of old examples
train(p, np.vstack([XB, XA[keep]]), np.concatenate([YB, YA[keep]]))
print(f"after task B (replay):    A {acc(p, XA, YA):.0%}   B {acc(p, XB, YB):.0%}")
```

```text
after task A:             A 100%   B 0%
after task B (no replay): A 1%   B 100%
after task B (replay):    A 96%   B 99%
```

Without replay, learning task B destroyed task A completely. Replaying just 40 old examples kept both. Other fixes protect the weights that mattered for old tasks, such as **elastic weight consolidation** (Kirkpatrick and colleagues, *PNAS*, 2017), whose authors cited synaptic consolidation in the brain as their inspiration. In LLM work this is why fine-tuning (Chapter 9) can make a model worse at things it used to do, and why teams mix general data into fine-tuning sets and keep old evaluation tests.

> **Difference:** **Catastrophic forgetting vs normal forgetting.** Human forgetting (Chapter 15) is gradual and selective: details fade, important and often-used memories stay, and relearning is fast. **Catastrophic forgetting** in a network is sudden and total: new training moves shared weights so far that an old skill collapses, as in the demo, where task A fell from 100% to 1%. The brain likely avoids it by separating fast learning in the hippocampus from slow learning in the cortex and by replaying memories. AI fixes copy those ideas: replay buffers, protected weights and retrieval (Chapter 7) instead of retraining.

> **Real-world example:** **ScamShield AI**, a Flutter app with a FastAPI backend that flags scam messages in Urdu and English, faces new scam styles every month. If the team fine-tunes its classifier only on last month's new scams, it may forget older scam patterns that criminals still use. A safe update plan mixes new examples with a fixed sample of older labelled messages (replay), and runs the full historical test set before every release (Chapter 9, section 9.10). Some new knowledge, such as a list of fake bank numbers, does not belong in the weights at all and is better kept in a database the model can look up, which is the RAG idea of Chapter 7.

> **From the past:** In October 2013 the European Union launched the **Human Brain Project**, a ten-year research flagship with a budget of around one billion euros, coordinated at first by the neuroscientist **Henry Markram** at EPFL in Switzerland. Its public message centred on building detailed computer simulations of the brain. On 7 July 2014 a group of neuroscientists sent an open letter to the European Commission, and within days several hundred researchers had signed it. They argued that the project's focus was too narrow, that its goals were not shared by most of the field and that its management was not open enough, and some threatened to boycott it. A mediation led by **Wolfgang Marquardt** reported in March 2015 and recommended major changes to governance and focus, and the leadership structure changed. The project continued until September 2023 and left behind **EBRAINS**, a shared research infrastructure for brain data, models and neuromorphic computing, including access to SpiNNaker and BrainScaleS. The lesson: "we will simulate the brain" is an inspiring headline and a poor project goal. Concrete tools and shared data turned out to be the lasting value.

> **Common mistake:** Saying an AI model is "X percent of a human brain" because of its parameter count. Parameters and synapses are different things: a synapse changes on several timescales, is affected by chemicals and sits inside a cell that computes in its dendrites (Chapter 16). Compare systems on what they do (tasks, data needed, energy per task, reliability), not on counts of parts.

> **Looking ahead:** The gaps in the table are where much AI research is heading: smaller models that learn from less data, systems that keep learning after deployment without forgetting, and lower energy per answer. Expect "continual learning" and "sample efficiency" to become standard items on model release notes, not only research topics. The practical skill to build now is evaluation: keep fixed test sets for old abilities and measure them every time you change a model (Chapter 9).

**Brain → AI bridge:** The energy figures of Chapter 16, the memory systems and replay of Chapter 15 and the hippocampus–cortex split of Chapter 13 explain most rows of the honest list. Their AI counterparts are quantisation and efficient serving (Chapter 9), in-context learning (Chapter 6), retrieval (Chapter 7), agent memory (Chapter 8, section 8.7) and careful fine-tuning (Chapter 9).

> **In one line:** The brain still beats AI on energy, data efficiency and lifelong learning, AI beats the brain on speed and scale, and nobody can yet compare them on consciousness.

## 17.9 Putting it all together: a spiking guard for a payments app

This project turns the leaky integrate-and-fire neuron into a small piece of production logic. A payments app like **JazzCash** or **Easypaisa** must stop attackers who guess a user's PIN, without locking out a careless user who mistypes twice. The usual solution is a rate limit: "no more than N failures in M minutes" (Volume 1, section 36.6 shows how to build one with Redis). That needs a list of timestamps per account, and a fixed window that an attacker can learn to stay just under.

A LIF neuron is a **leaky counter**. Each failed attempt adds 1 to its "membrane potential" U. Between events, U decays with time constant τ. When U reaches a threshold, the neuron "spikes" and raises an alert. It needs only two numbers per account (U and the time of the last event), it only does work when an event arrives, and it naturally weights recent failures more than old ones. Real brains use neurons with different time constants side by side, so we use two neurons per account: a **fast** one that catches bursts and a **slow** one that catches patient attackers.

**Maths card: the event-driven leaky counter**

```text
U ← U · e^(−Δt / τ) + 1        (on every failed attempt)
alert and reset U to 0 when U ≥ θ
steady state for one event every Δt seconds:  U* = 1 / (1 − e^(−Δt / τ))
```

| Symbol | Meaning in plain words | Typical value |
|---|---|---|
| U | Current "suspicion" for this account | 0 to θ |
| Δt | Seconds since the previous failed attempt | 1 to 10,000 |
| τ | Time constant: how many seconds until U falls to about 37% | 120 (fast), 1,800 (slow) |
| θ | Threshold for an alert | 4 (fast), 8 (slow) |
| U* | The level U settles at if failures arrive at a steady pace | |

Worked example. An attacker tries once every 50 seconds. For the fast neuron, e^(−50/120) = 0.659, so U* = 1 / (1 − 0.659) = 2.93. That is below θ = 4, so the fast neuron will **never** fire, however long the attack lasts. For the slow neuron, e^(−50/1800) = 0.973, so U* = 1 / 0.027 = 36.5, far above θ = 8: it fires after about nine attempts. This is why one time scale is not enough.

```python
import math
from dataclasses import dataclass

@dataclass
class LeakyCounter:
    tau: float              # seconds: how fast the "suspicion" leaks away
    threshold: float        # alert when the leaky count reaches this
    u: float = 0.0          # membrane potential = current suspicion
    last_t: float = 0.0     # time of the last event
    alerts: int = 0

    def on_event(self, t: float, weight: float = 1.0) -> bool:
        # Leak for the time that passed since the last event, then add input.
        self.u *= math.exp(-(t - self.last_t) / self.tau)
        self.u += weight
        self.last_t = t
        if self.u >= self.threshold:       # the neuron "spikes": raise an alert
            self.alerts += 1
            self.u = 0.0              # reset after the spike
            return True
        return False

# Failed PIN attempts, in seconds since midnight, for three accounts
events = {
    "careless user": [100, 400, 2000, 2050, 5000, 9000],
    "fast attacker": [3000, 3004, 3009, 3013, 3020, 3026, 3031, 3040],
    "slow attacker": [t * 50.0 for t in range(1, 13)],
}

for name, times in events.items():
    fast = LeakyCounter(tau=120, threshold=4, last_t=times[0])     # bursts
    slow = LeakyCounter(tau=1800, threshold=8, last_t=times[0])    # long runs
    for t in times:
        if fast.on_event(t):
            print(f"{name:13s} t={t:6.0f}s  FAST neuron fired: lock for 15 min")
        if slow.on_event(t):
            print(f"{name:13s} t={t:6.0f}s  SLOW neuron fired: call the customer")
    if fast.alerts + slow.alerts == 0:
        print(f"{name:13s} no alert (fast u={fast.u:.2f}, slow u={slow.u:.2f})")
```

```text
careless user no alert (fast u=1.00, slow u=1.17)
fast attacker t=  3020s  FAST neuron fired: lock for 15 min
slow attacker t=   450s  SLOW neuron fired: call the customer
```

The careless user, with six mistakes spread over the day, never triggers anything. The fast attacker is locked out on the fifth attempt, 20 seconds into the attack. The slow attacker stays under the fast neuron's steady state, exactly as the Maths card predicted, and the slow neuron catches them on the ninth attempt.

In a real backend the two numbers per account would live in Redis or PostgreSQL, updated in one atomic operation per failed attempt, and the alert would publish an event to the fraud team's queue. The weights can carry meaning too: a failure from a new device could add 2 instead of 1, like a stronger synapse. You can tune τ and θ from past attack logs, which is a small, explainable form of learning. Compare it with a black-box classifier (Chapter 3): the leaky counter is cheaper, easier to explain to an auditor and easy to test, while a classifier can combine many more signals. Many teams would use both, with the counter as a fast first gate.

> **Real-world example:** A food delivery app like **foodpanda** could use the same leaky counter for a different event: order cancellations by a restaurant. One cancellation on a busy night is normal. Five within an hour suggests the kitchen is overloaded, and the app could pause new orders to that restaurant for a short time and tell the restaurant why. A slow neuron with a time constant of a few days could flag restaurants whose cancellation rate creeps up over a week. The same two numbers per restaurant, updated only when a cancellation happens, give both signals.

**Brain → AI bridge:** The membrane time constant of Chapter 14 and the event-driven efficiency of Chapter 16 become a two-variable fraud rule. This is the bird-and-plane lesson at small scale: we kept the principle (leaky integration over time, fire at a threshold) and dropped everything else.

> **In one line:** A leaky integrate-and-fire neuron is a two-number, event-driven rate limiter, and two time constants catch both fast and slow attackers.

## 17.10 Closing Part V: from the living brain to the AI chapters

Part V started with a tour of the brain and ends here, at the point where biology hands over to engineering. The table shows where each biological idea from Chapters 13 to 17 reappears in the AI chapters 2 to 9, so you can reread those chapters with the biology in mind.

| Part V idea | Where you met it | Where it lives in the AI chapters |
|---|---|---|
| Neurons sum inputs and fire past a threshold | Chapter 14 | Artificial neuron, weights and activation functions: Chapter 4, sections 4.2 and 4.3 |
| Learning changes synapse strength | Chapter 15 | Weights, gradients and gradient descent: Chapter 2, sections 2.11 to 2.13 |
| Error-driven learning and teaching signals | Chapters 15 and 17 | Loss functions and backpropagation: Chapter 4, sections 4.5 and 4.6 |
| Receptive fields and the visual pathway | Chapter 16 | Convolutional networks: Chapter 4, section 4.16 |
| Working memory and attention | Chapters 13 and 15 | Context window and self-attention: Chapter 5, sections 5.7 to 5.9 |
| Hippocampus as an index to cortex memories | Chapters 13 and 15 | Embeddings and retrieval (RAG): Chapter 7 |
| Reward prediction error and dopamine | Chapter 15 | Reinforcement learning and RLHF: Chapter 2, section 2.3, and Chapter 5, section 5.12 |
| Planning by the frontal lobe | Chapter 13 | Agents that plan and use tools: Chapter 8, sections 8.2 and 8.8 |
| Replay, consolidation and forgetting | Chapters 15 and 17 | Fine-tuning, LoRA and avoiding forgetting: Chapter 9, sections 9.2 and 9.3 |
| 20 watts, sparse spikes, memory next to compute | Chapters 16 and 17 | GPUs, quantisation and serving costs: Chapter 4, section 4.20, Chapter 5, section 5.17, and Chapter 9, section 9.13 |
| Predictions and prediction errors | Chapter 16 | Next-token prediction and training loss: Chapter 5, section 5.12 |

If you read this part first, go to Chapter 2 next and keep this table open. If you came here after the AI chapters, pick the row that surprised you most and reread that AI section. The biology will not change how you write the code, but it will change how you explain it, and it will help you spot the next "brain-inspired" claim that copies the feathers instead of the lift.

> **Key idea:** AI took a handful of deep principles from the brain (adjustable connections, layered feature detectors, attention, memory retrieval, learning from reward) and re-engineered them for silicon. The parts it has not yet captured well (energy efficiency, learning from few examples, lifelong learning without forgetting) are the most likely sources of the next big changes.

## 17.11 Brain → AI bridge

| Brain idea | AI counterpart | How close the match really is | Chapter |
|---|---|---|---|
| Threshold neuron (Chapter 14) | McCulloch–Pitts unit, artificial neuron | Loose: keeps the threshold, drops time and chemistry | 4, 12 |
| Hebbian learning (Chapter 15) | Hopfield weights, Boltzmann positive phase | Close in form, much simpler than real plasticity | 12, 17 |
| Sleep and replay (Chapter 15) | Boltzmann "dream" phase, replay buffers | Analogy for the dream phase; close in spirit for replay | 9, 17 |
| Spikes and membrane leak (Chapter 14) | Spiking neural networks, LIF layers | Close for single neurons, simplified networks | 17 |
| Synaptic tags and eligibility (Chapter 15) | Eligibility traces in SNN training | Close in idea | 17 |
| Energy efficiency (Chapter 16) | Neuromorphic chips, in-memory computing | Copies the principle; still far from 20 W for brain-scale work | 4, 9, 17 |
| Local learning without weight mirrors | Feedback alignment, Forward-Forward, equilibrium propagation | Plausible candidates; none proven to be the brain's method | 17 |
| Motor and speech cortex activity (Chapter 13) | BCI decoders using regression and sequence models | Real and working, for intended movement and speech only | 3, 5, 17 |
| Lifelong learning without forgetting | Replay, protected weights, RAG | Partial: AI still forgets far more easily | 7, 9 |
| Consciousness | None known | Unknown, not testable today | None |

## Chapter summary

- AI copies **principles** from the brain, not its parts, like an aeroplane copies the lift of a wing but not the feathers. Bio-inspired methods aim to work; biologically plausible ones aim to explain the brain.
- The **McCulloch–Pitts neuron**, the **perceptron** and the **Hopfield network** (Chapter 12) gave AI the threshold unit, error-driven learning and memory as a low point of an energy function.
- **Boltzmann machines** add random units and hidden units, and learn by comparing correlations in real data ("wake") with correlations in the model's own samples ("dream"). **RBMs** and **contrastive divergence** made this practical and helped restart deep learning in 2006.
- **Spiking neural networks** send 0/1 spikes over time using LIF neurons. Spikes have no useful gradient, so training uses **surrogate gradients**: real spikes forward, a smooth pretend slope backward, often with **eligibility traces**. snnTorch provides this on top of PyTorch.
- **Neuromorphic chips** (TrueNorth, SpiNNaker, Loihi, Hala Point, BrainScaleS) put memory next to compute and work only on events. Savings scale with sparsity (about 1/r) and appear only on suitable hardware. NorthPole keeps memory next to compute without spikes.
- Textbook **backpropagation** looks biologically doubtful (weight transport, separate phases, locking, exact errors). **Feedback alignment**, **Forward-Forward** and **equilibrium propagation** learn with local signals but trail backprop on hard tasks. **Active inference** is a theory, not a settled fact.
- **BCIs** decode intended movement and attempted speech from implanted electrodes in a few volunteers (BrainGate, Neuralink, Synchron, speech decoders of 2023 and 2024). They do not read thoughts. Neural data needs medical-grade privacy.
- The **honest list**: the brain wins on energy, data efficiency and continual learning; AI wins on speed and scale; consciousness cannot be compared yet. **Catastrophic forgetting** is real, and **replay** is a simple, brain-inspired fix.
- A LIF neuron makes an event-driven **leaky counter**, and two time constants catch both bursts and slow attacks in a payments app.

## Key terms

| Term | Simple meaning |
|---|---|
| Bio-inspired | Borrowing an idea from biology, then doing whatever works best on a computer |
| Biologically plausible | Using only operations real neurons could perform |
| Energy function | A score that is low when a network's state fits its stored knowledge |
| Spurious state | An unwanted extra memory valley in a Hopfield network |
| Boltzmann machine | A network of random on/off units, with hidden units, that learns a probability model of data |
| Temperature | A setting that controls how random a unit's choices are |
| Restricted Boltzmann machine (RBM) | A two-layer Boltzmann machine with no links inside a layer |
| Contrastive divergence | A fast, approximate way to train an RBM using one short "dream" step |
| Spiking neural network (SNN) | A network whose neurons send 0/1 spikes over time |
| Rate coding | Carrying information in how often a neuron spikes |
| Temporal coding | Carrying information in exactly when a neuron spikes |
| Surrogate gradient | A smooth pretend slope used in place of the spike's zero slope during training |
| Eligibility trace | A fading record of how much a weight recently affected a neuron |
| Neuromorphic chip | A processor that copies brain principles: memory next to compute, event-driven work |
| Von Neumann bottleneck | The energy and time cost of moving data between separate memory and processor |
| Weight transport problem | Backprop's need for a backward path that mirrors every forward weight exactly |
| Feedback alignment | Training with fixed random backward weights instead of the transposed forward weights |
| Forward-Forward algorithm | Training each layer locally to be active for real data and quiet for fake data |
| Equilibrium propagation | Learning from the difference between a free and a slightly nudged settled state |
| Active inference | A theory that brains act and perceive to reduce the gap between predictions and senses |
| Brain–computer interface (BCI) | A system that decodes brain activity into commands for a device |
| Decoder | The model inside a BCI that maps neural activity to an intended action |
| Catastrophic forgetting | A network losing an old skill suddenly when trained on a new one |

## Exercises

1. Pick three AI ideas from Chapters 4 to 8 and, for each, write one sentence saying whether it copies the "lift" (a principle) or the "feathers" (a surface detail) of the brain.
2. Change the Hopfield maths-card code to store two patterns in four units. Find all 16 states, compute each energy and list the valleys. Which are spurious?
3. In the Boltzmann temperature code, add T = 0.01 and T = 100. Explain in two sentences what happens to the unit at each extreme.
4. Train the RBM in section 17.3 on three shapes instead of two, with three hidden units. Does it still repair broken inputs? How often does each shape appear in its dreams?
5. In the single LIF neuron code, find the smallest constant input that still makes the neuron fire, with β = 0.9 and θ = 1. Explain the answer with the formula for a geometric series.
6. In the NumPy SNN training code, change the target spike count from 10 to 3 and to 20. Report the final spike counts and explain any problem you see.
7. Run the snnTorch example in its own virtual environment. Replace `surrogate.fast_sigmoid(slope=25)` with `surrogate.atan()` and compare the loss curve.
8. Extend the events table code to include a 0.5% spike rate and a fixed overhead of 3 operations per spike for routing. At which spike rate does the event-driven chip stop saving work?
9. In the feedback alignment code, print the cosine between W2 and B every 500 epochs. Plot it as an ASCII bar chart and describe how alignment grows.
10. Add a third layer to the Forward-Forward code and measure test accuracy. Then remove the `normalise` call and explain the change.
11. In the BCI decoder, add a slow drift: after training, shift every neuron's preferred direction by a random amount up to 20 degrees. Measure the drop in r and propose a recalibration plan.
12. In the catastrophic forgetting demo, try replaying 1, 5, 20 and 100 old examples. Make a table of task A accuracy and find the smallest replay set that keeps A above 90%.
13. Build the payments guard as a FastAPI endpoint (Volume 1, Chapter 26) that stores U and last_t per account in a dictionary, then in Redis. Write three tests: careless user, fast attacker and slow attacker.
14. Write a one-page note for a manager who asks, "Should we use a neuromorphic chip or a brain-inspired AI for our product?" Use the honest list and at least two numbers from this chapter.

## Interview questions

> **Interview:** How does a Boltzmann machine learn, and how is it different from a Hopfield network?

A Boltzmann machine has random binary units that switch on with a sigmoid probability of their input, controlled by a temperature, plus hidden units that are never shown data. It learns with the rule Δw = η(⟨sᵢsⱼ⟩data − ⟨sᵢsⱼ⟩model): strengthen connections between units that are on together when real data is clamped, and weaken those that are on together when the network runs freely. When the model's own samples match the data statistics, learning stops. A Hopfield network has deterministic units, no hidden units and weights set in one step by a Hebbian rule; it stores and recalls given patterns but does not learn a probability model or discover features. In practice, restricted Boltzmann machines trained with contrastive divergence were the usable version, and they helped restart deep learning in 2006.

> **Interview:** Why can't you train a spiking neural network with ordinary backpropagation, and what is a surrogate gradient?

A spike is a step function of the membrane potential: its derivative is zero everywhere except at the threshold, where it is undefined. Backpropagation multiplies derivatives along the chain rule, so a zero derivative stops every gradient and no weight changes. A surrogate gradient keeps the true step function in the forward pass, so the network still emits real 0/1 spikes, but in the backward pass replaces its derivative with the slope of a smooth function such as a fast sigmoid centred on the threshold. Through time, this is combined with backpropagation through time or an eligibility trace. Libraries such as snnTorch implement it with a `spike_grad` argument. In practice you also watch spike counts, because large updates can silence neurons where the surrogate slope is tiny.

> **Interview:** When would a neuromorphic chip be a better choice than a GPU?

When the workload is always on, power is the main limit, and activity is sparse and event-based, for example keyword spotting, gesture or vibration sensing, or event cameras. Event-driven chips only work when spikes arrive and keep weights next to compute, so the saving grows roughly as one over the spike rate. A GPU is better for dense, large-batch work such as training or serving transformers, because it has far more memory, mature software and higher throughput. I would also check whether the model can run on the chip without losing too much accuracy, since TrueNorth showed that tooling and model compatibility decide adoption as much as raw efficiency.

> **Interview:** What is the weight transport problem, and what alternatives to backpropagation address it?

In backpropagation, the error is sent backwards through the transpose of the forward weights, so each backward connection must be an exact mirror of a forward one. Real synapses are one-way, and no known mechanism keeps such mirrors in sync, so this is the main reason backprop looks biologically implausible. Feedback alignment replaces the transposed weights with a fixed random matrix, and the forward weights learn to align with it. Forward-Forward removes the backward pass entirely by giving each layer a local objective on real and fake data. Equilibrium propagation uses the difference between a free and a slightly nudged settled state, which gives a local rule that approximates the gradient. All work on small tasks and trail backprop on hard ones.

> **Interview:** A startup says its brain implant "reads thoughts". How would you evaluate the claim?

I would ask what exactly was decoded, from whom and how it was measured. Today's best BCIs decode intended movements or attempted speech from implanted electrodes in motor or speech areas, from trained volunteers, using decoders fitted to that person. Peer-reviewed results include cursor control since 2006, speech at 62 and 78 words per minute in 2023, and 97.5% word accuracy for one ALS participant in 2024. I would look for peer-reviewed papers, the number of participants, how long performance lasted, the error rate on unseen sentences, and safety data such as electrode stability. Decoding arbitrary private thoughts is not something any published device has shown, so "reads thoughts" is almost certainly marketing for a narrower result.

> **Interview:** What is catastrophic forgetting, and how do you prevent it when updating a production model?

Catastrophic forgetting is when a neural network trained on new data loses an old skill suddenly, because gradient updates for the new task move the shared weights that the old task relied on. Humans forget gradually, partly because the brain separates fast hippocampal learning from slow cortical learning and replays memories. In production I would mix a sample of older training data into every update (replay), consider parameter-efficient methods such as LoRA that leave base weights untouched, and keep facts that change often in a retrieval store instead of the weights. Most importantly, I would keep fixed evaluation sets for old abilities and run them in CI before each release, so forgetting is caught before users see it.

> **Interview:** How would you compare the human brain and a large language model honestly?

I would avoid single-number comparisons such as synapses versus parameters, because those units do different things. On energy, the brain runs on about 20 watts, while one data-centre GPU can draw several hundred watts and training uses thousands. On data, children learn language from fewer than about 100 million words, while LLMs use trillions of tokens. The brain learns continually from few examples without catastrophic forgetting; models need large training runs and forget when fine-tuned carelessly. Models are much faster, can read far more text and are easy to copy. Both make systematic errors in different ways. On consciousness, there is no agreed theory, so neither side can be compared scientifically yet.

> **Interview:** Explain the Forward-Forward algorithm in simple terms.

Forward-Forward, proposed by Geoffrey Hinton in 2022, trains a network with two forward passes and no backward pass. One pass uses positive data, such as an image with its correct label attached, and the other uses negative data, such as the same image with a wrong label. Each layer computes a goodness score, the sum of its squared activities, and adjusts only its own weights so that goodness is high for positive data and low for negative data. Activity is normalised before it passes to the next layer, so each layer must find new features. To classify, you try every label and choose the one that gives the highest total goodness. It is attractive for hardware that cannot compute backward passes, but it is still less accurate than backprop on hard tasks.
