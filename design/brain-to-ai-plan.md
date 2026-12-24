# Design plan: From the real brain to the artificial brain

Status: chapters written as Volume 2, Part V, Chapters 13 to 17 (`src/ai-book/p5-*.md`) in the current book style. The page redesign below is not done yet.

## The journey

```text
 REAL BRAIN                                              ARTIFICIAL BRAIN
 ──────────────────────────────────────────────────────────────────────────
 B1 Tour of the brain  →  B2 The neuron  →  B3 Learning and memory
        →  B4 How the brain computes  →  B5 From brain to machine
        →  existing AI chapters (maths, ML, deep learning, LLMs, agents)
```

Every brain chapter ends with a "Brain → AI bridge" section that names the AI idea
it led to, so the reader always knows why she is learning biology in a tech book.

## Chapter B1: A tour of the living brain

| Section | Content |
|---|---|
| Why an engineer should study the brain | AI copied ideas from biology; knowing the original shows what AI still lacks |
| The brain in numbers | ~86 billion neurons, ~1.4 kg, ~20 W, ~2% of body weight but ~20% of energy |
| Three big parts | Cerebrum, cerebellum, brainstem |
| The four lobes | Frontal, parietal, temporal, occipital: what each does |
| The cortex and its folds | Why it is folded, grey vs white matter |
| Deep structures | Hippocampus, amygdala, thalamus, basal ganglia, hypothalamus |
| Left and right | What is true and what is myth |
| Brain networks | Default mode, central executive, salience network |
| How we know all this | Lesion studies (Phineas Gage, patient H.M.), EEG, fMRI, MEG |
| Brain → AI bridge | Each part next to its rough AI counterpart (table from your notes) |

Figures: side view with lobes; cut-through view with deep structures; brain-part ↔ AI
table as an illustrated card; timeline of brain-imaging tools.

## Chapter B2: The neuron, the brain's transistor

| Section | Content |
|---|---|
| Parts of a neuron | Dendrites, soma, axon, myelin, synapse; types of neurons |
| Glial cells | Astrocytes, oligodendrocytes, microglia |
| The battery inside every cell | Ions, the Na⁺/K⁺ pump (3 out, 2 in), resting potential −70 mV |
| The action potential step by step | Threshold, depolarisation, repolarisation, refractory period |
| Myelin and fast signals | Saltatory conduction, up to ~120 m/s |
| The synapse | Chemical vs electrical synapses, how a signal jumps the gap |
| Neurotransmitters | Glutamate, GABA, dopamine, serotonin, acetylcholine, noradrenaline |
| Brain → AI bridge | Inputs, weights, threshold, activation function |

Maths and code:

| Formula | What it tells you | Code |
|---|---|---|
| Nernst equation `E = (RT / zF) ln([out]/[in])` | Voltage one ion type creates | Compute E for K⁺ and Na⁺ |
| Membrane as an RC circuit `C dV/dt = −(V − E_L)/R + I` | Why voltage rises slowly | Plot charging curve |
| Leaky integrate-and-fire neuron | Simplest spiking model | Simulate and plot spikes |
| Hodgkin–Huxley equations | The Nobel-winning full model | Simulate one spike with NumPy |

## Chapter B3: How the brain learns and remembers

| Section | Content |
|---|---|
| Memory stages | Sensory, short-term/working, long-term (table from your notes) |
| Kinds of memory | Episodic, semantic, procedural |
| Where memories live | Hippocampus as router, cortex as library, cerebellum/basal ganglia for skills |
| Hebb's rule | "Fire together, wire together" |
| LTP and LTD | How a synapse gets stronger or weaker |
| The NMDA switch | Glutamate + depolarisation, Mg²⁺ plug, Ca²⁺ entry |
| STDP | Timing decides strengthen or weaken |
| Dopamine and reward | Reward prediction error |
| Sleep and consolidation | Slow-wave sleep, REM, replay |
| Forgetting | Why the brain forgets on purpose |
| Brain → AI bridge | Weights, context window, RAG, reinforcement learning, catastrophic forgetting |

Maths and code:

| Formula | Code |
|---|---|
| Hebb `Δw = η · x · y` and why it explodes | Show weights blowing up |
| Oja's rule (the fix) | Same data, weights stay stable |
| STDP window `Δw = A·e^(−Δt/τ)` | Plot the classic STDP curve |
| Reward prediction error `δ = r + γV(s′) − V(s)` | Tiny dopamine-style learner |
| Three-factor rule `Δw = η · f(pre, post) · M` | Learning only when reward arrives |

## Chapter B4: How the brain computes

| Section | Content |
|---|---|
| The six layers of the cortex | Input, output, feedback layers |
| Columns and maps | Visual cortex, Hubel and Wiesel, edge detectors |
| The visual pathway | Eye → thalamus → V1 → V2 → V4 → IT (this inspired CNNs) |
| Predictive coding | The brain predicts and only passes on errors (marked as theory) |
| Dendrites as mini computers | One neuron can act like a small network |
| Brain waves | Theta, alpha, beta, gamma, what EEG measures |
| Criticality | Neural avalanches, branching ratio ≈ 1 (marked as theory) |
| Why the brain runs on 20 watts | Sparse spikes, memory next to compute |
| Brain → AI bridge | CNN, attention, sparse models, energy gap |

Maths and code: receptive field filters (convolution by hand), predictive-coding error
loop, power comparison calculation (brain vs GPU).

## Chapter B5: From brain to machine

| Section | Content |
|---|---|
| McCulloch–Pitts neuron (1943) | Neuron as logic gate |
| Rosenblatt's perceptron (1958) | First learning machine |
| Hopfield networks (1982) | Memory as an energy valley; 2024 Nobel Prize |
| Boltzmann machines | Hinton's learning machine |
| Spiking neural networks | snnTorch example |
| Neuromorphic chips | Intel Loihi, IBM TrueNorth/NorthPole, SpiNNaker |
| Learning without backprop | Forward-Forward, equilibrium propagation, active inference |
| Brain–computer interfaces | Neuralink, Synchron, BrainGate: what is real today |
| Brain vs AI, the honest list | Energy, data efficiency, continual learning, consciousness |
| Brain → AI bridge | Leads into Chapter 36 and the rest of the AI part |

Maths and code: McCulloch–Pitts AND/OR, perceptron rule, Hopfield energy
`E = −½ Σ w_ij s_i s_j` with a recall demo that repairs a broken image, SNN in snnTorch.

## Design elements used on every page

| Element | Purpose |
|---|---|
| Brain locator | Small brain icon at the start of a section, the part being discussed is highlighted |
| Sticky notes beside the text | In one line, Analogy, Try it, Common mistake, Remember |
| "Brain → AI" sticky | Pairs each biology idea with its AI version |
| Maths card | Formula, then every symbol in plain words, then a worked number example |
| Level badge | Basic / Deep dive, so a beginner can skip deep dives |
| "Theory, not fact" tag | For ideas science has not settled (predictive coding, criticality) |
| Movie strip | Sci-fi idea → what exists today |
| From the past | Real discoveries: Galvani's frog legs, Cajal, Phineas Gage, H.M. |
| Read the original | Paper, book, Wikipedia, video for every section, each one verified |

## Pictures: where they come from

| Source | How we use it |
|---|---|
| Our own SVG drawings | Most figures, pastel hand-drawn style matching the book |
| Ramón y Cajal's neuron drawings | Public domain (Cajal died in 1934), can be shown as real history |
| Gray's Anatomy (1918) plates | Public domain |
| Wikimedia Commons | Only CC-BY / CC0 images, with credit line |
| ResearchGate / journal figures | Redrawn in our style with "based on Author (year)", not copied |
| Movie stills | Not used (copyright); text only |

## Technical changes needed

- Builder: add maths rendering (KaTeX), SVG figures, side sticky notes, new box types.
- STYLE.md: allow figures and maths, add new box labels, allow everyday examples.
- Applies to the whole book redesign, not only these chapters.
